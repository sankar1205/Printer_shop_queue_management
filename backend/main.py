import asyncio
from concurrent.futures import ThreadPoolExecutor
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import shutil
import win32api
import time
import subprocess
import uuid
from datetime import datetime
from typing import Optional

app = FastAPI()

# Enable CORS so your Vercel frontend can talk to this local machine
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create temp folder for files
os.makedirs("temp_prints", exist_ok=True)

# ---------------------------------------------------------------------------
# THREAD POOL — all blocking print work runs here, never on the event loop.
# max_workers=4 caps concurrent Adobe launches to avoid runaway memory usage.
# ---------------------------------------------------------------------------
_print_executor = ThreadPoolExecutor(max_workers=4)

# ---------------------------------------------------------------------------
# IN-MEMORY ORDER STORE
# ---------------------------------------------------------------------------
orders_db: dict = {}   # order_id -> order dict

# ---------------------------------------------------------------------------
# HELPERS
# ---------------------------------------------------------------------------

def get_available_printers() -> list:
    """
    Returns the list of printer names installed on this Windows machine.
    Returns an empty list ONLY if PowerShell genuinely fails — callers must
    treat an empty return as a hard error, not a "skip validation" signal.
    """
    try:
        result = subprocess.run(
            ["powershell", "-Command",
             "Get-Printer | Select-Object -ExpandProperty Name"],
            capture_output=True, text=True, timeout=10
        )
        names = [p.strip() for p in result.stdout.strip().splitlines() if p.strip()]
        print(f"[PRINTERS] Found {len(names)}: {names}")
        return names
    except Exception as e:
        print(f"[WARN] Could not query printers: {e}")
        return []


def _blocking_print_with_adobe(file_path: str, printer_name: str) -> bool:
    """
    Blocking print routine — intentionally synchronous.
    Always call this via run_in_executor so it never blocks the event loop.
    """
    try:
        win32api.ShellExecute(0, "printto", file_path, f'"{printer_name}"', ".", 0)
        # Give Adobe time to spool the job before we kill it
        time.sleep(5)
        subprocess.run(["taskkill", "/f", "/im", "AcroRd32.exe"], capture_output=True)
        subprocess.run(["taskkill", "/f", "/im", "Acrobat.exe"], capture_output=True)
        return True
    except Exception as e:
        print(f"[PRINT ERROR] {e}")
        return False


def _blocking_shellexec(file_path: str, printer_name: str) -> bool:
    """ShellExecute wrapper for non-PDF files, also runs in the thread pool."""
    try:
        win32api.ShellExecute(0, "printto", file_path, f'"{printer_name}"', ".", 0)
        return True
    except Exception as e:
        print(f"[PRINT ERROR] {e}")
        return False

# ---------------------------------------------------------------------------
# ORIGINAL ENDPOINT (unchanged semantics, now non-blocking)
# ---------------------------------------------------------------------------

@app.post("/print")
async def process_print_job(
    file: UploadFile = File(...),
    printer_name: str = Form(...),
):
    try:
        file_path = os.path.join("temp_prints", file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        loop = asyncio.get_running_loop()

        if file.filename.lower().endswith(".pdf"):
            success = await loop.run_in_executor(
                _print_executor, _blocking_print_with_adobe, file_path, printer_name
            )
            if not success:
                raise Exception("Adobe failed to process the PDF.")
        else:
            success = await loop.run_in_executor(
                _print_executor, _blocking_shellexec, file_path, printer_name
            )
            if not success:
                raise Exception("ShellExecute failed.")

        return {"status": "success", "message": f"{file.filename} sent to {printer_name}"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Print failed: {str(e)}")


@app.get("/")
def read_root():
    return {"status": "Print Daemon is running successfully!"}


@app.get("/printers")
def list_printers():
    """
    Returns the list of printers installed on this Windows machine.
    Used by the admin dashboard to build a validated printer selector.
    """
    printers = get_available_printers()
    if not printers:
        raise HTTPException(
            status_code=503,
            detail="Could not retrieve printer list from Windows. Is PowerShell accessible?"
        )
    return {"printers": printers}

# ---------------------------------------------------------------------------
# ORDER MANAGEMENT ENDPOINTS
# ---------------------------------------------------------------------------

class StatusUpdate(BaseModel):
    status: str        # "Pending" | "Processing" | "Completed"
    printer_name: Optional[str] = "Virtual_Shop_Printer_2"


@app.post("/orders")
async def create_order(
    file: UploadFile = File(...),
    pages: int = Form(...),
    copies: int = Form(...),
    color: bool = Form(...),
    paper_size: str = Form(...),
    price: float = Form(...),
):
    """
    Customer submits a print order.
    Saves the file to disk and creates a Pending order record.
    Returns the new order so the frontend can navigate to /tracking.
    """
    try:
        order_id = str(uuid.uuid4())[:8]

        safe_name = file.filename.replace(" ", "_")
        file_path = os.path.join("temp_prints", f"{order_id}_{safe_name}")
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        priority = pages * copies

        order = {
            "id": order_id,
            "fileName": file.filename,
            "filePath": file_path,
            "pages": pages,
            "copies": copies,
            "color": color,
            "paperSize": paper_size,
            "price": price,
            "status": "Pending",
            "priority": priority,
            "createdAt": datetime.now().isoformat(),
        }

        orders_db[order_id] = order
        print(f"[ORDER CREATED] #{order_id} — {file.filename} ({pages}p x {copies} copies)")
        return order

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Order creation failed: {str(e)}")


@app.get("/orders")
def list_orders():
    """Returns all orders sorted by priority (admin dashboard)."""
    sorted_orders = sorted(orders_db.values(), key=lambda o: o["priority"])
    return sorted_orders


@app.get("/orders/{order_id}")
def get_order(order_id: str):
    """Returns a single order by ID (used by tracking page polling)."""
    order = orders_db.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


def _background_print(file_path: str, printer_name: str):
    """Runs in FastAPI's background task thread — fully detached from the HTTP response."""
    if file_path.lower().endswith(".pdf"):
        success = _blocking_print_with_adobe(file_path, printer_name)
    else:
        success = _blocking_shellexec(file_path, printer_name)
    if not success:
        print(f"[PRINT FAILED] {file_path} → {printer_name}")
    else:
        print(f"[PRINT DONE] {file_path} → {printer_name}")


@app.patch("/orders/{order_id}/status")
async def update_order_status(order_id: str, body: StatusUpdate, background_tasks: BackgroundTasks):
    """
    Admin updates order status.
    - Setting to 'Processing' validates the printer name, then triggers
      the print job in a background thread (non-blocking).
    - Setting to 'Completed' just marks it done.
    """
    order = orders_db.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    new_status = body.status
    if new_status not in ("Pending", "Processing", "Completed"):
        raise HTTPException(status_code=400, detail="Invalid status value")

    if new_status == "Processing" and order["status"] == "Pending":
        file_path = order.get("filePath", "")
        printer_name = body.printer_name or "Virtual_Shop_Printer_2"

        # --- Guard: file must exist ---
        if not os.path.exists(file_path):
            raise HTTPException(status_code=500, detail="Uploaded file not found on disk.")

        # --- Guard: printer must be installed (fail-safe: empty list = hard error) ---
        available = get_available_printers()
        if not available:
            raise HTTPException(
                status_code=503,
                detail="Cannot verify printer: Windows printer list is unavailable. Aborting to prevent a dialog popup."
            )
        if printer_name not in available:
            raise HTTPException(
                status_code=400,
                detail=(
                    f'Printer "{printer_name}" not found on this machine. '
                    f"Available printers: {', '.join(available)}"
                ),
            )

        print(f"[PRINT TRIGGER] Order #{order_id} → Printer: {printer_name}")

        # Fire-and-forget: response is returned immediately, Adobe runs in background
        background_tasks.add_task(_background_print, file_path, printer_name)

    old_status = order["status"]  # capture before mutation
    orders_db[order_id]["status"] = new_status
    print(f"[STATUS UPDATE] Order #{order_id}: {old_status} → {new_status}")
    return orders_db[order_id]
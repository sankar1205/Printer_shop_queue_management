import { useNavigate } from 'react-router-dom';
import { usePrintStore } from '../../context/PrintStoreContext';
import { Settings } from 'lucide-react';

export const SettingsPage = () => {
  const navigate = useNavigate();
  const { cart, setCart } = usePrintStore();

  const handleCopyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setCart({ ...cart, copies: val > 0 ? val : 1 });
  };

  const handlePageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setCart({ ...cart, pages: val > 0 ? val : 1 });
  };

  const calculatePrice = () => {
    const basePrice = cart.color ? 5 : 1; // ₹5 color, ₹1 b&w
    const paperMultiplier = cart.paperSize === 'A3' ? 1.5 : 1;
    return (cart.pages * cart.copies * basePrice * paperMultiplier).toFixed(2);
  };

  const totalPrice = calculatePrice();

  const handleCheckout = () => {
    navigate('/checkout');
  };

  if (!cart.fileName) {
    return (
      <div className="text-center mt-8">
        <h2>No file uploaded</h2>
        <button className="btn btn-primary mt-4" onClick={() => navigate('/upload')}>
          Go to Upload
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
      
      <div>
        <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Settings size={28} className="text-primary" /> Print Settings
        </h2>

        <div className="card flex-col gap-6">

          {/* Page count — editable so user can correct if PDF count was wrong */}
          <div className="input-group">
            <label className="input-label">
              Number of Pages
              <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                (auto-detected — adjust if needed)
              </span>
            </label>
            <input
              type="number"
              className="input-field"
              value={cart.pages}
              onChange={handlePageChange}
              min="1"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Number of Copies</label>
            <input
              type="number"
              className="input-field"
              value={cart.copies}
              onChange={handleCopyChange}
              min="1"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Color Mode</label>
            <div className="flex gap-4">
              <button
                className={`btn ${!cart.color ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1 }}
                onClick={() => setCart({ ...cart, color: false })}
              >
                Black &amp; White
              </button>
              <button
                className={`btn ${cart.color ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1 }}
                onClick={() => setCart({ ...cart, color: true })}
              >
                Color
              </button>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Paper Size</label>
            <select
              className="input-field"
              value={cart.paperSize}
              onChange={(e) => setCart({ ...cart, paperSize: e.target.value })}
            >
              <option value="A4">A4 (Standard)</option>
              <option value="A3">A3 (Large)</option>
              <option value="Letter">US Letter</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <div className="card glass-panel" style={{ position: 'sticky', top: '5rem' }}>
          <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Order Summary</h3>
          
          <div className="flex-col gap-2" style={{ marginBottom: '1.5rem' }}>
            <div className="flex justify-between">
              <span>File:</span>
              <span style={{ fontWeight: 500, maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {cart.fileName || 'Untitled'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Pages:</span>
              <span>{cart.pages}</span>
            </div>
            <div className="flex justify-between">
              <span>Copies:</span>
              <span>x{cart.copies}</span>
            </div>
            <div className="flex justify-between">
              <span>Mode:</span>
              <span>{cart.color ? 'Color (₹5/page)' : 'B&W (₹1/page)'}</span>
            </div>
            <div className="flex justify-between">
              <span>Paper:</span>
              <span>{cart.paperSize}</span>
            </div>
          </div>

          <div className="flex justify-between items-center" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>Total:</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary-color)' }}>₹{totalPrice}</span>
          </div>

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleCheckout}>
            Proceed to Checkout
          </button>
        </div>
      </div>

    </div>
  );
};

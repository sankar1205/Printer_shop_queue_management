import { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, CheckCircle2, Clock, AlertCircle, Printer, RefreshCw, WifiOff } from 'lucide-react';
import { API_URL } from '../../config';

type Status = 'Pending' | 'Processing' | 'Completed';

interface Order {
  id: string;
  fileName: string;
  pages: number;
  copies: number;
  color: boolean;
  paperSize: string;
  price: number;
  status: Status;
  priority: number;
  createdAt: string;
}

export const Dashboard = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [notification, setNotification] = useState<string | null>(null);
  const [printerName, setPrinterName] = useState('');
  const [availablePrinters, setAvailablePrinters] = useState<string[]>([]);
  const [printersLoading, setPrintersLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/orders`);
      if (!res.ok) throw new Error('Failed to fetch orders');
      const data: Order[] = await res.json();
      setOrders(data);
      setFetchError(null);
    } catch {
      setFetchError('Cannot reach backend. Is ngrok running?');
    }
  }, []);

  const fetchPrinters = useCallback(async () => {
    setPrintersLoading(true);
    try {
      const res = await fetch(`${API_URL}/printers`);
      if (!res.ok) throw new Error('No printers');
      const data: { printers: string[] } = await res.json();
      setAvailablePrinters(data.printers);
      if (data.printers.length > 0) setPrinterName(data.printers[0]);
    } catch {
      setAvailablePrinters([]);
      setPrinterName('');
    } finally {
      setPrintersLoading(false);
    }
  }, []);

  // Initial fetch + 5s polling
  useEffect(() => {
    fetchPrinters();
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [fetchOrders, fetchPrinters]);

  const handleStatusChange = async (id: string, newStatus: Status) => {
    setActionLoading(id);
    try {
      const res = await fetch(`${API_URL}/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, printer_name: printerName }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to update status');
      }

      const updated: Order = await res.json();

      // Optimistically update local state
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));

      const actionMsg = newStatus === 'Processing'
        ? `Order #${id} sent to printer "${printerName}"`
        : `Order #${id} marked as ${newStatus}`;
      setNotification(actionMsg);
      setTimeout(() => setNotification(null), 4000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setNotification(`❌ Error: ${message}`);
      setTimeout(() => setNotification(null), 5000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    await fetchOrders();
    setIsLoading(false);
  };

  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const processingCount = orders.filter((o) => o.status === 'Processing').length;
  const completedCount = orders.filter((o) => o.status === 'Completed').length;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <LayoutDashboard className="text-primary" /> Shop Owner Dashboard
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {notification && (
            <div
              className="animate-fade-in"
              style={{
                backgroundColor: notification.startsWith('❌') ? 'var(--danger-color)' : 'var(--success-color)',
                color: 'white', padding: '0.5rem 1rem',
                borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.5rem',
                fontSize: '0.9rem',
              }}
            >
              {notification.startsWith('❌') ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              {notification}
            </div>
          )}
          <button
            className="btn btn-secondary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw size={16} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Printer selector */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Printer size={20} className="text-primary" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
              Target Printer
            </label>
            {printersLoading ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>⏳ Loading printers…</p>
            ) : availablePrinters.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#b45309', fontSize: '0.9rem' }}>
                <WifiOff size={16} />
                <span>No printers detected on this machine. Connect a printer and click Refresh.</span>
              </div>
            ) : (
              <select
                className="input-field"
                value={printerName}
                onChange={(e) => setPrinterName(e.target.value)}
                style={{ margin: 0 }}
              >
                {availablePrinters.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            )}
          </div>
          {!printersLoading && (
            <button
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', flexShrink: 0 }}
              onClick={fetchPrinters}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card text-center" style={{ padding: '1.5rem' }}>
          <AlertCircle size={32} style={{ color: 'var(--warning-color)', margin: '0 auto', marginBottom: '0.5rem' }} />
          <h3>{pendingCount}</h3>
          <p>Pending Orders</p>
        </div>
        <div className="card text-center" style={{ padding: '1.5rem' }}>
          <Clock size={32} style={{ color: 'var(--secondary-color)', margin: '0 auto', marginBottom: '0.5rem' }} />
          <h3>{processingCount}</h3>
          <p>Processing</p>
        </div>
        <div className="card text-center" style={{ padding: '1.5rem' }}>
          <CheckCircle2 size={32} style={{ color: 'var(--success-color)', margin: '0 auto', marginBottom: '0.5rem' }} />
          <h3>{completedCount}</h3>
          <p>Completed</p>
        </div>
      </div>

      {/* Error Banner */}
      {fetchError && (
        <div style={{
          backgroundColor: '#fef3c7', border: '1px solid #fde68a',
          borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem',
          color: '#92400e', marginBottom: '1.5rem', fontSize: '0.9rem',
        }}>
          ⚠️ {fetchError}
        </div>
      )}

      {/* Order Table */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Order Queue (Priority Sorted — shortest jobs first)</h3>

        {orders.length === 0 ? (
          <p className="text-center" style={{ padding: '2rem 0' }}>
            {fetchError ? 'Cannot load orders.' : 'No orders in the system yet.'}
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                  <th style={{ padding: '1rem 0.5rem' }}>ID</th>
                  <th style={{ padding: '1rem 0.5rem' }}>File Name</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Pages</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Copies</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Mode</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Price</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1rem 0.5rem', fontWeight: 500 }}>#{order.id}</td>
                    <td style={{ padding: '1rem 0.5rem', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {order.fileName}
                    </td>
                    <td style={{ padding: '1rem 0.5rem' }}>{order.pages}</td>
                    <td style={{ padding: '1rem 0.5rem' }}>{order.copies}</td>
                    <td style={{ padding: '1rem 0.5rem' }}>
                      <span style={{ fontSize: '0.8rem' }}>{order.color ? '🎨 Color' : '⬛ B&W'}</span>
                    </td>
                    <td style={{ padding: '1rem 0.5rem', fontWeight: 600 }}>₹{order.price.toFixed(2)}</td>
                    <td style={{ padding: '1rem 0.5rem' }}>
                      <span className={`status-badge status-${order.status}`}>{order.status}</span>
                    </td>
                    <td style={{ padding: '1rem 0.5rem', textAlign: 'right', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      {order.status === 'Pending' && (
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem' }}
                          disabled={actionLoading === order.id || !printerName}
                          title={!printerName ? 'No printer selected' : ''}
                          onClick={() => handleStatusChange(order.id, 'Processing')}
                        >
                          {actionLoading === order.id ? '...' : '🖨️ Start Processing'}
                        </button>
                      )}
                      {order.status === 'Processing' && (
                        <button
                          className="btn btn-primary"
                          style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem' }}
                          disabled={actionLoading === order.id}
                          onClick={() => handleStatusChange(order.id, 'Completed')}
                        >
                          {actionLoading === order.id ? '...' : '✅ Mark Complete'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

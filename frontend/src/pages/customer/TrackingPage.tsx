import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePrintStore } from '../../context/PrintStoreContext';
import { MapPin, FileText, CheckCircle2, RefreshCw } from 'lucide-react';
import { API_URL } from '../../config';
import type { Order } from '../../context/PrintStoreContext';

export const TrackingPage = () => {
  const navigate = useNavigate();
  const { activeOrderId } = usePrintStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = async () => {
    if (!activeOrderId) return;
    try {
      const res = await fetch(`${API_URL}/orders/${activeOrderId}`);
      if (!res.ok) throw new Error('Order not found');
      const data = await res.json();
      // Map backend snake_case to our Order type
      setOrder({
        id: data.id,
        fileName: data.fileName,
        pages: data.pages,
        copies: data.copies,
        color: data.color,
        paperSize: data.paperSize,
        price: data.price,
        status: data.status,
        priority: data.priority,
        createdAt: data.createdAt,
      });
      setError(null);
    } catch {
      setError('Could not reach the backend. Retrying...');
    }
  };

  // Poll every 3 seconds
  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 3000);
    return () => clearInterval(interval);
  }, [activeOrderId]);

  if (!activeOrderId) {
    return (
      <div className="text-center mt-8">
        <h2>No active order found</h2>
        <button className="btn btn-primary mt-4" onClick={() => navigate('/')}>Return Home</button>
      </div>
    );
  }

  const getProgressWidth = () => {
    switch (order?.status) {
      case 'Pending': return '33%';
      case 'Processing': return '66%';
      case 'Completed': return '100%';
      default: return '0%';
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '700px', margin: '0 auto' }}>
      <div className="card text-center" style={{ marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--primary-color)' }}>Order Placed Successfully!</h2>
        <p style={{ marginTop: '0.5rem' }}>
          Order ID: <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>#{activeOrderId}</span>
        </p>
        <p style={{ marginTop: '0.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
          <RefreshCw size={14} /> Auto-refreshing every 3 seconds
        </p>
      </div>

      {error && (
        <div style={{
          backgroundColor: '#fef3c7', border: '1px solid #fde68a',
          borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem',
          color: '#92400e', marginBottom: '1rem', fontSize: '0.9rem',
        }}>
          ⚠️ {error}
        </div>
      )}

      {order ? (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin className="text-primary" /> Order Status
            </h3>

            <div className="progress-container">
              <div className="progress-bar" style={{ width: getProgressWidth() }}></div>
            </div>
            <div className="progress-steps">
              <span style={{ color: ['Pending', 'Processing', 'Completed'].includes(order.status) ? 'var(--primary-color)' : 'inherit', fontWeight: 500 }}>Pending</span>
              <span style={{ color: ['Processing', 'Completed'].includes(order.status) ? 'var(--primary-color)' : 'inherit', fontWeight: 500 }}>Processing</span>
              <span style={{ color: order.status === 'Completed' ? 'var(--primary-color)' : 'inherit', fontWeight: 500 }}>Completed</span>
            </div>

            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              {order.status === 'Pending' && (
                <div style={{ backgroundColor: '#fef3c7', border: '1px solid #fde68a', borderRadius: 'var(--radius-md)', padding: '1rem', color: '#92400e' }}>
                  ⏳ Your order is in the queue. The shop will start processing it shortly.
                </div>
              )}
              {order.status === 'Processing' && (
                <div className="animate-fade-in" style={{ backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: 'var(--radius-md)', padding: '1rem', color: '#0369a1' }}>
                  🖨️ Your document is being printed right now!
                </div>
              )}
              {order.status === 'Completed' && (
                <div className="animate-fade-in" style={{ backgroundColor: '#d1fae5', padding: '1rem', borderRadius: 'var(--radius-md)', color: '#047857' }}>
                  <CheckCircle2 size={32} style={{ margin: '0 auto', marginBottom: '0.5rem' }} />
                  <h4>Your order is ready for pickup!</h4>
                </div>
              )}
            </div>
          </div>

          <div className="card mt-8">
            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText className="text-primary" /> Order Details
            </h3>
            <div className="flex-col gap-2">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted">File:</span>
                <span className="font-medium">{order.fileName}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted">Configuration:</span>
                <span>{order.pages} Pages, {order.copies} Copies, {order.color ? 'Color' : 'B&W'}, {order.paperSize}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-muted">Total Paid:</span>
                <span className="font-bold text-primary">₹{order.price.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        !error && (
          <div className="card text-center">
            <p>Loading order details...</p>
          </div>
        )
      )}
    </div>
  );
};

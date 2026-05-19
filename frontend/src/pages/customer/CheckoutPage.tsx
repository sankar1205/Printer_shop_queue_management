import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePrintStore } from '../../context/PrintStoreContext';
import { CreditCard, Lock, AlertCircle } from 'lucide-react';
import { API_URL } from '../../config';

export const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, setActiveOrderId } = usePrintStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculatePrice = () => {
    const basePrice = cart.color ? 5 : 1;
    const paperMultiplier = cart.paperSize === 'A3' ? 1.5 : 1;
    return cart.pages * cart.copies * basePrice * paperMultiplier;
  };

  const handlePayment = async () => {
    if (!cart.file) {
      setError('File not found. Please go back and re-upload.');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Build multipart form data to POST to backend
      const formData = new FormData();
      formData.append('file', cart.file);
      formData.append('pages', String(cart.pages));
      formData.append('copies', String(cart.copies));
      formData.append('color', String(cart.color));
      formData.append('paper_size', cart.paperSize);
      formData.append('price', String(calculatePrice()));

      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Server error');
      }

      const order = await response.json();
      setActiveOrderId(order.id);
      navigate('/tracking');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
        setError('Cannot reach the backend. Is ngrok running and the URL in config.ts correct?');
      } else {
        setError(message);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  if (!cart.fileName) {
    return (
      <div className="text-center mt-8">
        <h2>No file uploaded</h2>
        <button className="btn btn-primary mt-4" onClick={() => navigate('/upload')}>Go to Upload</button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '2rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
        <CreditCard className="text-primary" /> Checkout
      </h2>

      <div className="card flex-col gap-6">
        <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <h4 style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Order Total</h4>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-color)' }}>
            ₹{calculatePrice().toFixed(2)}
          </div>
          <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
            {cart.pages} pages × {cart.copies} copies × ₹{cart.color ? 5 : 1}/page
            {cart.paperSize === 'A3' ? ' × 1.5 (A3)' : ''}
          </p>
        </div>

        <div className="input-group">
          <label className="input-label">Cardholder Name</label>
          <input type="text" className="input-field" placeholder="John Doe" defaultValue="Test User" />
        </div>

        <div className="input-group">
          <label className="input-label">Card Number</label>
          <input type="text" className="input-field" placeholder="0000 0000 0000 0000" defaultValue="4242 4242 4242 4242" />
        </div>

        <div className="flex gap-4">
          <div className="input-group" style={{ flex: 1 }}>
            <label className="input-label">Expiry Date</label>
            <input type="text" className="input-field" placeholder="MM/YY" defaultValue="12/26" />
          </div>
          <div className="input-group" style={{ flex: 1 }}>
            <label className="input-label">CVV</label>
            <input type="text" className="input-field" placeholder="123" defaultValue="123" />
          </div>
        </div>

        {error && (
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
            backgroundColor: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem',
            color: '#b91c1c', fontSize: '0.9rem'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
            <span>{error}</span>
          </div>
        )}

        <button
          className="btn btn-primary"
          style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
          onClick={handlePayment}
          disabled={isProcessing}
        >
          {isProcessing ? 'Submitting Order...' : (
            <>
              <Lock size={18} /> Pay Securely &amp; Submit Order
            </>
          )}
        </button>

        <p style={{ textAlign: 'center', fontSize: '0.8rem' }}>
          🔒 This is a demo — no real payment is processed. Your order will appear in the Admin Queue.
        </p>
      </div>
    </div>
  );
};

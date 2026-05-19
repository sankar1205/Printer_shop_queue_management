
import { useNavigate } from 'react-router-dom';
import { UploadCloud, Settings2, CreditCard, CheckCircle } from 'lucide-react';

export const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginTop: '2rem' }}>
      <div style={{ maxWidth: '800px' }}>
        <h1 style={{ marginBottom: '1rem', color: 'var(--primary-color)' }}>Upload & Print Instantly</h1>
        <p style={{ fontSize: '1.2rem', marginBottom: '3rem' }}>
          Experience the fastest, smartest way to get your documents printed. 
          Professional quality, zero hassle.
        </p>

        <button className="btn btn-primary" style={{ fontSize: '1.25rem', padding: '1rem 2.5rem' }} onClick={() => navigate('/upload')}>
          Start Printing
        </button>
      </div>

      <div style={{ display: 'flex', gap: '2rem', marginTop: '5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        {[
          { icon: <UploadCloud size={40} />, title: '1. Upload', desc: 'Securely upload your PDF, DOCX, or images.' },
          { icon: <Settings2 size={40} />, title: '2. Customize', desc: 'Choose paper, color, and bindings.' },
          { icon: <CreditCard size={40} />, title: '3. Pay', desc: 'Seamless online payment.' },
          { icon: <CheckCircle size={40} />, title: '4. Collect', desc: 'Track order and pick up when ready.' }
        ].map((step, idx) => (
          <div key={idx} className="card" style={{ width: '250px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ color: 'var(--primary-color)' }}>{step.icon}</div>
            <h3>{step.title}</h3>
            <p style={{ fontSize: '0.9rem' }}>{step.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

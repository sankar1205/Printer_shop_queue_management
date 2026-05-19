import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePrintStore } from '../../context/PrintStoreContext';
import { FileUp, File as FileIcon, X, Loader2 } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Point pdfjs to its bundled worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString();

export const UploadPage = () => {
  const navigate = useNavigate();
  const { cart, setCart } = usePrintStore();
  const [isDragging, setIsDragging] = useState(false);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [isCountingPages, setIsCountingPages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const countPdfPages = async (file: File): Promise<number> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      return pdfDoc.numPages;
    } catch {
      // If counting fails (e.g. corrupted PDF), return -1 to indicate manual entry needed
      return -1;
    }
  };

  const processFile = async (file: File) => {
    setLocalFile(file);
    setIsCountingPages(true);

    let pages = 1;
    if (file.name.toLowerCase().endsWith('.pdf')) {
      const counted = await countPdfPages(file);
      pages = counted > 0 ? counted : 1; // fallback to 1 if something went wrong
    }

    setCart({ ...cart, fileName: file.name, pages, file });
    setIsCountingPages(false);
  };

  const handleNext = () => {
    if (cart.fileName) {
      navigate('/settings');
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '2rem', textAlign: 'center' }}>Upload Document</h2>

      {!localFile ? (
        <div
          className={`dropzone ${isDragging ? 'active' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="dropzone-icon">
            <FileUp size={48} />
          </div>
          <h3>Drag and drop your file here</h3>
          <p>Supported formats: PDF, TXT</p>
          <button className="btn btn-secondary mt-4">Browse Files</button>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            accept=".pdf,.txt"
            onChange={handleFileInput}
          />
        </div>
      ) : (
        <div className="card flex-col gap-4 items-center animate-fade-in">
          <FileIcon size={48} className="text-primary" />
          <h3 style={{ wordBreak: 'break-all', textAlign: 'center' }}>{localFile.name}</h3>
          <p>{(localFile.size / 1024 / 1024).toFixed(2)} MB</p>

          {isCountingPages ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
              <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
              <span>Counting pages...</span>
            </div>
          ) : (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 'var(--radius-md)',
              padding: '0.5rem 1rem',
            }}>
              <span style={{ fontWeight: 500, color: 'var(--text-main)' }}>
                📄 {cart.pages} page{cart.pages !== 1 ? 's' : ''} detected
              </span>
            </div>
          )}

          <div className="flex gap-4 mt-4">
            <button className="btn btn-secondary" onClick={() => {
              setLocalFile(null);
              setCart({ ...cart, fileName: null, pages: 1, file: null });
            }}>
              <X size={20} /> Remove
            </button>
            <button
              className="btn btn-primary"
              onClick={handleNext}
              disabled={isCountingPages}
            >
              {isCountingPages ? 'Reading PDF...' : 'Customize Settings'}
            </button>
          </div>
        </div>
      )}

      {/* Spin animation for loader */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

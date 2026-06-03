'use client';

import { useState } from 'react';
import { X, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

export default function ReceiptModal({ receiptUrl, description, onClose }) {
  const [zoom, setZoom] = useState(1);
  const [rotate, setRotate] = useState(0);

  if (!receiptUrl) return null;

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotate(prev => (prev + 90) % 360);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '650px', width: '90%' }}
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking content
      >
        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
          Receipt Details
        </h3>
        <p style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>
          <strong>For:</strong> {description}
        </p>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', justifyContent: 'center' }}>
          <button className="btn btn-secondary btn-icon" onClick={handleZoomOut} title="Zoom Out" aria-label="Zoom out">
            <ZoomOut size={16} />
          </button>
          <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.8rem', minWidth: '40px', justifyContent: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button className="btn btn-secondary btn-icon" onClick={handleZoomIn} title="Zoom In" aria-label="Zoom in">
            <ZoomIn size={16} />
          </button>
          <button className="btn btn-secondary btn-icon" onClick={handleRotate} title="Rotate" aria-label="Rotate">
            <RotateCw size={16} />
          </button>
        </div>

        {/* Viewport for image */}
        <div 
          style={{ 
            width: '100%', 
            height: '350px', 
            overflow: 'auto', 
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#000',
            position: 'relative'
          }}
        >
          {/* Check if base64 or other */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={receiptUrl} 
            alt="Uploaded Bill Receipt" 
            style={{ 
              maxWidth: '100%', 
              maxHeight: '100%', 
              transform: `scale(${zoom}) rotate(${rotate}deg)`,
              transition: 'transform 0.15s ease-out',
              objectFit: 'contain'
            }} 
          />
        </div>
      </div>
    </div>
  );
}

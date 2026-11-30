import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import type { Painting } from '../types';
import { UI_COPY, type Locale } from '../i18n';
import { getPaintingImageUrl } from '../utils/images';
import './PaintingLoupe.css';

interface PaintingLoupeProps {
  locale: Locale;
  painting: Painting;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4.5;

export function PaintingLoupe({ locale, painting, onClose }: PaintingLoupeProps) {
  const copy = UI_COPY[locale];
  const [scale, setScale] = useState(1.4);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [hiResLoaded, setHiResLoaded] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const hiResUrl = getPaintingImageUrl(painting, 2000);
  const previewUrl = getPaintingImageUrl(painting, 800);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(MAX_SCALE, Number((s + 0.4).toFixed(2))));
      if (e.key === '-') setScale((s) => Math.max(MIN_SCALE, Number((s - 0.4).toFixed(2))));
      if (e.key === '0') {
        setScale(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    setScale((prev) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((prev + delta).toFixed(2))));
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({ x: dragStartRef.current.ox + dx, y: dragStartRef.current.oy + dy });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const zoomIn = () => setScale((s) => Math.min(MAX_SCALE, Number((s + 0.5).toFixed(2))));
  const zoomOut = () =>
    setScale((s) => {
      const next = Math.max(MIN_SCALE, Number((s - 0.5).toFixed(2)));
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  const resetView = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      className="loupe-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspecting ${painting.title}`}
    >
      <div className="loupe-header">
        <div className="loupe-title-group">
          <h2 className="loupe-title">{painting.title}</h2>
          <div className="loupe-sub">
            {painting.artist} · {painting.year} · {painting.museumName}
          </div>
        </div>

        <div className="loupe-toolbar">
          <button
            type="button"
            className="loupe-btn"
            onClick={zoomOut}
            disabled={scale <= MIN_SCALE}
            aria-label={copy.zoomOut}
          >
            <Minus size={15} />
          </button>
          <span className="loupe-zoom-readout">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            className="loupe-btn"
            onClick={zoomIn}
            disabled={scale >= MAX_SCALE}
            aria-label={copy.zoomIn}
          >
            <Plus size={15} />
          </button>
          <button
            type="button"
            className="loupe-btn"
            onClick={resetView}
            aria-label={copy.loupeReset}
            title={copy.loupeReset}
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className="loupe-btn"
            onClick={onClose}
            aria-label={copy.loupeClose}
          >
            <X size={15} />
            <span>{copy.loupeClose}</span>
          </button>
        </div>
      </div>

      <div
        className={`loupe-stage ${dragging ? 'is-dragging' : ''}`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {!hiResLoaded && (
          <div className="loupe-loading-pill">{copy.loupeLoading}</div>
        )}

        <img
          src={hiResLoaded ? hiResUrl : previewUrl}
          alt={`${painting.title} by ${painting.artist}`}
          className="loupe-image"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`
          }}
          draggable={false}
        />

        {/* Preload high-res image invisibly and swap seamlessly */}
        {!hiResLoaded && (
          <img
            src={hiResUrl}
            alt=""
            style={{ display: 'none' }}
            onLoad={() => setHiResLoaded(true)}
          />
        )}

        <div className="loupe-hint">{copy.loupeHint}</div>
      </div>
    </div>
  );
}

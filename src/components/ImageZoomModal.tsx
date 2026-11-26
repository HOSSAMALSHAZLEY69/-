import React, {useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';

interface ImageZoomModalProps {
  urls: string[];
  initialIndex: number;
  title: string;
  onClose: () => void;
}

export const ImageZoomModal: React.FC<ImageZoomModalProps> = ({
  urls,
  initialIndex,
  title,
  onClose,
}) => {
  const {isRTL, t} = useI18n();
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    setIndex(initialIndex);
    setScale(1);
  }, [initialIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(3, Number((s + 0.5).toFixed(1))));
      }
      if (e.key === '-') {
        setScale((s) => Math.max(1, Number((s - 0.5).toFixed(1))));
      }
      if (e.key === '0') setScale(1);
      if (e.key === (isRTL ? 'ArrowRight' : 'ArrowLeft') && index > 0) {
        setIndex((i) => i - 1);
        setScale(1);
      }
      if (e.key === (isRTL ? 'ArrowLeft' : 'ArrowRight') && index < urls.length - 1) {
        setIndex((i) => i + 1);
        setScale(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, urls.length, onClose, isRTL]);

  if (urls.length === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || scale > 1) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null || scale > 1) {
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dx = endX - touchStartXRef.current;
    const dy = Math.abs(endY - touchStartYRef.current);
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > dy * 1.4) {
      const goNext = isRTL ? dx > 0 : dx < 0;
      if (goNext && index < urls.length - 1) {
        setIndex((i) => i + 1);
        setScale(1);
      } else if (!goNext && index > 0) {
        setIndex((i) => i - 1);
        setScale(1);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setScale((s) => Math.max(1, Math.min(3, Number((s + delta).toFixed(2)))));
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/95 flex flex-col justify-between text-[#F6ECD6]"
      role="dialog"
      aria-modal="true"
      aria-label={t.zoom.dialogAria}
    >
      {/* Top Controls with iOS/Android notch safe-area */}
      <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 bg-black/50 backdrop-blur-sm">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.zoom.closeAria}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <X className="w-5 h-5" />
        </button>

        <span className="text-xs font-semibold tabular-nums text-[#F6ECD6]/80 truncate max-w-[55%]">
          {title} ({index + 1} / {urls.length})
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(1, Number((s - 0.5).toFixed(1))))}
            aria-label={t.zoom.zoomOutAria}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(3, Number((s + 0.5).toFixed(1))))}
            aria-label={t.zoom.zoomInAria}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              onClick={() => setScale(1)}
              aria-label={t.zoom.resetAria}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Image Canvas with mobile swipe + desktop wheel/double-click zoom */}
      <div
        className="flex-1 overflow-auto flex items-center justify-center p-4"
        onDoubleClick={() => setScale((s) => (s > 1 ? 1 : 2))}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
      >
        <img
          src={urls[index]}
          alt={`${title} - ${index + 1}`}
          referrerPolicy="no-referrer"
          style={{transform: `scale(${scale})`}}
          className="max-w-full max-h-full object-contain transition-transform duration-150 select-none"
        />
      </div>

      {/* Bottom Carousel Navigation with safe-area */}
      {urls.length > 1 && (
        <div className="flex items-center justify-center gap-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-black/50">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => {
              setIndex((i) => Math.max(0, i - 1));
              setScale(1);
            }}
            aria-label={t.zoom.prevAria}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 disabled:opacity-30"
          >
            {isRTL ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-1.5">
            {urls.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${i + 1}`}
                onClick={() => {
                  setIndex(i);
                  setScale(1);
                }}
                className={`h-2 rounded-full transition-all ${
                  i === index ? 'w-5 bg-[#D4A73A]' : 'w-2 bg-white/30'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={index === urls.length - 1}
            onClick={() => {
              setIndex((i) => Math.min(urls.length - 1, i + 1));
              setScale(1);
            }}
            aria-label={t.zoom.nextAria}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 disabled:opacity-30"
          >
            {isRTL ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      )}
    </div>
  );
};

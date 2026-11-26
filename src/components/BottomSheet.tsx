import React, {useEffect} from 'react';
import {X} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: React.ReactNode;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxHeightClass?: string;
  zIndexClass?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  children,
  maxHeightClass = 'max-h-[90dvh]',
  zIndexClass = 'z-50',
}) => {
  const {t} = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end md:items-center justify-center md:p-6`}
      role="dialog"
      aria-modal="true"
      aria-label={title || t.appName}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity duration-200"
        aria-hidden="true"
      />

      {/* Adaptive Container: Mobile Bottom Sheet -> Desktop Centered Modal */}
      <div
        className={`relative w-full max-w-[560px] md:max-w-[600px] ${maxHeightClass} md:max-h-[86dvh] flex flex-col rounded-t-[24px] md:rounded-[24px] bg-[#FFFDF8] dark:bg-[#2A2118] text-[#261C14] dark:text-[#F6ECD6] shadow-[0_-12px_40px_rgba(0,0,0,0.35)] md:shadow-2xl border-t md:border border-black/10 dark:border-[#F6ECD6]/12 transition-transform duration-200 ease-out overflow-hidden`}
      >
        {/* Mobile Drag Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0 md:hidden">
          <div className="w-10 h-1.5 rounded-full bg-[#261C14]/15 dark:bg-[#F6ECD6]/20" />
        </div>

        {/* Header */}
        {(title || headerAction) && (
          <div className="px-4 md:px-5 pb-3 pt-1 md:pt-4 flex items-center justify-between gap-2 border-b border-black/8 dark:border-[#F6ECD6]/8 shrink-0">
            <div className="min-w-0 flex-1">
              {title && (
                <h2 className="text-base font-bold leading-snug truncate">{title}</h2>
              )}
              {subtitle && (
                <div className="text-xs text-[#75624C] dark:text-[#B09A7C] truncate mt-0.5">
                  {subtitle}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {headerAction}
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#75624C] dark:text-[#B09A7C] hover:bg-black/5 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 md:px-5 py-4">
          {children}
        </div>

        {/* Optional Pinned Footer */}
        {footer && (
          <div className="px-4 md:px-5 py-3 border-t border-black/8 dark:border-[#F6ECD6]/8 bg-[#FFFDF8] dark:bg-[#2A2118] shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import {AlertCircle, CheckCircle2} from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

interface ToastBarProps {
  toast: ToastMessage | null;
}

export const ToastBar: React.FC<ToastBarProps> = ({toast}) => {
  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(82px+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-2rem)] max-w-[440px] pointer-events-none flex justify-center"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl shadow-lg text-sm font-semibold border transition-all duration-200 ${
          isError
            ? 'bg-red-600 text-white border-red-400/30'
            : 'bg-[#2A2118] dark:bg-[#F6ECD6] text-[#F6ECD6] dark:text-[#1A1410] border-[#D4A73A]/40'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#D4A73A] dark:text-[#B9881E]" />
        )}
        <span className="leading-snug">{toast.text}</span>
      </div>
    </div>
  );
};

import React from 'react';
import {AlertTriangle} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';
import {BottomSheet} from './BottomSheet';

interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
}) => {
  const {t} = useI18n();

  return (
    <BottomSheet open={open} onClose={onClose} title={title} zIndexClass="z-[70]">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              destructive
                ? 'bg-red-500/12 text-red-600 dark:text-red-400'
                : 'bg-[#D4A73A]/15 text-[#B9881E] dark:text-[#D4A73A]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm leading-relaxed text-[#75624C] dark:text-[#B09A7C] pt-1">
            {description}
          </p>
        </div>

        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl font-semibold text-sm transition-transform active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] ${
              destructive
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-[#D4A73A] text-[#1A1410] hover:brightness-105'
            }`}
          >
            {loading ? t.common.processing : confirmLabel || t.common.confirm}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl font-semibold text-sm bg-black/5 dark:bg-white/8 text-[#261C14] dark:text-[#F6ECD6] hover:bg-black/10 dark:hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
          >
            {cancelLabel || t.common.cancel}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};

import React, {useEffect, useMemo, useState} from 'react';
import {Copy, Sparkles} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';
import type {PromptRecord} from '../types/prompt';
import {applyPromptVariables, extractPromptVariables} from '../utils/variables';
import {BottomSheet} from './BottomSheet';

interface VariableFillSheetProps {
  prompt: PromptRecord | null;
  onClose: () => void;
  onConfirmCopy: (finalText: string, promptId: string) => void;
}

export const VariableFillSheet: React.FC<VariableFillSheetProps> = ({
  prompt,
  onClose,
  onConfirmCopy,
}) => {
  const {t} = useI18n();
  const variables = useMemo(() => (prompt ? extractPromptVariables(prompt.text) : []), [prompt]);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!prompt) {
      setValues({});
      return;
    }
    const init: Record<string, string> = {};
    for (const v of variables) {
      init[v] = '';
    }
    setValues(init);
  }, [prompt, variables]);

  if (!prompt) return null;

  const finalText = applyPromptVariables(prompt.text, values);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmCopy(finalText, prompt.id);
  };

  return (
    <BottomSheet
      open={Boolean(prompt)}
      onClose={onClose}
      title={t.variables.title}
      subtitle={prompt.title}
      zIndexClass="z-[65]"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onConfirmCopy(finalText, prompt.id)}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
          >
            <Copy className="w-4 h-4" />
            <span>{t.variables.copyFinal}</span>
          </button>
          <button
            type="button"
            onClick={() => onConfirmCopy(prompt.text, prompt.id)}
            className="min-h-[48px] px-4 py-3 rounded-2xl bg-black/5 dark:bg-white/8 text-xs font-semibold text-[#75624C] dark:text-[#B09A7C] hover:text-[#261C14] dark:hover:text-[#F6ECD6] whitespace-nowrap"
          >
            {t.variables.copyTemplate}
          </button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-[#75624C] dark:text-[#B09A7C]">
          <Sparkles className="w-4 h-4 text-[#D4A73A] shrink-0" />
          <span>{t.variables.intro}</span>
        </div>

        <div className="space-y-3">
          {variables.map((varName, idx) => (
            <div key={varName} className="space-y-1">
              <label
                htmlFor={`var-input-${idx}`}
                className="block text-xs font-bold text-[#261C14] dark:text-[#F6ECD6]"
              >
                {varName}
              </label>
              <input
                id={`var-input-${idx}`}
                type="text"
                dir="auto"
                autoFocus={idx === 0}
                value={values[varName] || ''}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    [varName]: e.target.value,
                  }))
                }
                placeholder={t.variables.placeholder(varName)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm text-[#261C14] dark:text-[#F6ECD6] placeholder:text-[#75624C]/60 dark:placeholder:text-[#B09A7C]/50 focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
              />
            </div>
          ))}
        </div>

        <div className="space-y-1.5 pt-1">
          <span className="block text-xs font-semibold text-[#75624C] dark:text-[#B09A7C]">
            {t.variables.previewLabel}
          </span>
          <div
            dir="auto"
            className="p-3 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 text-xs leading-relaxed text-[#261C14] dark:text-[#F6ECD6] whitespace-pre-wrap font-latin max-h-40 overflow-y-auto"
          >
            {finalText}
          </div>
        </div>
      </form>
    </BottomSheet>
  );
};

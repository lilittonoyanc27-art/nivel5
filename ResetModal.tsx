import React from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';

interface ResetModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#CFE2F7] shadow-xl p-6 animate-fade-slide">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FEF9C3] text-[#0B2545] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 text-[#CA8A04]" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2
          id="reset-dialog-title"
          className="mt-4 text-lg font-bold text-[#0B2545] leading-snug"
        >
          Ցանկանո՞ւմ եք նորից սկսել թեստը։ Բոլոր պատասխանները կջնջվեն։
        </h2>

        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
          Do you want to restart the test? All answers, timer progress, mistake history, and current statistics will be cleared and you will return to Question 1.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0B2545] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel · Չեղարկել
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset · Այո, սկսել նորից</span>
          </button>
        </div>
      </div>
    </div>
  );
};

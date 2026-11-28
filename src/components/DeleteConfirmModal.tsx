import { AlertTriangle } from 'lucide-react';
import { t } from '../i18n/translations.ts';
import { Product } from '../types.ts';

interface DeleteConfirmModalProps {
  product: Product | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  product,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-lg p-6 space-y-4 pb-safe">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto -mt-2 mb-2 sm:hidden" />

        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="delete-modal-title" className="text-lg font-bold text-[#1F2937]">
              {t.deleteConfirmTitle}
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#166534]">{product.nameAr}</p>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.deleteConfirmBody}</p>
          </div>
        </div>

        <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="min-h-[48px] px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#1F2937] cursor-pointer whitespace-nowrap"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="min-h-[48px] px-5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            {deleting ? t.saving : t.confirmDelete}
          </button>
        </div>
      </div>
    </div>
  );
}

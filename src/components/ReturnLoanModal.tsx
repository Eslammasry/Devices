import React, { useEffect, useState } from 'react';
import { Phone, UserCheck, X } from 'lucide-react';
import { formatArabicProductName, formatDateTime, t } from '../i18n/translations.ts';
import { Loan } from '../types.ts';

interface ReturnLoanModalProps {
  loan: Loan | null;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (payload: { quantity: number; returnNotes: string }) => void;
}

export function ReturnLoanModal({
  loan,
  submitting,
  error,
  onClose,
  onConfirm,
}: ReturnLoanModalProps) {
  const [quantity, setQuantity] = useState('1');
  const [returnNotes, setReturnNotes] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (loan) {
      setQuantity(String(loan.quantity));
      setReturnNotes('');
      setLocalError('');
    }
  }, [loan]);

  if (!loan) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    const qty = Math.floor(Number(quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > loan.quantity) {
      setLocalError(t.invalidReturnQty);
      return;
    }

    onConfirm({
      quantity: qty,
      returnNotes: returnNotes.trim(),
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-lg max-h-[92vh] flex flex-col pb-safe">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#166534]" />
            <h2 id="return-modal-title" className="text-lg font-bold text-[#1F2937]">
              {t.returnModalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="w-11 h-11 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {displayError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {displayError}
            </div>
          )}

          {/* Client Identity Summary */}
          <div className="bg-[#DCFCE7]/45 border border-[#166534]/20 rounded-2xl p-4 space-y-2 text-sm">
            <p className="font-bold text-base text-[#1F2937]">
              {formatArabicProductName(loan.productName)} ·{' '}
              <span className="font-mono-num text-[#166534]">{loan.quantity}</span>
            </p>
            <p className="text-[#1F2937]">
              <span className="text-slate-600">{t.clientLabel}: </span>
              <span className="font-bold">{loan.recipientName}</span>
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[#1F2937]">
                <span className="text-slate-600">{t.durationLabel}: </span>
                <span className="font-semibold">{loan.usageDuration}</span>
              </p>
              <a
                href={`tel:${loan.recipientPhone}`}
                dir="ltr"
                className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#166534] hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{loan.recipientPhone}</span>
              </a>
            </div>
            <p className="text-xs text-slate-500">
              {t.issuedByLabel}: {loan.issuedByUsername} ·{' '}
              <span className="font-mono-num">{formatDateTime(loan.issuedAt)}</span>
            </p>
          </div>

          <div>
            <label htmlFor="return-qty" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.returnQuantityLabel}
            </label>
            <input
              id="return-qty"
              type="number"
              inputMode="numeric"
              min={1}
              max={loan.quantity}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div>
            <label htmlFor="return-notes" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.returnNotesLabel}
            </label>
            <textarea
              id="return-notes"
              rows={2}
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              placeholder={t.returnNotesPlaceholder}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[48px] px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#1F2937] cursor-pointer whitespace-nowrap"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-6 rounded-xl bg-[#166534] hover:bg-[#14532d] disabled:opacity-60 text-white text-base font-semibold cursor-pointer whitespace-nowrap"
            >
              {submitting ? t.returning : t.confirmReturnBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

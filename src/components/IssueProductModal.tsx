import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DURATION_PRESETS, t, translateUnit } from '../i18n/translations.ts';
import { Product } from '../types.ts';

interface IssueProductModalProps {
  product: Product | null;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (payload: {
    quantity: number;
    recipientName: string;
    recipientPhone: string;
    usageDuration: string;
    notes: string;
  }) => void;
}

export function IssueProductModal({
  product,
  submitting,
  error,
  onClose,
  onSubmit,
}: IssueProductModalProps) {
  const [quantity, setQuantity] = useState('1');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [usageDuration, setUsageDuration] = useState<string>(DURATION_PRESETS[1]);
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (product) {
      setQuantity('1');
      setRecipientName('');
      setRecipientPhone('');
      setUsageDuration(DURATION_PRESETS[1]);
      setNotes('');
      setLocalError('');
    }
  }, [product]);

  if (!product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    const qty = Math.floor(Number(quantity));
    if (!Number.isFinite(qty) || qty < 1) {
      setLocalError(t.issueValidationError);
      return;
    }
    if (qty > product.quantity) {
      setLocalError(t.insufficientStockError);
      return;
    }
    if (recipientName.trim().length < 2 || recipientPhone.trim().length < 5 || !usageDuration.trim()) {
      setLocalError(t.issueValidationError);
      return;
    }

    onSubmit({
      quantity: qty,
      recipientName: recipientName.trim(),
      recipientPhone: recipientPhone.trim(),
      usageDuration: usageDuration.trim(),
      notes: notes.trim(),
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-lg max-h-[92vh] flex flex-col pb-safe">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div>
            <h2 id="issue-modal-title" className="text-lg font-bold text-[#1F2937]">
              {t.issueModalTitle}
            </h2>
            <p className="text-xs text-[#166534] font-semibold mt-0.5">
              {product.nameAr} · {t.availableQty}:{' '}
              <span className="font-mono-num">
                {product.quantity} {translateUnit(product.unit)}
              </span>
            </p>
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

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="issue-client-name" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                {t.recipientNameLabel}
              </label>
              <input
                id="issue-client-name"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={t.recipientNamePlaceholder}
                required
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
              />
            </div>

            <div className="col-span-1">
              <label htmlFor="issue-qty" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                {t.issueQuantityLabel}
              </label>
              <input
                id="issue-qty"
                type="number"
                inputMode="numeric"
                min={1}
                max={product.quantity}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="issue-client-phone" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.recipientPhoneLabel}
            </label>
            <input
              id="issue-client-phone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder={t.recipientPhonePlaceholder}
              required
              className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div>
            <label htmlFor="issue-duration" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.usageDurationLabel}
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2.5">
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUsageDuration(preset)}
                  className={`min-h-[42px] px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    usageDuration === preset
                      ? 'bg-[#DCFCE7] border-[#166534]/40 text-[#166534]'
                      : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="issue-duration"
              type="text"
              value={usageDuration}
              onChange={(e) => setUsageDuration(e.target.value)}
              placeholder={t.usageDurationPlaceholder}
              required
              className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div>
            <label htmlFor="issue-notes" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.notesLabel}
            </label>
            <textarea
              id="issue-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.notesPlaceholder}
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
              {submitting ? t.saving : t.confirmIssue}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

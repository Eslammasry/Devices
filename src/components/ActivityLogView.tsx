import { RefreshCw } from 'lucide-react';
import {
  formatArabicProductName,
  formatDateTime,
  t,
  translateAction,
} from '../i18n/translations.ts';
import { ActivityLog } from '../types.ts';

interface ActivityLogViewProps {
  activities: ActivityLog[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
}

export function ActivityLogView({
  activities,
  loading,
  error,
  onRefresh,
}: ActivityLogViewProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">{t.activityTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{t.activitySubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#1F2937] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 text-[#166534] ${loading ? 'animate-spin' : ''}`} />
          <span>{t.refresh}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && activities.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          {t.noRecentActivities}
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {activities.map((item) => (
              <div key={item.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#1F2937] text-sm">
                      {translateAction(item.actionType)}
                    </p>
                    <p className="text-sm text-slate-700 mt-0.5">
                      {formatArabicProductName(item.productName)}
                    </p>
                    {item.details && (
                      <p className="text-xs text-[#166534] font-medium mt-0.5">{item.details}</p>
                    )}
                  </div>
                  {item.quantityChange !== null && item.quantityChange !== 0 && (
                    <span
                      className={`text-sm font-bold font-mono-num shrink-0 ${
                        item.quantityChange > 0 ? 'text-[#166534]' : 'text-amber-700'
                      }`}
                    >
                      {item.quantityChange > 0 ? `+${item.quantityChange}` : item.quantityChange}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {item.username === 'System' ? 'النظام' : item.username} ·{' '}
                  <span className="font-mono-num">{formatDateTime(item.createdAt)}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5 text-start">{t.colAction}</th>
                  <th className="py-3.5 px-5 text-start">{t.colProduct}</th>
                  <th className="py-3.5 px-5 text-start">{t.colChange}</th>
                  <th className="py-3.5 px-5 text-start">{t.colUser}</th>
                  <th className="py-3.5 px-5 text-start">{t.colTime}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {activities.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#1F2937]">
                      {translateAction(item.actionType)}
                    </td>
                    <td className="py-3.5 px-5 text-slate-700">
                      <div>{formatArabicProductName(item.productName)}</div>
                      {item.details && (
                        <div className="text-xs text-[#166534] font-medium mt-0.5">
                          {item.details}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-mono-num font-bold">
                      {item.quantityChange !== null && item.quantityChange !== 0 ? (
                        <span
                          className={
                            item.quantityChange > 0 ? 'text-[#166534]' : 'text-amber-700'
                          }
                        >
                          {item.quantityChange > 0
                            ? `+${item.quantityChange}`
                            : item.quantityChange}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-normal">{t.noChange}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600">
                      {item.username === 'System' ? 'النظام' : item.username}
                    </td>
                    <td className="py-3.5 px-5 text-slate-500 font-mono-num">
                      {formatDateTime(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

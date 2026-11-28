import React, { useEffect, useState } from 'react';
import { Trash2, UserPlus, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import { t } from '../i18n/translations.ts';
import { User } from '../types.ts';

interface StaffModalProps {
  open: boolean;
  currentUser: User;
  onClose: () => void;
}

export function StaffModal({ open, currentUser, onClose }: StaffModalProps) {
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'employee' | 'admin'>('employee');

  const loadStaff = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getUsers();
      setStaff(res.users);
    } catch (err: any) {
      setError(err?.message || t.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadStaff();
    }
  }, [open]);

  if (!open) return null;

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createUser({
        username: username.trim(),
        password,
        email: email.trim() || undefined,
        role,
      });
      setUsername('');
      setPassword('');
      setEmail('');
      setRole('employee');
      await loadStaff();
    } catch (err: any) {
      setError(err?.message || t.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveStaff = async (id: number) => {
    setError('');
    try {
      await api.deleteUser(id);
      await loadStaff();
    } catch (err: any) {
      setError(err?.message || t.errorGeneric);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-modal-title"
    >
      <div className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-lg max-h-[92vh] flex flex-col pb-safe">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div>
            <h2 id="staff-modal-title" className="text-lg font-bold text-[#1F2937]">
              {t.staffTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.staffSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-11 h-11 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleAddStaff} className="space-y-3 pb-5 border-b border-slate-200">
            <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#166534]" />
              <span>{t.addEmployeeTitle}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="staff-username" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.username}
                </label>
                <input
                  id="staff-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={40}
                  required
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937]"
                />
              </div>

              <div>
                <label htmlFor="staff-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.password}
                </label>
                <input
                  id="staff-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="staff-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.emailOptionalLabel}
                </label>
                <input
                  id="staff-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937]"
                />
              </div>

              <div>
                <label htmlFor="staff-role" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.roleLabel}
                </label>
                <select
                  id="staff-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'employee')}
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-[#1F2937]"
                >
                  <option value="employee">{t.roleEmployee}</option>
                  <option value="admin">{t.roleAdmin}</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[48px] px-5 rounded-xl bg-[#166534] hover:bg-[#14532d] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              {submitting ? t.saving : t.addEmployeeBtn}
            </button>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#1F2937]">{t.currentStaffTitle}</h3>
            {loading ? (
              <p className="text-sm text-slate-500">{t.loading}</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {staff.map((member) => (
                  <div key={member.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#1F2937] truncate">
                        {member.username}
                        {member.id === currentUser.id ? ` (${t.youLabel})` : ''}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {member.role === 'admin' ? t.roleAdmin : t.roleEmployee}
                        {member.email ? ` · ${member.email}` : ''}
                      </p>
                    </div>

                    {member.id !== currentUser.id && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(member.id)}
                        aria-label={`${t.delete} ${member.username}`}
                        className="w-11 h-11 rounded-xl hover:bg-red-50 text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

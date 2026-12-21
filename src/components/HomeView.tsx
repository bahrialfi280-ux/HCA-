import React, { useRef, useState } from 'react';
import { Download, KeyRound, Upload } from 'lucide-react';
import { type AdminAuthConfig, type AppData, type TabId, sha256 } from '../types';
import { exportBackupJson, parseBackupJson } from '../lib/storage';
import { btnPrimaryCls, btnSecondaryCls, inputCls, labelCls } from './ui';

interface HomeViewProps {
  data: AppData;
  onNavigate: (tab: TabId) => void;
  onReplaceData: (next: AppData) => void;
  onUpdateAdminAuth: (next: AdminAuthConfig) => void;
  onToast: (m: string) => void;
}

export function HomeView({
  data,
  onNavigate,
  onReplaceData,
  onUpdateAdminAuth,
  onToast,
}: HomeViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [showPwForm, setShowPwForm] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const waitingCheck = data.revisi.filter((x) => x.status === 'Sudah direvisi');

  const stats: Array<{ label: string; value: number; tab: TabId }> = [
    { label: 'Surat masuk', value: data.surat.length, tab: 'surat' },
    {
      label: 'Pengajuan baru',
      value: data.revisi.filter((x) => x.status === 'Diajukan').length,
      tab: 'rev',
    },
    {
      label: 'Revisi terbuka',
      value: data.revisi.filter((x) => x.status === 'Terbuka').length,
      tab: 'rev',
    },
    { label: 'Menunggu dicek', value: waitingCheck.length, tab: 'rev' },
    { label: 'Berkas dept', value: data.arsip.length, tab: 'arsip' },
    { label: 'Template', value: data.dokumen.length, tab: 'tpl' },
    { label: 'Departemen', value: data.depts.length, tab: 'depts' },
    { label: 'Akun', value: data.akun.length, tab: 'akun' },
  ];

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseBackupJson(file);
      onReplaceData(parsed);
      onToast('Backup berhasil dipulihkan');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal membaca file backup.');
    }
  };

  const handleChangeAdminPw = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = adminEmail.trim().toLowerCase();
    if (!u || !newPw) {
      setPwMsg('Isi email admin dan sandi baru.');
      return;
    }
    if (newPw.length < 6) {
      setPwMsg('Sandi minimal 6 karakter.');
      return;
    }
    const hash = await sha256(`${u}:${newPw}`);
    onUpdateAdminAuth({ hash, updatedAt: Date.now() });
    setAdminEmail('');
    setNewPw('');
    setPwMsg('');
    setShowPwForm(false);
    onToast('Kredensial admin diperbarui');
  };

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <section aria-label="Ringkasan data">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stats.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => onNavigate(s.tab)}
              className="text-left p-4 rounded-xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--crimson)] transition-colors"
            >
              <div className="text-2xl md:text-3xl font-bold text-[var(--ink)] tabular-nums tracking-tight">
                {s.value}
              </div>
              <div className="text-xs text-[var(--ink-muted)] mt-1">{s.label}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <section className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Revisi yang sudah diperbaiki
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('rev')}
                className="text-xs font-semibold text-[var(--crimson)] hover:underline whitespace-nowrap shrink-0"
              >
                Buka revisi
              </button>
            </div>
            {waitingCheck.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">
                Belum ada revisi yang menunggu pengecekanmu.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {waitingCheck.map((x) => (
                  <li key={x.id} className="py-2.5 text-sm">
                    <span className="font-semibold text-[var(--ink)]">{x.dept}</span>
                    <span className="text-[var(--ink-muted)]"> — </span>
                    <span className="text-[var(--ink-muted)]">
                      {(x.target || x.pesan || '').slice(0, 100)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-2.5">
            <h2 className="text-base font-semibold text-[var(--ink)]">Alur singkat</h2>
            <ol className="text-sm text-[var(--ink-muted)] space-y-2 list-decimal list-inside leading-relaxed">
              <li>
                Buat akun departemen di menu <span className="font-medium text-[var(--ink)]">Akun</span>:
                isi nama departemen dan sandi, departemen akan otomatis terdaftar.
              </li>
              <li>
                Unggah template sekali di{' '}
                <span className="font-medium text-[var(--ink)]">All Template</span> agar semua
                departemen langsung bisa melihat dan mengunduh.
              </li>
              <li>
                Cek <span className="font-medium text-[var(--ink)]">Arsip Dept</span>, lalu ajukan
                revisi lewat komentar, lampiran file, atau link Google Drive.
              </li>
              <li>
                Surat masuk dicatat lewat pintu login{' '}
                <span className="font-medium text-[var(--ink)]">Surat</span> tanpa sandi, lalu unduh
                rekap resminya sebagai Word atau Excel.
              </li>
            </ol>
          </section>
        </div>

        {/* Right column: local storage backup & admin security */}
        <div className="lg:col-span-5 space-y-5">
          <section className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Backup &amp; pulihkan data
            </h2>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Data tersimpan lokal di browser ini (lampiran file disimpan di IndexedDB). Gunakan
              ekspor JSON secara berkala untuk cadangan atau memindahkan data antar perangkat.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  exportBackupJson(data);
                  onToast('Backup JSON diunduh');
                }}
                className={btnPrimaryCls}
              >
                <Download className="w-4 h-4" />
                Ekspor JSON
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={btnSecondaryCls}
              >
                <Upload className="w-4 h-4" />
                Pulihkan JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImport}
              />
            </div>
          </section>

          <section className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--ink)]">Akses admin</h2>
              <button
                type="button"
                onClick={() => {
                  setShowPwForm((v) => !v);
                  setPwMsg('');
                }}
                className={btnSecondaryCls}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {showPwForm ? 'Tutup' : 'Ganti sandi'}
              </button>
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              Ubah email dan sandi login Admin untuk perangkat ini.
            </p>
            {showPwForm && (
              <form onSubmit={handleChangeAdminPw} className="space-y-3 pt-2 border-t border-[var(--line)]">
                <div>
                  <label htmlFor="adm-email" className={labelCls}>
                    Email admin
                  </label>
                  <input
                    id="adm-email"
                    type="text"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Email admin baru atau saat ini"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="adm-pw" className={labelCls}>
                    Sandi admin baru
                  </label>
                  <input
                    id="adm-pw"
                    type="password"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className={inputCls}
                  />
                </div>
                {pwMsg && <p className="text-xs text-red-600 dark:text-red-400">{pwMsg}</p>}
                <button type="submit" className={btnPrimaryCls}>
                  Simpan akses admin
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

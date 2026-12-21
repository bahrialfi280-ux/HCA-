import React, { useState } from 'react';
import { ArrowRight, KeyRound, Building2, Mail, Moon, Sun } from 'lucide-react';
import { type AdminAuthConfig, type AkunItem, type Role, sha256 } from '../types';
import { LogoMark } from './ui';

interface LoginViewProps {
  akunList: AkunItem[];
  adminAuth: AdminAuthConfig;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSuccess: (role: Role, account: AkunItem | null) => void;
}

export function LoginView({
  akunList,
  adminAuth,
  theme,
  onToggleTheme,
  onSuccess,
}: LoginViewProps) {
  const [mode, setMode] = useState<Role>('dept');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const switchMode = (next: Role) => {
    setMode(next);
    setMessage('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const p = password;

    if (mode !== 'sekum' && (!u || !p)) {
      setMessage('Isi username dan sandi dulu ya.');
      return;
    }

    setBusy(true);
    setMessage('Memeriksa…');
    try {
      if (mode === 'admin') {
        const digest = await sha256(`${u}:${p}`);
        if (digest !== adminAuth.hash) {
          setMessage('Email atau sandi admin salah.');
          return;
        }
        onSuccess('admin', null);
      } else if (mode === 'dept') {
        const acc = akunList.find(
          (a) => String(a.user).toLowerCase() === u && a.aktif !== false
        );
        if (!acc) {
          setMessage('Akun departemen tidak ditemukan atau sedang nonaktif.');
          return;
        }
        const digest = await sha256(`${u}:${p}`);
        if (digest !== acc.hash) {
          setMessage('Username atau kode akses salah.');
          return;
        }
        onSuccess('dept', acc);
      } else {
        onSuccess('sekum', null);
      }
      setMessage('');
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen login-backdrop text-white flex flex-col">
      <div className="flex justify-end p-5">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/25 text-white/90 text-xs font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === 'dark' ? 'Terang' : 'Gelap'}</span>
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center px-5 pb-14">
        <div className="w-full max-w-4xl grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left editorial brand lockup */}
          <div className="lg:col-span-6 text-center lg:text-left space-y-4">
            <div className="flex justify-center lg:justify-start">
              <LogoMark className="w-24 h-24 md:w-28 md:h-28 drop-shadow-[0_6px_24px_rgba(245,190,44,0.38)]" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#ffc93c]">
                HIMMAPIS Arsip
              </h1>
              <p className="text-base md:text-lg text-[#fff3dc] font-medium">
                Himmapis Cinta Administrasi
              </p>
              <p className="text-sm text-[#ffe6c4]/85 max-w-md mx-auto lg:mx-0 leading-relaxed">
                Satu ruang administrasi untuk arsip agenda dan proker departemen, template
                dokumen resmi, alur pengajuan revisi, serta rekapitulasi surat masuk.
              </p>
            </div>
            <div className="hidden lg:flex items-center gap-3 text-xs text-[#ffe6c4]/75 pt-2">
              <span>Arsip Dept</span>
              <span aria-hidden="true">·</span>
              <span>All Template</span>
              <span aria-hidden="true">·</span>
              <span>Pengajuan Revisi</span>
              <span aria-hidden="true">·</span>
              <span>Rekap Word &amp; Excel</span>
            </div>
          </div>

          {/* Right login panel */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 bg-[#3e0407]/70 border border-[#ffc93c]/40 rounded-2xl p-6 md:p-7 space-y-4 backdrop-blur-sm"
          >
            <div>
              <h2 className="text-lg font-semibold text-white">Masuk ke portal</h2>
              <p className="text-xs text-[#ffe6c4]/80 mt-0.5">
                Pilih pintu akses sesuai peran kamu.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 bg-black/25 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => switchMode('dept')}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'dept'
                    ? 'bg-[#ffc93c] text-[#4a0609]'
                    : 'text-[#ffecc2] hover:bg-white/10'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Dept</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('sekum')}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'sekum'
                    ? 'bg-[#ffc93c] text-[#4a0609]'
                    : 'text-[#ffecc2] hover:bg-white/10'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Surat</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('admin')}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'admin'
                    ? 'bg-[#ffc93c] text-[#4a0609]'
                    : 'text-[#ffecc2] hover:bg-white/10'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            </div>

            {mode !== 'sekum' ? (
              <div className="space-y-3">
                <div>
                  <label htmlFor="login-usr" className="block text-xs text-[#ffe6c4]/90 mb-1">
                    {mode === 'admin' ? 'Email admin' : 'Nama departemen'}
                  </label>
                  <input
                    id="login-usr"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    placeholder={
                      mode === 'admin' ? 'Email admin sekretaris umum' : 'Mis. psdm atau kominfo'
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#fffdf8] text-[#2c0b09] border border-[#ffc93c]/70 text-sm placeholder:text-[#8a6a5e] focus:outline-none focus:ring-2 focus:ring-[#ffc93c]"
                  />
                </div>
                <div>
                  <label htmlFor="login-pw" className="block text-xs text-[#ffe6c4]/90 mb-1">
                    Sandi
                  </label>
                  <input
                    id="login-pw"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder={mode === 'admin' ? 'Sandi admin' : 'Kode akses departemen'}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#fffdf8] text-[#2c0b09] border border-[#ffc93c]/70 text-sm placeholder:text-[#8a6a5e] focus:outline-none focus:ring-2 focus:ring-[#ffc93c]"
                  />
                </div>
              </div>
            ) : (
              <div className="py-3 px-4 rounded-xl bg-black/20 border border-white/10 text-sm text-[#fff3dc] leading-relaxed">
                Akses pencatatan <span className="font-semibold text-[#ffc93c]">Surat Masuk</span>{' '}
                terbuka tanpa sandi agar pengurus bisa langsung mencatat surat baru yang diterima.
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#ffc93c] text-[#4a0609] font-bold text-sm hover:bg-[#ffd563] transition-colors disabled:opacity-60"
            >
              <span>{mode === 'sekum' ? 'Buka Surat Masuk' : 'Masuk'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p role="status" className="text-xs text-[#ffdf80] min-h-[1.25rem] text-center">
              {message}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

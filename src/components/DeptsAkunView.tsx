import React, { useMemo, useState } from 'react';
import { KeyRound, Plus, Search } from 'lucide-react';
import {
  type AkunItem,
  type AppData,
  type DeptItem,
  createId,
  matchesSearch,
  sha256,
} from '../types';
import {
  ConfirmDeleteButton,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from './ui';

export function DeptsView({
  data,
  onAddDept,
  onDeleteDept,
  onToast,
}: {
  data: AppData;
  onAddDept: (d: DeptItem) => void;
  onDeleteDept: (id: string) => void;
  onToast: (m: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [nama, setNama] = useState('');
  const [msg, setMsg] = useState('');

  const filtered = useMemo(() => {
    return data.depts
      .filter((d) => matchesSearch(d, query))
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [data.depts, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = nama.trim();
    if (!n) {
      setMsg('Nama departemen wajib diisi.');
      return;
    }
    if (data.depts.some((d) => d.nama.toLowerCase() === n.toLowerCase())) {
      setMsg('Departemen sudah ada.');
      return;
    }
    onAddDept({ id: createId('dep'), nama: n, dibuat: Date.now() });
    setNama('');
    setMsg('');
    setShowAdd(false);
    onToast('Departemen ditambahkan');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari departemen…"
            className={`${inputCls} pl-9`}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAdd((v) => !v);
            setMsg('');
          }}
          className={btnPrimaryCls}
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Tutup' : 'Tambah departemen'}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
        >
          <div>
            <label htmlFor="dep-nama" className={labelCls}>
              Nama departemen
            </label>
            <input
              id="dep-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Mis. PSDM, Kominfo, Advokasi"
              className={inputCls}
            />
          </div>
          {msg && <p className="text-xs text-red-600 dark:text-red-400">{msg}</p>}
          <button type="submit" className={btnPrimaryCls}>
            Simpan departemen
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          Belum ada departemen. Tambahkan dulu untuk memulai arsip.
        </div>
      ) : (
        <div className="divide-y divide-[var(--line)] rounded-xl bg-[var(--surface)] border border-[var(--line)]">
          {filtered.map((d) => {
            const akunCnt = data.akun.filter((a) => a.dept === d.nama).length;
            const arsipCnt = data.arsip.filter((a) => a.dept === d.nama).length;
            return (
              <div key={d.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink)]">{d.nama}</h3>
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums mt-0.5">
                    {akunCnt} akun · {arsipCnt} berkas
                  </p>
                </div>
                <ConfirmDeleteButton
                  onConfirm={() => {
                    onDeleteDept(d.id);
                    onToast('Departemen dihapus');
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AkunView({
  data,
  onAddDept,
  onAddAkun,
  onUpdateAkun,
  onDeleteAkun,
  onToast,
}: {
  data: AppData;
  onAddDept: (d: DeptItem) => void;
  onAddAkun: (a: AkunItem) => void;
  onUpdateAkun: (id: string, patch: Partial<AkunItem>) => void;
  onDeleteAkun: (id: string) => void;
  onToast: (m: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [dept, setDept] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');

  const [editPwId, setEditPwId] = useState<string | null>(null);
  const [editPw, setEditPw] = useState('');
  const [editMsg, setEditMsg] = useState('');

  const filtered = useMemo(() => {
    return data.akun
      .filter((a) => matchesSearch(a, query))
      .sort((a, b) => String(a.dept).localeCompare(String(b.dept)));
  }, [data.akun, query]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = dept.trim();
    if (!n || !pw) {
      setMsg('Nama departemen dan sandi wajib diisi.');
      return;
    }
    if (pw.length < 4) {
      setMsg('Sandi minimal 4 karakter.');
      return;
    }
    const u = n.toLowerCase();
    if (data.akun.some((a) => String(a.user).toLowerCase() === u)) {
      setMsg('Akun departemen itu sudah ada.');
      return;
    }
    if (!data.depts.some((d) => d.nama.toLowerCase() === u)) {
      onAddDept({ id: createId('dep'), nama: n, dibuat: Date.now() });
    }
    const hash = await sha256(`${u}:${pw}`);
    onAddAkun({
      id: createId('akn'),
      dept: n,
      user: u,
      nama: n,
      hash,
      aktif: true,
      dibuat: Date.now(),
    });
    setDept('');
    setPw('');
    setMsg('');
    setShowAdd(false);
    onToast('Akun departemen dibuat');
  };

  const handleResetPw = async (e: React.FormEvent, acc: AkunItem) => {
    e.preventDefault();
    if (!editPw || editPw.length < 4) {
      setEditMsg('Sandi minimal 4 karakter.');
      return;
    }
    const hash = await sha256(`${String(acc.user).toLowerCase()}:${editPw}`);
    onUpdateAkun(acc.id, { hash });
    setEditPw('');
    setEditMsg('');
    setEditPwId(null);
    onToast('Sandi diganti');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari akun departemen…"
            className={`${inputCls} pl-9`}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAdd((v) => !v);
            setMsg('');
          }}
          className={btnPrimaryCls}
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Tutup' : 'Buat akun departemen'}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="akn-dept" className={labelCls}>
                Nama departemen
              </label>
              <input
                id="akn-dept"
                type="text"
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                placeholder="Mis. PSDM"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="akn-pw" className={labelCls}>
                Sandi (kamu yang menentukan)
              </label>
              <input
                id="akn-pw"
                type="password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                placeholder="Minimal 4 karakter"
                className={inputCls}
              />
            </div>
          </div>
          {msg && <p className="text-xs text-red-600 dark:text-red-400">{msg}</p>}
          <button type="submit" className={btnPrimaryCls}>
            Buat akun
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          Belum ada akun departemen. Klik Buat akun departemen untuk menambahkan.
        </div>
      ) : (
        <div className="divide-y divide-[var(--line)] rounded-xl bg-[var(--surface)] border border-[var(--line)]">
          {filtered.map((a) => (
            <div key={a.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink)]">{a.dept}</h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    Username: <span className="font-mono">{a.user}</span>
                    {a.aktif === false ? ' · Nonaktif' : ' · Aktif'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateAkun(a.id, { aktif: a.aktif === false });
                      onToast(a.aktif === false ? 'Akun diaktifkan' : 'Akun dinonaktifkan');
                    }}
                    className={btnSecondaryCls}
                  >
                    {a.aktif === false ? 'Aktifkan' : 'Nonaktifkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditPwId(editPwId === a.id ? null : a.id);
                      setEditPw('');
                      setEditMsg('');
                    }}
                    className={btnSecondaryCls}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {editPwId === a.id ? 'Tutup' : 'Ganti sandi'}
                  </button>
                  <ConfirmDeleteButton
                    onConfirm={() => {
                      onDeleteAkun(a.id);
                      onToast('Akun dihapus');
                    }}
                  />
                </div>
              </div>

              {editPwId === a.id && (
                <form
                  onSubmit={(e) => handleResetPw(e, a)}
                  className="pt-2 border-t border-[var(--line)] flex flex-wrap items-end gap-2"
                >
                  <div className="flex-1 min-w-[200px]">
                    <label className={labelCls}>Sandi baru untuk {a.dept}</label>
                    <input
                      type="password"
                      value={editPw}
                      onChange={(e) => setEditPw(e.target.value)}
                      placeholder="Minimal 4 karakter"
                      className={inputCls}
                    />
                  </div>
                  <button type="submit" className={btnPrimaryCls}>
                    Simpan sandi
                  </button>
                  {editMsg && (
                    <p className="w-full text-xs text-red-600 dark:text-red-400">{editMsg}</p>
                  )}
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

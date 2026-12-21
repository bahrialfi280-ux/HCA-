import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  KAT,
  type Role,
  type TemplateItem,
  createId,
  formatDateId,
  matchesSearch,
} from '../types';
import { deleteLocalFile, uploadLocalFile } from '../lib/storage';
import {
  ConfirmDeleteButton,
  FileAttachment,
  btnPrimaryCls,
  inputCls,
  labelCls,
} from './ui';

interface TemplateViewProps {
  role: Role;
  items: TemplateItem[];
  onAdd: (item: TemplateItem) => void;
  onDelete: (id: string) => void;
  onPreview: (file: { fileUrl: string; fileName: string }) => void;
  onToast: (m: string) => void;
}

export function TemplateView({
  role,
  items,
  onAdd,
  onDelete,
  onPreview,
  onToast,
}: TemplateViewProps) {
  const [query, setQuery] = useState('');
  const [katFilter, setKatFilter] = useState('Semua');
  const [showAdd, setShowAdd] = useState(false);

  const [judul, setJudul] = useState('');
  const [kat, setKat] = useState(KAT[0]);
  const [cat, setCat] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const filtered = useMemo(() => {
    return items
      .filter((r) => (katFilter === 'Semua' || r.kat === katFilter) && matchesSearch(r, query))
      .sort((a, b) => String(a.kat).localeCompare(String(b.kat)) || b.dibuat - a.dibuat);
  }, [items, katFilter, query]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) {
      setMsg('Judul wajib diisi.');
      return;
    }
    setBusy(true);
    setMsg('Menyimpan…');
    try {
      const meta = file ? await uploadLocalFile(file) : {};
      onAdd({
        id: createId('tpl'),
        judul: judul.trim(),
        kat,
        cat: cat.trim() || undefined,
        ...meta,
        dibuat: Date.now(),
      });
      setJudul('');
      setCat('');
      setFile(null);
      setMsg('');
      setShowAdd(false);
      onToast('Template ditambahkan');
    } catch (err) {
      setMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari template, AD/ART, SOP, RPPK…"
            className={`${inputCls} pl-9`}
          />
        </div>
        {role === 'admin' && (
          <button
            type="button"
            onClick={() => {
              setShowAdd((v) => !v);
              setMsg('');
            }}
            className={btnPrimaryCls}
          >
            <Plus className="w-4 h-4" />
            {showAdd ? 'Tutup' : 'Tambah template'}
          </button>
        )}
      </div>

      {/* Category filter bar (interactive buttons) */}
      <div className="flex flex-wrap gap-1.5">
        {['Semua', ...KAT].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKatFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              katFilter === k
                ? 'bg-[var(--crimson)] text-[var(--crimson-ink)]'
                : 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      {showAdd && role === 'admin' && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tpl-judul" className={labelCls}>
                Judul template
              </label>
              <input
                id="tpl-judul"
                type="text"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Mis. Template Surat Undangan"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="tpl-kat" className={labelCls}>
                Kategori
              </label>
              <select
                id="tpl-kat"
                value={kat}
                onChange={(e) => setKat(e.target.value)}
                className={inputCls}
              >
                {KAT.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="tpl-cat" className={labelCls}>
              Catatan / versi
            </label>
            <input
              id="tpl-cat"
              type="text"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              placeholder="Mis. Edisi terbaru periode 2027–2028"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tpl-file" className={labelCls}>
              Berkas PDF atau gambar (opsional, maks. 10 MB)
            </label>
            <input
              id="tpl-file"
              type="file"
              accept="image/*,.pdf,.mp4,.csv,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-[var(--ink-muted)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--surface-subtle)] file:text-[var(--ink)] file:font-medium"
            />
          </div>
          {msg && <p className="text-xs text-[var(--ink-muted)]">{msg}</p>}
          <button type="submit" disabled={busy} className={btnPrimaryCls}>
            {busy ? 'Menyimpan…' : 'Simpan template'}
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          Belum ada template yang cocok.
        </div>
      ) : (
        <div className="divide-y divide-[var(--line)] rounded-xl bg-[var(--surface)] border border-[var(--line)]">
          {filtered.map((r) => (
            <div key={r.id} className="p-4 space-y-1">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">
                    {r.judul || '(tanpa judul)'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                    {[r.kat, r.cat, formatDateId(r.dibuat)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {role === 'admin' && (
                  <ConfirmDeleteButton
                    onConfirm={async () => {
                      await deleteLocalFile(r.fileUrl);
                      onDelete(r.id);
                      onToast('Template dihapus');
                    }}
                  />
                )}
              </div>
              <FileAttachment item={r} onPreview={onPreview} onToast={onToast} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Download, Plus, Search } from 'lucide-react';
import {
  ASAL,
  KOP,
  LAMP,
  PERIHAL,
  type Role,
  type SuratItem,
  createId,
  formatDateSlash,
  getAsal,
  matchesSearch,
} from '../types';
import { SURAT_COLUMNS, downloadSuratExcel, downloadSuratWord } from '../lib/exports';
import { deleteLocalFile, uploadLocalFile } from '../lib/storage';
import {
  ConfirmDeleteButton,
  FileAttachment,
  SelectOrCustom,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from './ui';

interface SuratViewProps {
  role: Role;
  items: SuratItem[];
  onAdd: (item: SuratItem) => void;
  onDelete: (id: string) => void;
  onPreview: (file: { fileUrl: string; fileName: string }) => void;
  onToast: (m: string) => void;
}

export function SuratView({
  role,
  items,
  onAdd,
  onDelete,
  onPreview,
  onToast,
}: SuratViewProps) {
  const [query, setQuery] = useState('');
  const [filterAsal, setFilterAsal] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Entry form state
  const [tgl, setTgl] = useState(() => new Date().toISOString().slice(0, 10));
  const [nomor, setNomor] = useState('');
  const [asal, setAsal] = useState(ASAL[0]);
  const [perihal, setPerihal] = useState(PERIHAL[0]);
  const [lamp, setLamp] = useState(LAMP[0]);
  const [ket, setKet] = useState('Diterima');
  const [penerima, setPenerima] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const filtered = useMemo(() => {
    return items
      .filter((x) => matchesSearch(x, query) && (!filterAsal || getAsal(x) === filterAsal))
      .sort((x, y) => String(y.tgl || '').localeCompare(String(x.tgl || '')) || y.dibuat - x.dibuat);
  }, [items, query, filterAsal]);

  const indexMap = useMemo(() => {
    const asc = items
      .slice()
      .sort((x, y) => String(x.tgl || '').localeCompare(String(y.tgl || '')) || x.dibuat - y.dibuat);
    return new Map(asc.map((x, i) => [x.id, i + 1]));
  }, [items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asal.trim()) {
      setMsg('Asal surat wajib diisi.');
      return;
    }
    if (!perihal.trim()) {
      setMsg('Perihal wajib diisi.');
      return;
    }
    setBusy(true);
    setMsg('Menyimpan…');
    try {
      const meta = file ? await uploadLocalFile(file) : {};
      onAdd({
        id: createId('srt'),
        tgl,
        nomor: nomor.trim() || undefined,
        asal: asal.trim(),
        perihal: perihal.trim(),
        lamp: lamp.trim() || '-',
        ket: ket.trim() || 'Diterima',
        penerima: penerima.trim() || undefined,
        lokasi: lokasi.trim() || undefined,
        ...meta,
        dibuat: Date.now(),
      });
      setNomor('');
      setPenerima('');
      setLokasi('');
      setKet('Diterima');
      setFile(null);
      setMsg('');
      setShowForm(false);
      onToast('Surat tercatat');
    } catch (err) {
      setMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleWord = async () => {
    if (!filtered.length) {
      onToast('Belum ada surat untuk diunduh.');
      return;
    }
    try {
      await downloadSuratWord(filtered);
      onToast('File Word diunduh');
    } catch {
      onToast('Gagal membuat file Word.');
    }
  };

  const handleExcel = () => {
    if (!filtered.length) {
      onToast('Belum ada surat untuk diunduh.');
      return;
    }
    try {
      downloadSuratExcel(filtered);
      onToast('File Excel diunduh');
    } catch {
      onToast('Gagal membuat file Excel.');
    }
  };

  return (
    <div className="space-y-4">
      {role === 'sekum' && (
        <section className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--line)] text-center space-y-2">
          <div className="text-xs text-[var(--ink-muted)] font-medium">Surat Masuk</div>
          <h2 className="text-xl font-bold text-[var(--ink)]">Halo, HCA!</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            HIMMAPIS Cinta Administrasi · Catat surat masuk di sini.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setShowForm((v) => !v);
                setMsg('');
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" />
              {showForm ? 'Tutup form' : 'Mulai mencatat surat'}
            </button>
          </div>
        </section>
      )}

      {showForm && role === 'sekum' && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="srt-tgl" className={labelCls}>
                Tanggal surat masuk
              </label>
              <input
                id="srt-tgl"
                type="date"
                value={tgl}
                onChange={(e) => setTgl(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="srt-nomor" className={labelCls}>
                Nomor surat
              </label>
              <input
                id="srt-nomor"
                type="text"
                value={nomor}
                onChange={(e) => setNomor(e.target.value)}
                placeholder="Mis. 012/A/HIMABI/III/2027"
                className={inputCls}
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="srt-asal" className={labelCls}>
                Asal surat (pengirim)
              </label>
              <SelectOrCustom id="srt-asal" options={ASAL} value={asal} onChange={setAsal} />
            </div>
            <div>
              <label htmlFor="srt-perihal" className={labelCls}>
                Perihal
              </label>
              <SelectOrCustom
                id="srt-perihal"
                options={PERIHAL}
                value={perihal}
                onChange={setPerihal}
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="srt-lamp" className={labelCls}>
                Lampiran
              </label>
              <SelectOrCustom id="srt-lamp" options={LAMP} value={lamp} onChange={setLamp} />
            </div>
            <div>
              <label htmlFor="srt-ket" className={labelCls}>
                Keterangan
              </label>
              <input
                id="srt-ket"
                type="text"
                value={ket}
                onChange={(e) => setKet(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="srt-penerima" className={labelCls}>
                Penerima
              </label>
              <input
                id="srt-penerima"
                type="text"
                value={penerima}
                onChange={(e) => setPenerima(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label htmlFor="srt-lokasi" className={labelCls}>
              Lokasi hard file (no. map / rak)
            </label>
            <input
              id="srt-lokasi"
              type="text"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Mis. Map Merah 02, Rak A"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="srt-file" className={labelCls}>
              Scan surat: PDF atau foto (opsional, maks. 10 MB)
            </label>
            <input
              id="srt-file"
              type="file"
              accept="image/*,.pdf,.mp4,.csv,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-[var(--ink-muted)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--surface-subtle)] file:text-[var(--ink)] file:font-medium"
            />
          </div>
          {msg && <p className="text-xs text-[var(--ink-muted)]">{msg}</p>}
          <button type="submit" disabled={busy} className={btnPrimaryCls}>
            Simpan surat
          </button>
        </form>
      )}

      {/* Search & filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor, asal, perihal, lokasi map…"
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          aria-label="Filter asal surat"
          value={filterAsal}
          onChange={(e) => setFilterAsal(e.target.value)}
          className={`${inputCls} sm:w-56`}
        >
          <option value="">Semua asal surat</option>
          {ASAL.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {role === 'admin' && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleWord} className={btnPrimaryCls}>
            <Download className="w-4 h-4" />
            Unduh Word
          </button>
          <button type="button" onClick={handleExcel} className={btnSecondaryCls}>
            <Download className="w-4 h-4" />
            Unduh Excel
          </button>
          <span className="text-xs text-[var(--ink-muted)]">
            Sesuai pencarian dan filter di atas, urut dari tanggal terlama.
          </span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          Belum ada surat masuk yang tercatat.
        </div>
      ) : role === 'admin' ? (
        /* Official HIMMAPIS KOP surat preview table */
        <div className="kop-paper rounded-xl border border-[var(--line)] p-5 md:p-6 overflow-x-auto space-y-3">
          <div className="text-center border-b-[5px] border-double border-[#555] pb-2">
            <div className="font-bold text-lg">{KOP.jabatan}</div>
            <div className="font-bold text-lg">{KOP.periode}</div>
            <div className="italic text-xs">{KOP.alamat}</div>
            <div className="italic text-xs">{KOP.kontak}</div>
          </div>
          <div className="text-center pt-1">
            <div className="font-bold text-base">{KOP.judul}</div>
            <div className="font-bold text-base">{KOP.kode}</div>
          </div>
          <table className="w-full min-w-[680px] border-collapse table-fixed text-sm tabular-nums">
            <colgroup>
              {[6, 11, 20, 12, 16, 10, 12, 13].map((pct, i) => (
                <col key={i} style={{ width: `${pct}%` }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {SURAT_COLUMNS.map(([title]) => (
                  <th key={title}>{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered
                .slice()
                .reverse()
                .map((x, idx) => (
                  <tr key={x.id}>
                    {SURAT_COLUMNS.map(([title, getter]) => (
                      <td key={title}>{getter(x, idx)}</td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="divide-y divide-[var(--line)] rounded-xl bg-[var(--surface)] border border-[var(--line)]">
          {filtered.map((x) => (
            <div key={x.id} className="p-4 space-y-1">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[var(--ink)] tabular-nums">
                    {indexMap.get(x.id)}. {getAsal(x)} — {x.perihal || '(tanpa perihal)'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                    {[
                      formatDateSlash(x.tgl),
                      x.nomor ? `Nomor: ${x.nomor}` : null,
                      `Lampiran: ${x.lamp || '-'}`,
                      x.ket || 'Diterima',
                      x.penerima ? `Penerima: ${x.penerima}` : null,
                      x.lokasi ? `Lokasi: ${x.lokasi}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <ConfirmDeleteButton
                  onConfirm={async () => {
                    await deleteLocalFile(x.fileUrl);
                    onDelete(x.id);
                    onToast('Surat dihapus');
                  }}
                />
              </div>
              <FileAttachment item={x} onPreview={onPreview} onToast={onToast} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

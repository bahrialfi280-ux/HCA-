import React, { useMemo, useState } from 'react';
import { ChevronRight, Folder, FolderPlus, Plus, Search } from 'lucide-react';
import {
  type AkunItem,
  type AppData,
  type ArsipItem,
  type FolderItem,
  JENIS_LABEL,
  type Role,
  createId,
  formatDateId,
  isValidHttpsUrl,
  matchesSearch,
} from '../types';
import { deleteLocalFile, uploadLocalFile } from '../lib/storage';
import {
  ConfirmDeleteButton,
  FileAttachment,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from './ui';

interface ArsipViewProps {
  role: Role;
  me: AkunItem | null;
  data: AppData;
  deptNames: string[];
  onAddFolder: (folder: FolderItem) => void;
  onDeleteFolder: (id: string) => void;
  onAddArsip: (item: ArsipItem) => void;
  onDeleteArsip: (id: string) => void;
  onStartRevisiFromFile: (dept: string, target: string) => void;
  onPreview: (file: { fileUrl: string; fileName: string }) => void;
  onToast: (m: string) => void;
}

export function ArsipView({
  role,
  me,
  data,
  deptNames,
  onAddFolder,
  onDeleteFolder,
  onAddArsip,
  onDeleteArsip,
  onStartRevisiFromFile,
  onPreview,
  onToast,
}: ArsipViewProps) {
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [jenis, setJenis] = useState<'agenda' | 'proker' | null>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showAddFile, setShowAddFile] = useState(false);

  // Add file form state
  const [nama, setNama] = useState('');
  const [link, setLink] = useState('');
  const [cat, setCat] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  const dp = role === 'dept' ? me?.dept || '' : selectedDept;

  const folders = useMemo(() => {
    if (!dp || !jenis) return [];
    return data.folders
      .filter((f) => f.dept === dp && f.jenis === jenis)
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [data.folders, dp, jenis]);

  const countInFolder = (fId: string) =>
    data.arsip.filter((a) => a.dept === dp && a.jenis === jenis && a.folder === fId).length;

  const currentFolder =
    folderId === '_' ? { id: '_', nama: 'Umum (tanpa folder)' } : folders.find((f) => f.id === folderId);

  const items = useMemo(() => {
    if (!dp || !jenis || folderId === null) return [];
    return data.arsip
      .filter(
        (a) =>
          a.dept === dp && a.jenis === jenis && a.folder === folderId && matchesSearch(a, query)
      )
      .sort((a, b) => b.dibuat - a.dibuat);
  }, [data.arsip, dp, jenis, folderId, query]);

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const n = newFolderName.trim();
    if (!n || !dp || !jenis) {
      onToast('Isi nama folder dulu.');
      return;
    }
    if (folders.some((f) => f.nama.toLowerCase() === n.toLowerCase())) {
      onToast('Folder itu sudah ada.');
      return;
    }
    const created: FolderItem = {
      id: createId('fld'),
      dept: dp,
      jenis,
      nama: n,
      dibuat: Date.now(),
    };
    onAddFolder(created);
    setNewFolderName('');
    setFolderId(created.id);
    onToast('Folder dibuat');
  };

  const handleSaveFiles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dp || !jenis || folderId === null) return;
    const trimmedLink = link.trim();
    if (trimmedLink && !isValidHttpsUrl(trimmedLink)) {
      setFormMsg('Link harus diawali https://');
      return;
    }
    if (files.length === 0 && !trimmedLink) {
      setFormMsg('Pilih file atau tempel link Google Drive dulu.');
      return;
    }

    setBusy(true);
    setFormMsg('Menyimpan…');
    try {
      if (files.length > 0) {
        for (const f of files) {
          setFormMsg(`Mengunggah ${f.name}…`);
          const meta = await uploadLocalFile(f);
          onAddArsip({
            id: createId('ars'),
            nama: files.length > 1 || !nama.trim() ? f.name : nama.trim(),
            cat: cat.trim() || undefined,
            fileUrl: meta.fileUrl,
            fileName: meta.fileName,
            link: trimmedLink || undefined,
            dept: dp,
            jenis,
            folder: folderId,
            by: me ? me.nama : 'Admin',
            dibuat: Date.now(),
          });
        }
      } else {
        onAddArsip({
          id: createId('ars'),
          nama: nama.trim() || 'Berkas dari link',
          cat: cat.trim() || undefined,
          fileUrl: trimmedLink,
          fileName: 'Buka link',
          dept: dp,
          jenis,
          folder: folderId,
          by: me ? me.nama : 'Admin',
          dibuat: Date.now(),
        });
      }
      setNama('');
      setLink('');
      setCat('');
      setFiles([]);
      setFormMsg('');
      setShowAddFile(false);
      onToast('Berkas tersimpan');
    } catch (err) {
      setFormMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {role === 'admin' && (
        <div className="max-w-sm">
          <label htmlFor="arsip-dept-sel" className={labelCls}>
            Departemen
          </label>
          <select
            id="arsip-dept-sel"
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setJenis(null);
              setFolderId(null);
              setShowAddFile(false);
              setQuery('');
            }}
            className={inputCls}
          >
            <option value="">— Pilih departemen —</option>
            {deptNames.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      )}

      {!dp ? (
        <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          {deptNames.length > 0
            ? 'Pilih departemen terlebih dahulu untuk melihat folder arsip.'
            : 'Belum ada departemen. Buat dulu di menu Departemen atau Akun.'}
        </div>
      ) : !jenis ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {(['agenda', 'proker'] as const).map((j) => {
            const count = data.arsip.filter((a) => a.dept === dp && a.jenis === j).length;
            return (
              <button
                key={j}
                type="button"
                onClick={() => {
                  setJenis(j);
                  setFolderId(null);
                  setQuery('');
                  setShowAddFile(false);
                }}
                className="flex items-center gap-4 p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--crimson)] text-left transition-colors"
              >
                <div className="w-11 h-11 rounded-lg bg-[var(--gold-soft)] text-[var(--gold-ink)] flex items-center justify-center shrink-0">
                  <Folder className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-base font-semibold text-[var(--ink)]">{JENIS_LABEL[j]}</div>
                  <div className="text-xs text-[var(--ink-muted)] tabular-nums mt-0.5">
                    {count} berkas
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm">
            <button
              type="button"
              onClick={() => {
                setJenis(null);
                setFolderId(null);
                setShowAddFile(false);
              }}
              className="text-[var(--crimson)] font-medium hover:underline"
            >
              Arsip
            </button>
            <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
            <button
              type="button"
              onClick={() => {
                setFolderId(null);
                setShowAddFile(false);
              }}
              className={
                folderId === null
                  ? 'text-[var(--ink)] font-semibold'
                  : 'text-[var(--crimson)] font-medium hover:underline'
              }
            >
              {JENIS_LABEL[jenis]}
            </button>
            {folderId !== null && (
              <>
                <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                <span className="text-[var(--ink)] font-semibold">
                  {currentFolder ? currentFolder.nama : 'Folder'}
                </span>
              </>
            )}
          </nav>

          {folderId === null ? (
            <div className="space-y-4">
              <form onSubmit={handleCreateFolder} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Nama folder baru, mis. Agenda 1"
                  className={`${inputCls} flex-1 min-w-[200px]`}
                />
                <button type="submit" className={btnPrimaryCls}>
                  <FolderPlus className="w-4 h-4" />
                  Buat folder
                </button>
              </form>

              {folders.length === 0 && countInFolder('_') === 0 ? (
                <div className="py-10 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
                  Belum ada folder di {JENIS_LABEL[jenis]}. Buat folder pertama di atas.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    ...(countInFolder('_') > 0
                      ? [{ id: '_', nama: 'Umum (tanpa folder)' }]
                      : []),
                    ...folders,
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFolderId(f.id);
                        setQuery('');
                        setShowAddFile(false);
                      }}
                      className="flex items-center gap-3.5 p-4 rounded-xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--crimson)] text-left transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[var(--surface-subtle)] text-[var(--crimson)] flex items-center justify-center shrink-0">
                        <Folder className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--ink)] truncate">
                          {f.nama}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                          {countInFolder(f.id)} berkas
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari berkas…"
                    className={`${inputCls} pl-9`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddFile((v) => !v);
                    setFormMsg('');
                  }}
                  className={btnPrimaryCls}
                >
                  <Plus className="w-4 h-4" />
                  {showAddFile ? 'Tutup' : 'Tambah file'}
                </button>
              </div>

              {showAddFile && (
                <form
                  onSubmit={handleSaveFiles}
                  className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
                >
                  <div>
                    <label htmlFor="ars-nama" className={labelCls}>
                      Nama berkas (kosongkan untuk pakai nama file)
                    </label>
                    <input
                      id="ars-nama"
                      type="text"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ars-link" className={labelCls}>
                      Link Google Drive (untuk Word, Excel, PPT)
                    </label>
                    <input
                      id="ars-link"
                      type="url"
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      placeholder="https://drive.google.com/…"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ars-cat" className={labelCls}>
                      Catatan
                    </label>
                    <input
                      id="ars-cat"
                      type="text"
                      value={cat}
                      onChange={(e) => setCat(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ars-file" className={labelCls}>
                      Berkas: PDF, gambar, MP4, CSV, TXT (boleh pilih beberapa, maks. 10 MB per file)
                    </label>
                    <input
                      id="ars-file"
                      type="file"
                      multiple
                      accept="image/*,.pdf,.mp4,.csv,.txt"
                      onChange={(e) => setFiles(Array.from(e.target.files || []))}
                      className="w-full text-sm text-[var(--ink-muted)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--surface-subtle)] file:text-[var(--ink)] file:font-medium"
                    />
                  </div>
                  {formMsg && <p className="text-xs text-[var(--ink-muted)]">{formMsg}</p>}
                  <button type="submit" disabled={busy} className={btnPrimaryCls}>
                    {busy ? 'Menyimpan…' : 'Simpan berkas'}
                  </button>
                </form>
              )}

              {items.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)] space-y-3">
                  <p>Belum ada berkas di folder ini.</p>
                  {countInFolder(folderId) === 0 && folderId !== '_' && !query && (
                    <ConfirmDeleteButton
                      label="Hapus folder kosong ini"
                      confirmLabel="Yakin hapus folder?"
                      onConfirm={() => {
                        onDeleteFolder(folderId);
                        setFolderId(null);
                        onToast('Folder dihapus');
                      }}
                    />
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)] rounded-xl bg-[var(--surface)] border border-[var(--line)]">
                  {items.map((a) => (
                    <div key={a.id} className="p-4 space-y-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-[var(--ink)]">{a.nama}</h3>
                          <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                            {[formatDateId(a.dibuat), a.by, a.cat].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {role === 'admin' && (
                            <button
                              type="button"
                              onClick={() =>
                                onStartRevisiFromFile(
                                  dp,
                                  `${JENIS_LABEL[jenis]} / ${currentFolder?.nama || ''} / ${a.nama}`
                                )
                              }
                              className={btnSecondaryCls}
                            >
                              Ajukan revisi
                            </button>
                          )}
                          <ConfirmDeleteButton
                            onConfirm={async () => {
                              await deleteLocalFile(a.fileUrl);
                              onDeleteArsip(a.id);
                              onToast('Berkas dihapus');
                            }}
                          />
                        </div>
                      </div>
                      <FileAttachment item={a} onPreview={onPreview} onToast={onToast} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

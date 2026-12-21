import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import {
  type AkunItem,
  type BalasanItem,
  type RevisiItem,
  type Role,
  createId,
  formatDateId,
  isValidHttpsUrl,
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

interface RevisiViewProps {
  role: Role;
  me: AkunItem | null;
  deptNames: string[];
  revisiList: RevisiItem[];
  balasanList: BalasanItem[];
  prefill?: { dept: string; target: string } | null;
  onClearPrefill: () => void;
  onAddRevisi: (item: RevisiItem) => void;
  onUpdateRevisi: (id: string, patch: Partial<RevisiItem>) => void;
  onDeleteRevisi: (id: string) => void;
  onAddBalasan: (item: BalasanItem) => void;
  onPreview: (file: { fileUrl: string; fileName: string }) => void;
  onToast: (m: string) => void;
}

export function RevisiView({
  role,
  me,
  deptNames,
  revisiList,
  balasanList,
  prefill,
  onClearPrefill,
  onAddRevisi,
  onUpdateRevisi,
  onDeleteRevisi,
  onAddBalasan,
  onPreview,
  onToast,
}: RevisiViewProps) {
  const [selectedDept, setSelectedDept] = useState<string>(deptNames[0] || '');
  const [showNew, setShowNew] = useState(false);

  // New revision state
  const [target, setTarget] = useState('');
  const [pesan, setPesan] = useState('');
  const [hp, setHp] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Reply / approve state
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [replyMsg, setReplyMsg] = useState('');

  const [approveOpenId, setApproveOpenId] = useState<string | null>(null);
  const [approveNote, setApproveNote] = useState('Jangan lupa simpan di arsip ya.');

  useEffect(() => {
    if (prefill) {
      setSelectedDept(prefill.dept);
      setTarget(prefill.target);
      setShowNew(true);
      onClearPrefill();
    } else if (role === 'admin' && !deptNames.includes(selectedDept)) {
      setSelectedDept(deptNames[0] || '');
    }
  }, [prefill, role, deptNames, selectedDept, onClearPrefill]);

  const activeDept = role === 'dept' ? me?.dept || '' : selectedDept;

  const visibleRevisi = useMemo(() => {
    return revisiList
      .filter((r) => r.dept === activeDept)
      .sort((a, b) => b.dibuat - a.dibuat);
  }, [revisiList, activeDept]);

  const whoLabel = role === 'admin' ? 'Admin (Sekum)' : `Departemen ${me?.dept || ''}`;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDept) return;
    if (role === 'dept' && !/^\+?[\d\s-]{8,20}$/.test(hp.trim())) {
      setMsg('Isi nomor yang bisa dihubungi, mis. 0812xxxxxxxx.');
      return;
    }
    const trimmedLink = link.trim();
    if (trimmedLink && !isValidHttpsUrl(trimmedLink)) {
      setMsg('Link harus diawali https://');
      return;
    }
    if (!pesan.trim() && !file && !trimmedLink) {
      setMsg('Isi catatan pengajuan atau lampirkan file.');
      return;
    }

    setBusy(true);
    setMsg('Menyimpan…');
    try {
      const meta: { fileUrl?: string; fileName?: string } = file
        ? await uploadLocalFile(file)
        : {};
      const item: RevisiItem = {
        id: createId('rev'),
        dept: activeDept,
        target: target.trim() || undefined,
        pesan: pesan.trim() || undefined,
        hp: hp.trim() || undefined,
        fileUrl: meta.fileUrl || (trimmedLink || undefined),
        fileName: meta.fileName || (trimmedLink ? 'Buka link' : undefined),
        link: meta.fileUrl && trimmedLink ? trimmedLink : undefined,
        dari: role === 'dept' ? 'dept' : 'admin',
        status: role === 'dept' ? 'Diajukan' : 'Terbuka',
        dibuat: Date.now(),
      };
      onAddRevisi(item);
      setTarget('');
      setPesan('');
      setHp('');
      setLink('');
      setFile(null);
      setMsg('');
      setShowNew(false);
      onToast(role === 'dept' ? 'Pengajuan dikirim ke admin' : 'Revisi dikirim');
    } catch (err) {
      setMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent, revId: string) => {
    e.preventDefault();
    if (!replyText.trim() && !replyFile) {
      setReplyMsg('Isi komentar atau lampirkan file/gambar.');
      return;
    }
    setBusy(true);
    setReplyMsg('Mengirim…');
    try {
      const meta = replyFile ? await uploadLocalFile(replyFile) : {};
      onAddBalasan({
        id: createId('bal'),
        rev: revId,
        dari: role,
        nama: whoLabel,
        pesan: replyText.trim() || undefined,
        ...meta,
        dibuat: Date.now(),
      });
      setReplyText('');
      setReplyFile(null);
      setReplyMsg('');
      setReplyOpenId(null);
      onToast('Komentar terkirim');
    } catch (err) {
      setReplyMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  if (role === 'admin' && deptNames.length === 0) {
    return (
      <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
        Belum ada departemen. Buat dulu di menu Departemen atau Akun.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        {role === 'admin' && (
          <div className="w-full sm:w-72">
            <label htmlFor="rev-dept-sel" className={labelCls}>
              Pilih departemen
            </label>
            <select
              id="rev-dept-sel"
              value={activeDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setShowNew(false);
                setReplyOpenId(null);
                setApproveOpenId(null);
              }}
              className={inputCls}
            >
              {deptNames.map((d) => {
                const pending = revisiList.filter(
                  (r) => r.dept === d && !['Selesai', 'Disetujui'].includes(r.status)
                ).length;
                return (
                  <option key={d} value={d}>
                    {d}
                    {pending > 0 ? ` (${pending} belum selesai)` : ''}
                  </option>
                );
              })}
            </select>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setShowNew((v) => !v);
            setMsg('');
          }}
          className={btnPrimaryCls}
        >
          <Plus className="w-4 h-4" />
          {showNew
            ? 'Tutup'
            : role === 'dept'
              ? 'Ajukan revisi ke admin'
              : `Ajukan revisi ke ${activeDept}`}
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
        >
          <div>
            <label htmlFor="rev-target" className={labelCls}>
              {role === 'dept' ? 'Berkas yang diajukan' : 'Bagian yang direvisi (berkas / halaman)'}
            </label>
            <input
              id="rev-target"
              type="text"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="rev-pesan" className={labelCls}>
              {role === 'dept' ? 'Isi pengajuan' : 'Catatan revisi'}
            </label>
            <textarea
              id="rev-pesan"
              rows={3}
              value={pesan}
              onChange={(e) => setPesan(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rev-hp" className={labelCls}>
                {role === 'dept' ? 'No. yang bisa dihubungi' : 'No. yang bisa dihubungi (opsional)'}
              </label>
              <input
                id="rev-hp"
                type="tel"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className={inputCls}
              />
            </div>
            {role === 'dept' && (
              <div>
                <label htmlFor="rev-link" className={labelCls}>
                  Link Google Drive (opsional)
                </label>
                <input
                  id="rev-link"
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://drive.google.com/…"
                  className={inputCls}
                />
              </div>
            )}
          </div>
          <div>
            <label htmlFor="rev-file" className={labelCls}>
              Lampiran PDF atau foto (opsional, maks. 10 MB)
            </label>
            <input
              id="rev-file"
              type="file"
              accept="image/*,.pdf,.mp4,.csv,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-[var(--ink-muted)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--surface-subtle)] file:text-[var(--ink)] file:font-medium"
            />
          </div>
          {msg && <p className="text-xs text-[var(--ink-muted)]">{msg}</p>}
          <button type="submit" disabled={busy} className={btnPrimaryCls}>
            {role === 'dept' ? 'Kirim ke admin' : 'Kirim revisi'}
          </button>
        </form>
      )}

      {visibleRevisi.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          Belum ada pengajuan revisi untuk {activeDept}.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleRevisi.map((r) => {
            const isDone = r.status === 'Selesai' || r.status === 'Disetujui';
            const replies = balasanList
              .filter((b) => b.rev === r.id)
              .sort((a, b) => a.dibuat - b.dibuat);

            return (
              <article
                key={r.id}
                className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--ink)]">
                      {r.target || 'Revisi'}
                    </h3>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isDone
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[var(--crimson)]'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                    {[
                      formatDateId(r.dibuat),
                      r.dari === 'dept' ? 'Diajukan departemen' : 'Dari admin',
                      r.hp ? `Kontak: ${r.hp}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                {r.pesan && (
                  <p className="text-sm text-[var(--ink)] whitespace-pre-wrap leading-relaxed">
                    {r.pesan}
                  </p>
                )}

                {r.catatan && r.status === 'Disetujui' && (
                  <div className="p-3 rounded-lg bg-[var(--surface-subtle)] text-xs text-[var(--ink)]">
                    <span className="font-semibold">Catatan admin:</span> {r.catatan}
                  </div>
                )}

                <FileAttachment item={r} onPreview={onPreview} onToast={onToast} />

                {/* Threaded replies */}
                {replies.length > 0 && (
                  <div className="pt-2 border-t border-[var(--line)] space-y-2.5">
                    {replies.map((rep) => (
                      <div key={rep.id} className="pl-3 space-y-0.5 text-sm">
                        <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                          <span className="font-medium text-[var(--ink)]">{rep.nama}</span>
                          {' · '}
                          {formatDateId(rep.dibuat)}
                        </div>
                        {rep.pesan && (
                          <p className="text-sm text-[var(--ink)] whitespace-pre-wrap">{rep.pesan}</p>
                        )}
                        <FileAttachment item={rep} onPreview={onPreview} onToast={onToast} />
                      </div>
                    ))}
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyOpenId(replyOpenId === r.id ? null : r.id);
                      setApproveOpenId(null);
                      setReplyMsg('');
                    }}
                    className={btnSecondaryCls}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {replyOpenId === r.id ? 'Tutup balasan' : 'Balas / komentar'}
                  </button>

                  {role === 'dept' && r.status === 'Terbuka' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateRevisi(r.id, { status: 'Sudah direvisi' });
                        onToast('Ditandai sudah direvisi');
                      }}
                      className={btnPrimaryCls}
                    >
                      Tandai sudah direvisi
                    </button>
                  )}

                  {role === 'admin' && r.dari === 'dept' && (
                    <>
                      {r.status === 'Diajukan' && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateRevisi(r.id, { status: 'Diproses' });
                            onToast('Status diubah ke Diproses');
                          }}
                          className={btnSecondaryCls}
                        >
                          Proses
                        </button>
                      )}
                      {r.status !== 'Disetujui' && (
                        <button
                          type="button"
                          onClick={() => {
                            setApproveOpenId(approveOpenId === r.id ? null : r.id);
                            setReplyOpenId(null);
                            setApproveNote('Jangan lupa simpan di arsip ya.');
                          }}
                          className={btnPrimaryCls}
                        >
                          Setujui
                        </button>
                      )}
                      <ConfirmDeleteButton
                        onConfirm={async () => {
                          await deleteLocalFile(r.fileUrl);
                          onDeleteRevisi(r.id);
                          onToast('Pengajuan dihapus');
                        }}
                      />
                    </>
                  )}

                  {role === 'admin' && r.dari !== 'dept' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus = r.status === 'Selesai' ? 'Terbuka' : 'Selesai';
                          onUpdateRevisi(r.id, { status: nextStatus });
                          onToast(`Status diubah ke ${nextStatus}`);
                        }}
                        className={btnPrimaryCls}
                      >
                        {r.status === 'Selesai' ? 'Buka lagi' : 'Tandai selesai'}
                      </button>
                      <ConfirmDeleteButton
                        onConfirm={async () => {
                          await deleteLocalFile(r.fileUrl);
                          onDeleteRevisi(r.id);
                          onToast('Revisi dihapus');
                        }}
                      />
                    </>
                  )}
                </div>

                {approveOpenId === r.id && role === 'admin' && (
                  <div className="pt-2 space-y-2">
                    <label className={labelCls}>Catatan persetujuan</label>
                    <textarea
                      rows={2}
                      value={approveNote}
                      onChange={(e) => setApproveNote(e.target.value)}
                      className={inputCls}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateRevisi(r.id, {
                            status: 'Disetujui',
                            catatan: approveNote.trim(),
                          });
                          setApproveOpenId(null);
                          onToast('Pengajuan disetujui');
                        }}
                        className={btnPrimaryCls}
                      >
                        Konfirmasi setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => setApproveOpenId(null)}
                        className={btnSecondaryCls}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}

                {replyOpenId === r.id && (
                  <form onSubmit={(e) => handleSendReply(e, r.id)} className="pt-2 space-y-2.5">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Tulis komentar atau balasan…"
                      className={inputCls}
                    />
                    <input
                      type="file"
                      accept="image/*,.pdf,.mp4,.csv,.txt"
                      onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-[var(--ink-muted)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--surface-subtle)] file:text-[var(--ink)] file:font-medium"
                    />
                    {replyMsg && <p className="text-xs text-[var(--ink-muted)]">{replyMsg}</p>}
                    <button type="submit" disabled={busy} className={btnPrimaryCls}>
                      Kirim balasan
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

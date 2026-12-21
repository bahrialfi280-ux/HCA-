import React, { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  Paperclip,
  Trash2,
  X,
} from 'lucide-react';
import { type FileFields, isValidHttpsUrl } from '../types';
import { getLocalFileBlob, triggerBlobDownload } from '../lib/storage';

export function LogoMark({ className = 'w-10 h-10' }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`${className} rounded-xl bg-[var(--gold)] text-[#5c0509] font-bold flex items-center justify-center shrink-0 text-sm tracking-tight`}
        aria-label="Logo HIMMAPIS"
      >
        HM
      </div>
    );
  }
  return (
    <img
      src="/himmapis-logo.png"
      alt="Logo HIMMAPIS"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed left-1/2 bottom-6 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--canvas)] text-sm font-medium shadow-lg max-w-[90vw] text-center"
    >
      {message}
    </div>
  );
}

export function ConfirmDeleteButton({
  label = 'Hapus',
  confirmLabel = 'Yakin hapus?',
  onConfirm,
  className = '',
}: {
  label?: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const handleClick = async () => {
    if (!armed) {
      setArmed(true);
      return;
    }
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setArmed(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
        armed
          ? 'bg-red-600 text-white hover:bg-red-700'
          : 'text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40'
      } ${className}`}
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{armed ? confirmLabel : label}</span>
    </button>
  );
}

export function SelectOrCustom({
  id,
  options,
  value,
  onChange,
  customPlaceholder = 'Ketik di sini…',
}: {
  id?: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  customPlaceholder?: string;
}) {
  const isCustomInit = value !== '' && !options.includes(value);
  const [modeCustom, setModeCustom] = useState(isCustomInit);

  const selectVal = modeCustom ? '__x' : options.includes(value) ? value : options[0] || '';

  return (
    <div className="space-y-1.5">
      <select
        id={id}
        value={selectVal}
        onChange={(e) => {
          const v = e.target.value;
          if (v === '__x') {
            setModeCustom(true);
            onChange('');
          } else {
            setModeCustom(false);
            onChange(v);
          }
        }}
        className="w-full px-3 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--crimson)]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
        <option value="__x">Lainnya (ketik sendiri)</option>
      </select>
      {modeCustom && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={customPlaceholder}
          className="w-full px-3 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--crimson)]"
        />
      )}
    </div>
  );
}

export function FilePreviewModal({
  file,
  onClose,
  onToast,
}: {
  file: { fileUrl: string; fileName: string } | null;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [mime, setMime] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setErr(null);
    setTextContent(null);
    setObjectUrl(null);

    (async () => {
      try {
        const stored = await getLocalFileBlob(file.fileUrl);
        if (!active) return;
        if (!stored) {
          setErr('Berkas tidak ditemukan di penyimpanan browser ini.');
          setLoading(false);
          return;
        }
        setMime(stored.type || '');
        if (/\.(csv|txt)$/i.test(file.fileName)) {
          const text = await stored.blob.text();
          if (active) setTextContent(text);
        } else {
          createdUrl = URL.createObjectURL(stored.blob);
          if (active) setObjectUrl(createdUrl);
        }
      } catch {
        if (active) setErr('Berkas tidak bisa ditampilkan. Coba tombol Unduh.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [file]);

  if (!file) return null;

  const isImg = /\.(png|jpe?g|gif|webp)$/i.test(file.fileName) || mime.startsWith('image/');
  const isVideo = /\.mp4$/i.test(file.fileName) || mime.startsWith('video/');
  const isPdf = /\.pdf$/i.test(file.fileName) || mime === 'application/pdf';

  const handleDownload = async () => {
    try {
      const stored = await getLocalFileBlob(file.fileUrl);
      if (!stored) throw new Error('missing');
      triggerBlobDownload(file.fileName || 'berkas.pdf', stored.blob);
      onToast('File diunduh');
    } catch {
      onToast('Berkas gagal diambil.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex flex-col p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={file.fileName}
    >
      <div className="max-w-5xl w-full mx-auto bg-[var(--surface)] border border-[var(--line)] rounded-xl flex flex-col max-h-full overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--line)]">
          <h3 className="text-sm font-semibold text-[var(--ink)] truncate">{file.fileName}</h3>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-subtle)] text-[var(--ink)] text-xs font-medium hover:opacity-80 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--crimson)] text-[var(--crimson-ink)] text-xs font-medium hover:bg-[var(--crimson-hover)] whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              Tutup
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 bg-[var(--canvas)] min-h-[300px] flex items-center justify-center">
          {loading && <p className="text-sm text-[var(--ink-muted)]">Membuka berkas…</p>}
          {!loading && err && <p className="text-sm text-[var(--ink-muted)]">{err}</p>}
          {!loading && !err && textContent !== null && (
            <pre className="w-full h-full max-h-[70vh] overflow-auto p-4 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-mono whitespace-pre-wrap text-[var(--ink)]">
              {textContent}
            </pre>
          )}
          {!loading && !err && objectUrl && isImg && (
            <img
              src={objectUrl}
              alt={file.fileName}
              className="max-w-full max-h-[74vh] object-contain rounded-lg"
            />
          )}
          {!loading && !err && objectUrl && isVideo && (
            <video src={objectUrl} controls className="max-w-full max-h-[74vh] rounded-lg" />
          )}
          {!loading && !err && objectUrl && isPdf && (
            <iframe
              src={objectUrl}
              title={file.fileName}
              className="w-full h-[74vh] rounded-lg bg-white border border-[var(--line)]"
            />
          )}
          {!loading && !err && objectUrl && !isImg && !isVideo && !isPdf && (
            <div className="text-center space-y-3">
              <p className="text-sm text-[var(--ink-muted)]">
                Pratinjau langsung tidak tersedia untuk jenis file ini.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--crimson)] text-[var(--crimson-ink)] text-sm font-medium"
              >
                <Download className="w-4 h-4" />
                Unduh berkas
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FileAttachment({
  item,
  onPreview,
  onToast,
}: {
  item: FileFields;
  onPreview: (file: { fileUrl: string; fileName: string }) => void;
  onToast: (m: string) => void;
}) {
  const url = item.fileUrl || '';
  const name = item.fileName || 'Berkas';
  const extLink = item.link && isValidHttpsUrl(item.link) ? item.link : null;

  if (!url && !extLink) return null;

  const isLocal = url.startsWith('idb://');
  const isHttps = isValidHttpsUrl(url);

  const handleDownload = async () => {
    try {
      const stored = await getLocalFileBlob(url);
      if (!stored) throw new Error('missing');
      triggerBlobDownload(name, stored.blob);
      onToast('File diunduh');
    } catch {
      onToast('Berkas gagal diambil dari penyimpanan browser.');
    }
  };

  return (
    <div className="pt-2.5 flex flex-wrap items-center gap-2 text-xs">
      {isLocal && (
        <>
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)] mr-1 max-w-[260px] truncate">
            <Paperclip className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{name}</span>
          </span>
          <button
            type="button"
            onClick={() => onPreview({ fileUrl: url, fileName: name })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] text-[var(--ink)] font-medium hover:border-[var(--line-strong)] whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            Lihat
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] text-[var(--ink)] font-medium hover:border-[var(--line-strong)] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh
          </button>
        </>
      )}
      {isHttps && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[var(--crimson)] font-semibold hover:underline break-all"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <span>{name === 'Buka link' ? 'Buka link berkas' : name}</span>
        </a>
      )}
      {extLink && (
        <a
          href={extLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[var(--crimson)] font-semibold hover:underline"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <span>Buka link Google Drive</span>
        </a>
      )}
    </div>
  );
}

export const inputCls =
  'w-full px-3 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--crimson)]';

export const labelCls = 'block text-xs font-medium text-[var(--ink-muted)] mb-1';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--crimson)] text-[var(--crimson-ink)] text-sm font-semibold hover:bg-[var(--crimson-hover)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] text-[var(--ink)] text-sm font-medium hover:border-[var(--line-strong)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60';

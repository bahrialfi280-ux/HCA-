import {
  ALLOWED_FILE_EXT,
  type AdminAuthConfig,
  type AppData,
  DEFAULT_ADMIN_HASH,
  EMPTY_DATA,
  MAX_FILE_BYTES,
  createId,
} from '../types';

const DB_KEY = 'himmapis_arsip_db_v1';
const ADMIN_AUTH_KEY = 'himmapis_arsip_admin_v1';
const THEME_KEY = 'himmapis_arsip_theme_v1';

const IDB_NAME = 'himmapis_arsip_files_v1';
const IDB_STORE = 'files';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return structuredClone(EMPTY_DATA);
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      surat: Array.isArray(parsed.surat) ? parsed.surat : [],
      arsip: Array.isArray(parsed.arsip) ? parsed.arsip : [],
      dokumen: Array.isArray(parsed.dokumen) ? parsed.dokumen : [],
      depts: Array.isArray(parsed.depts) ? parsed.depts : [],
      akun: Array.isArray(parsed.akun) ? parsed.akun : [],
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      revisi: Array.isArray(parsed.revisi) ? parsed.revisi : [],
      balasan: Array.isArray(parsed.balasan) ? parsed.balasan : [],
    };
  } catch {
    return structuredClone(EMPTY_DATA);
  }
}

export function saveAppData(data: AppData): void {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

export function loadAdminAuth(): AdminAuthConfig {
  try {
    const raw = localStorage.getItem(ADMIN_AUTH_KEY);
    if (!raw) return { hash: DEFAULT_ADMIN_HASH };
    const parsed = JSON.parse(raw) as Partial<AdminAuthConfig>;
    if (typeof parsed.hash === 'string' && parsed.hash.length === 64) {
      return { hash: parsed.hash, updatedAt: parsed.updatedAt };
    }
    return { hash: DEFAULT_ADMIN_HASH };
  } catch {
    return { hash: DEFAULT_ADMIN_HASH };
  }
}

export function saveAdminAuth(config: AdminAuthConfig): void {
  localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(config));
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

function openFileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Penyimpanan file tidak tersedia.'));
  });
}

export interface StoredFileMeta {
  fileUrl: string;
  fileName: string;
}

export async function uploadLocalFile(file: File): Promise<StoredFileMeta> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Ukuran file lebih dari 10 MB.');
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_FILE_EXT.test(ext)) {
    throw new Error(
      `${file.name} belum bisa diunggah. Simpan sebagai PDF dulu, atau tempel link Google Drive.`
    );
  }
  const id = createId('file');
  const db = await openFileDb();
  const mime =
    file.type ||
    (ext === 'pdf'
      ? 'application/pdf'
      : ext === 'csv'
        ? 'text/csv'
        : ext === 'txt'
          ? 'text/plain'
          : ext === 'mp4'
            ? 'video/mp4'
            : 'application/octet-stream');

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put({
      id,
      name: file.name,
      type: mime,
      blob: file,
      createdAt: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan file.'));
  });
  db.close();
  return { fileUrl: `idb://${id}`, fileName: file.name };
}

export async function getLocalFileBlob(fileUrl: string): Promise<{ blob: Blob; type: string; name: string } | null> {
  if (!fileUrl.startsWith('idb://')) return null;
  const id = fileUrl.slice('idb://'.length);
  const db = await openFileDb();
  const result = await new Promise<{ blob: Blob; type: string; name: string } | null>(
    (resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => {
        if (!req.result) resolve(null);
        else resolve({ blob: req.result.blob, type: req.result.type, name: req.result.name });
      };
      req.onerror = () => reject(req.error);
    }
  );
  db.close();
  return result;
}

export async function deleteLocalFile(fileUrl?: string): Promise<void> {
  if (!fileUrl || !fileUrl.startsWith('idb://')) return;
  const id = fileUrl.slice('idb://'.length);
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // ignore cleanup errors
  }
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportBackupJson(data: AppData): void {
  const payload = {
    app: 'HIMMAPIS Arsip',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(`Backup-HIMMAPIS-Arsip-${dateStr}.json`, blob);
}

export async function parseBackupJson(file: File): Promise<AppData> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const d = (parsed?.data ?? parsed) as Partial<AppData>;
  if (!d || typeof d !== 'object' || !Array.isArray(d.depts) || !Array.isArray(d.surat)) {
    throw new Error('Format file backup tidak valid.');
  }
  return {
    surat: Array.isArray(d.surat) ? d.surat : [],
    arsip: Array.isArray(d.arsip) ? d.arsip : [],
    dokumen: Array.isArray(d.dokumen) ? d.dokumen : [],
    depts: Array.isArray(d.depts) ? d.depts : [],
    akun: Array.isArray(d.akun) ? d.akun : [],
    folders: Array.isArray(d.folders) ? d.folders : [],
    revisi: Array.isArray(d.revisi) ? d.revisi : [],
    balasan: Array.isArray(d.balasan) ? d.balasan : [],
  };
}

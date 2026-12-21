export type Role = 'admin' | 'dept' | 'sekum';

export type TabId = 'home' | 'arsip' | 'tpl' | 'rev' | 'surat' | 'depts' | 'akun';

export interface DeptItem {
  id: string;
  nama: string;
  dibuat?: number;
}

export interface AkunItem {
  id: string;
  dept: string;
  user: string;
  nama: string;
  hash: string;
  aktif: boolean;
  dibuat: number;
}

export interface FolderItem {
  id: string;
  dept: string;
  jenis: 'agenda' | 'proker';
  nama: string;
  dibuat: number;
}

export interface FileFields {
  fileUrl?: string;
  fileName?: string;
  link?: string;
}

export interface ArsipItem extends FileFields {
  id: string;
  nama: string;
  cat?: string;
  dept: string;
  jenis: 'agenda' | 'proker';
  folder: string;
  by: string;
  dibuat: number;
}

export interface TemplateItem extends FileFields {
  id: string;
  judul: string;
  kat: string;
  cat?: string;
  dibuat: number;
}

export interface RevisiItem extends FileFields {
  id: string;
  dept: string;
  target?: string;
  pesan?: string;
  hp?: string;
  dari?: 'dept' | 'admin';
  status: 'Diajukan' | 'Diproses' | 'Disetujui' | 'Terbuka' | 'Sudah direvisi' | 'Selesai';
  catatan?: string;
  dibuat: number;
}

export interface BalasanItem extends FileFields {
  id: string;
  rev: string;
  dari: Role;
  nama: string;
  pesan?: string;
  dibuat: number;
}

export interface SuratItem extends FileFields {
  id: string;
  tgl: string;
  nomor?: string;
  asal: string;
  perihal: string;
  lamp?: string;
  ket?: string;
  penerima?: string;
  lokasi?: string;
  dibuat: number;
}

export interface AppData {
  surat: SuratItem[];
  arsip: ArsipItem[];
  dokumen: TemplateItem[];
  depts: DeptItem[];
  akun: AkunItem[];
  folders: FolderItem[];
  revisi: RevisiItem[];
  balasan: BalasanItem[];
}

export interface AdminAuthConfig {
  hash: string;
  updatedAt?: number;
}

export const EMPTY_DATA: AppData = {
  surat: [],
  arsip: [],
  dokumen: [],
  depts: [],
  akun: [],
  folders: [],
  revisi: [],
  balasan: [],
};

// Original SHA-256 hash carried over from the user's attached HIMMAPIS HTML file
export const DEFAULT_ADMIN_HASH =
  '094a4d4ac58222a01db42207eb799f6d2e0cecdbfd13bc450fa6f3113ffd34a0';

export const KAT = [
  'AD/ART',
  'SOP',
  'RPPK',
  'Template surat',
  'Proposal',
  'ToR',
  'LPJ',
  'Berita Acara',
  'Notula',
  'Lainnya',
];

export const ASAL = [
  'HIMABI',
  'HIMBIO',
  'HIMPIAUD',
  'HIMAGUMI',
  'HIMAKIM',
  'HMJ PAI',
  'HMJ PJJ PAI',
  'HIMKA',
  'HIMATIKA',
  'SEMA FITK',
  'DEMA FITK',
  'SEMA U',
  'DEMA U',
  'HIMAFOR',
  'HIMASOS',
  'EDSA',
  "ITLA'",
];

export const LAMP = ['-', '1 Lembar', '2 Lembar', '3 Lembar'];

export const PERIHAL = [
  'Undangan',
  'Pemberitahuan',
  'Peminjaman Sarana Prasarana',
  'Permohonan Delegasi',
];

export const KOP = {
  jabatan: 'SEKRETARIS UMUM',
  periode: 'PERIODE 2027–2028',
  alamat:
    'Sekretariat: Gerha ORMAWA FITK Lt.1 Jalan Perjuangan By Pass Sunyaragi Cirebon 45132',
  kontak: 'Surat Elektronik: hmj.mpisenja@gmail.com Telp. 085362932161',
  judul: 'REKAPITULASI SURAT MASUK HIMMAPIS',
  kode: 'KODE A',
};

export const JENIS_LABEL: Record<'agenda' | 'proker', string> = {
  agenda: '1. Arsip Agenda',
  proker: '2. Arsip Proker',
};

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_FILE_EXT = /^(pdf|png|jpe?g|gif|webp|mp4|csv|txt)$/i;

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function createId(prefix = 'id'): string {
  const rnd = crypto.getRandomValues(new Uint32Array(2));
  return `${prefix}_${Date.now().toString(36)}_${rnd[0].toString(36)}${rnd[1].toString(36).slice(0, 4)}`;
}

export function formatDateId(ts: number): string {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateSlash(tgl: string): string {
  const parts = String(tgl || '').split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : tgl || '';
}

export function getAsal(x: { asal?: string; pengirim?: string }): string {
  return String(x.asal || x.pengirim || '').toUpperCase();
}

export function isValidHttpsUrl(url: string): boolean {
  return /^https:\/\/.+/i.test(url.trim());
}

export function matchesSearch(record: object, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return Object.values(record)
    .filter((v) => typeof v === 'string' || typeof v === 'number')
    .join(' ')
    .toLowerCase()
    .includes(q);
}

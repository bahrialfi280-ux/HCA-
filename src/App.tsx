import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  FileText,
  FolderArchive,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquareWarning,
  Moon,
  Sun,
  Users,
} from 'lucide-react';
import {
  type AdminAuthConfig,
  type AkunItem,
  type AppData,
  type ArsipItem,
  type BalasanItem,
  type DeptItem,
  type FolderItem,
  type RevisiItem,
  type Role,
  type SuratItem,
  type TabId,
  type TemplateItem,
} from './types';
import {
  loadAdminAuth,
  loadAppData,
  loadTheme,
  saveAdminAuth,
  saveAppData,
  saveTheme,
} from './lib/storage';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { ArsipView } from './components/ArsipView';
import { TemplateView } from './components/TemplateView';
import { RevisiView } from './components/RevisiView';
import { SuratView } from './components/SuratView';
import { AkunView, DeptsView } from './components/DeptsAkunView';
import { FilePreviewModal, LogoMark, Toast } from './components/ui';

interface NavEntry {
  id: TabId;
  label: string;
  icon: typeof LayoutDashboard;
}

const ADMIN_TABS: NavEntry[] = [
  { id: 'home', label: 'Beranda', icon: LayoutDashboard },
  { id: 'arsip', label: 'Arsip Dept', icon: FolderArchive },
  { id: 'tpl', label: 'All Template', icon: FileText },
  { id: 'rev', label: 'Pengajuan Revisi', icon: MessageSquareWarning },
  { id: 'surat', label: 'Surat Masuk', icon: Mail },
  { id: 'depts', label: 'Departemen', icon: Building2 },
  { id: 'akun', label: 'Akun', icon: Users },
];

const DEPT_TABS: NavEntry[] = [
  { id: 'arsip', label: 'Arsip Dept', icon: FolderArchive },
  { id: 'tpl', label: 'All Template', icon: FileText },
  { id: 'rev', label: 'Pengajuan Revisi', icon: MessageSquareWarning },
];

const SEKUM_TABS: NavEntry[] = [{ id: 'surat', label: 'Surat Masuk', icon: Mail }];

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [adminAuth, setAdminAuth] = useState<AdminAuthConfig>(() => loadAdminAuth());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  const [role, setRole] = useState<Role | null>(null);
  const [me, setMe] = useState<AkunItem | null>(null);
  const [tab, setTab] = useState<TabId>('home');
  const [revPrefill, setRevPrefill] = useState<{ dept: string; target: string } | null>(null);
  const [previewFile, setPreviewFile] = useState<{ fileUrl: string; fileName: string } | null>(
    null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const showToast = useCallback((m: string) => {
    setToastMsg(m);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const deptNames = useMemo(
    () => data.depts.map((d) => d.nama).sort((a, b) => a.localeCompare(b)),
    [data.depts]
  );

  const tabs = role === 'admin' ? ADMIN_TABS : role === 'dept' ? DEPT_TABS : SEKUM_TABS;
  const currentTabMeta = tabs.find((t) => t.id === tab) || tabs[0];

  const handleLoginSuccess = (nextRole: Role, account: AkunItem | null) => {
    setRole(nextRole);
    setMe(account);
    setTab(nextRole === 'admin' ? 'home' : nextRole === 'dept' ? 'arsip' : 'surat');
    setRevPrefill(null);
  };

  const handleLogout = () => {
    setRole(null);
    setMe(null);
    setRevPrefill(null);
    setPreviewFile(null);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleUpdateAdminAuth = (next: AdminAuthConfig) => {
    setAdminAuth(next);
    saveAdminAuth(next);
  };

  // Mutation helpers
  const addDept = (d: DeptItem) => setData((prev) => ({ ...prev, depts: [...prev.depts, d] }));
  const deleteDept = (id: string) =>
    setData((prev) => ({ ...prev, depts: prev.depts.filter((x) => x.id !== id) }));

  const addAkun = (a: AkunItem) => setData((prev) => ({ ...prev, akun: [...prev.akun, a] }));
  const updateAkun = (id: string, patch: Partial<AkunItem>) =>
    setData((prev) => ({
      ...prev,
      akun: prev.akun.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
  const deleteAkun = (id: string) =>
    setData((prev) => ({ ...prev, akun: prev.akun.filter((x) => x.id !== id) }));

  const addFolder = (f: FolderItem) =>
    setData((prev) => ({ ...prev, folders: [...prev.folders, f] }));
  const deleteFolder = (id: string) =>
    setData((prev) => ({ ...prev, folders: prev.folders.filter((x) => x.id !== id) }));

  const addArsip = (a: ArsipItem) => setData((prev) => ({ ...prev, arsip: [...prev.arsip, a] }));
  const deleteArsip = (id: string) =>
    setData((prev) => ({ ...prev, arsip: prev.arsip.filter((x) => x.id !== id) }));

  const addTemplate = (t: TemplateItem) =>
    setData((prev) => ({ ...prev, dokumen: [...prev.dokumen, t] }));
  const deleteTemplate = (id: string) =>
    setData((prev) => ({ ...prev, dokumen: prev.dokumen.filter((x) => x.id !== id) }));

  const addRevisi = (r: RevisiItem) =>
    setData((prev) => ({ ...prev, revisi: [...prev.revisi, r] }));
  const updateRevisi = (id: string, patch: Partial<RevisiItem>) =>
    setData((prev) => ({
      ...prev,
      revisi: prev.revisi.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
  const deleteRevisi = (id: string) =>
    setData((prev) => ({
      ...prev,
      revisi: prev.revisi.filter((x) => x.id !== id),
      balasan: prev.balasan.filter((b) => b.rev !== id),
    }));

  const addBalasan = (b: BalasanItem) =>
    setData((prev) => ({ ...prev, balasan: [...prev.balasan, b] }));

  const addSurat = (s: SuratItem) => setData((prev) => ({ ...prev, surat: [...prev.surat, s] }));
  const deleteSurat = (id: string) =>
    setData((prev) => ({ ...prev, surat: prev.surat.filter((x) => x.id !== id) }));

  if (!role) {
    return (
      <>
        <LoginView
          akunList={data.akun}
          adminAuth={adminAuth}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSuccess={handleLoginSuccess}
        />
        <Toast message={toastMsg} />
      </>
    );
  }

  const roleSubtitle =
    role === 'admin'
      ? 'Admin · Sekretaris Umum'
      : role === 'dept'
        ? `Departemen ${me?.dept || ''}`
        : 'Arsip Surat Masuk';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--canvas)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col bg-gradient-to-b from-[#9c0d15] to-[#68060b] text-white border-r border-[#ffc93c]/25 sticky top-0 h-screen">
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <LogoMark className="w-10 h-10" />
          <div className="min-w-0">
            <div className="text-base font-bold text-[#ffc93c] tracking-tight truncate">
              HIMMAPIS Arsip
            </div>
            <div className="text-xs text-[#ffe6c4]/85 truncate">{roleSubtitle}</div>
          </div>
        </div>

        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto p-3 space-y-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setRevPrefill(null);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#ffc93c] text-[#4a0609] font-semibold'
                    : 'text-[#fff3dc]/90 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-[#fff3dc]/90 hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 shrink-0" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" />
            )}
            <span>{theme === 'dark' ? 'Mode terang' : 'Mode gelap'}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-[#ffd6a5] hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden bg-gradient-to-r from-[#b5121b] to-[#81080f] text-white border-b-2 border-[#ffc93c] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <LogoMark className="w-8 h-8" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#ffc93c] truncate">HIMMAPIS Arsip</div>
              <div className="text-xs text-[#ffe6c4]/90 truncate">{roleSubtitle}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ffc93c] text-[#4a0609] text-xs font-bold whitespace-nowrap shrink-0"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Mobile Nav Tabs */}
        {tabs.length > 1 && (
          <nav
            aria-label="Navigasi seluler"
            className="lg:hidden flex gap-1.5 overflow-x-auto px-4 py-2.5 border-b border-[var(--line)] bg-[var(--surface)]"
          >
            {tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setRevPrefill(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[var(--crimson)] text-[var(--crimson-ink)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Desktop Top Header */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-8 h-16 border-b border-[var(--line)] bg-[var(--surface)]">
          <h1 className="text-lg font-semibold text-[var(--ink)] tracking-tight whitespace-nowrap shrink-0">
            {currentTabMeta.label}
          </h1>
          <div className="text-xs text-[var(--ink-muted)] whitespace-nowrap shrink-0">
            Himmapis Cinta Administrasi
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-7 max-w-6xl w-full mx-auto">
          <h1 className="lg:hidden text-lg font-bold text-[var(--ink)] mb-4">
            {currentTabMeta.label}
          </h1>

          {tab === 'home' && role === 'admin' && (
            <HomeView
              data={data}
              onNavigate={(nextTab) => {
                setTab(nextTab);
                setRevPrefill(null);
              }}
              onReplaceData={(next) => setData(next)}
              onUpdateAdminAuth={handleUpdateAdminAuth}
              onToast={showToast}
            />
          )}

          {tab === 'arsip' && (role === 'admin' || role === 'dept') && (
            <ArsipView
              role={role}
              me={me}
              data={data}
              deptNames={deptNames}
              onAddFolder={addFolder}
              onDeleteFolder={deleteFolder}
              onAddArsip={addArsip}
              onDeleteArsip={deleteArsip}
              onStartRevisiFromFile={(dept, target) => {
                setRevPrefill({ dept, target });
                setTab('rev');
              }}
              onPreview={setPreviewFile}
              onToast={showToast}
            />
          )}

          {tab === 'tpl' && (role === 'admin' || role === 'dept') && (
            <TemplateView
              role={role}
              items={data.dokumen}
              onAdd={addTemplate}
              onDelete={deleteTemplate}
              onPreview={setPreviewFile}
              onToast={showToast}
            />
          )}

          {tab === 'rev' && (role === 'admin' || role === 'dept') && (
            <RevisiView
              role={role}
              me={me}
              deptNames={deptNames}
              revisiList={data.revisi}
              balasanList={data.balasan}
              prefill={revPrefill}
              onClearPrefill={() => setRevPrefill(null)}
              onAddRevisi={addRevisi}
              onUpdateRevisi={updateRevisi}
              onDeleteRevisi={deleteRevisi}
              onAddBalasan={addBalasan}
              onPreview={setPreviewFile}
              onToast={showToast}
            />
          )}

          {tab === 'surat' && (role === 'admin' || role === 'sekum') && (
            <SuratView
              role={role}
              items={data.surat}
              onAdd={addSurat}
              onDelete={deleteSurat}
              onPreview={setPreviewFile}
              onToast={showToast}
            />
          )}

          {tab === 'depts' && role === 'admin' && (
            <DeptsView
              data={data}
              onAddDept={addDept}
              onDeleteDept={deleteDept}
              onToast={showToast}
            />
          )}

          {tab === 'akun' && role === 'admin' && (
            <AkunView
              data={data}
              onAddDept={addDept}
              onAddAkun={addAkun}
              onUpdateAkun={updateAkun}
              onDeleteAkun={deleteAkun}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onToast={showToast}
      />
      <Toast message={toastMsg} />
    </div>
  );
}

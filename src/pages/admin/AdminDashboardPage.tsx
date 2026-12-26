import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  LogOut,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { invalidatePortfolioCache } from '@/lib/cache';
import {
  ADMIN_NAV_GROUPS,
  ADMIN_NAV_ITEMS,
  type AdminModuleId,
} from '@/components/admin/types';
import { ToastProvider, useToast } from '@/components/admin/ui';
import OverviewModule from '@/components/admin/OverviewModule';
import ProfileModule from '@/components/admin/ProfileModule';
import HeroModule from '@/components/admin/HeroModule';
import AboutModule from '@/components/admin/AboutModule';
import ProjectsModule from '@/components/admin/ProjectsModule';
import SkillsModule from '@/components/admin/SkillsModule';
import ExperienceModule from '@/components/admin/ExperienceModule';
import EducationModule from '@/components/admin/EducationModule';
import CertificationsModule from '@/components/admin/CertificationsModule';
import GalleryModule from '@/components/admin/GalleryModule';
import ResumeModule from '@/components/admin/ResumeModule';
import CharacterModule from '@/components/admin/CharacterModule';
import MessagesModule from '@/components/admin/MessagesModule';
import SettingsModule from '@/components/admin/SettingsModule';

function resolveActiveModule(pathname: string): AdminModuleId {
  const cleaned = pathname.replace(/^\/admin\/dashboard\/?/, '').split('/')[0]?.toLowerCase();
  if (!cleaned) return 'overview';
  const match = ADMIN_NAV_ITEMS.find((item) => item.id === cleaned);
  return match ? match.id : 'overview';
}

function DashboardShell() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);

  const activeModule = useMemo(
    () => resolveActiveModule(location.pathname),
    [location.pathname],
  );
  const activeItem =
    ADMIN_NAV_ITEMS.find((item) => item.id === activeModule) || ADMIN_NAV_ITEMS[0];

  const handleNavigate = (moduleId: AdminModuleId) => {
    setMobileOpen(false);
    navigate(moduleId === 'overview' ? '/admin/dashboard' : `/admin/dashboard/${moduleId}`);
  };

  const handleRefreshCache = () => {
    invalidatePortfolioCache();
    toast.success('Live cache refreshed', 'Public portfolio will fetch fresh API data.');
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewModule onNavigate={handleNavigate} />;
      case 'profile':
        return <ProfileModule />;
      case 'hero':
        return <HeroModule />;
      case 'about':
        return <AboutModule />;
      case 'projects':
        return <ProjectsModule />;
      case 'skills':
        return <SkillsModule />;
      case 'experience':
        return <ExperienceModule />;
      case 'education':
        return <EducationModule />;
      case 'certifications':
        return <CertificationsModule />;
      case 'gallery':
        return <GalleryModule />;
      case 'resume':
        return <ResumeModule />;
      case 'character':
        return <CharacterModule />;
      case 'messages':
        return <MessagesModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <OverviewModule onNavigate={handleNavigate} />;
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111111] text-white">
      {/* Brand mark */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="flex items-center gap-3 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A1F] font-display text-lg font-black tracking-tight text-white shadow-sm">
            GK
          </span>
          <div>
            <p className="text-sm font-bold leading-none text-white">Portfolio CMS</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-white/45">
              Admin Console
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {ADMIN_NAV_GROUPS.map((group) => {
          const items = ADMIN_NAV_ITEMS.filter((i) => i.group === group.id);
          return (
            <div key={group.id}>
              <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                          active
                            ? 'bg-white/10 text-white'
                            : 'text-white/65 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#FF5A1F]"
                          />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#FF5A1F]' : 'text-white/50 group-hover:text-white/80'
                          }`}
                        />
                        <span className="truncate">{item.shortLabel}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* 15th Sidebar Action: Logout */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/75 transition hover:bg-red-500/15 hover:text-red-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F5F5] text-[#171717]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-100 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight text-[#171717] sm:text-xl">
                  {activeItem.label}
                </h1>
                <p className="hidden truncate text-xs text-neutral-500 sm:block">
                  {activeItem.description}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleRefreshCache}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
                title="Clear cached portfolio data"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Refresh Cache</span>
              </button>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#FF5A1F]"
              >
                <span className="hidden sm:inline">View Live Site</span>
                <span className="sm:hidden">Live</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>

              <div className="hidden items-center gap-2.5 border-l border-neutral-200 pl-3 md:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FF5A1F]/15 text-xs font-bold text-[#E94B0B]">
                  {(admin?.name || admin?.email || 'A').slice(0, 1).toUpperCase()}
                </div>
                <div className="text-right leading-tight">
                  <p className="text-xs font-bold text-[#171717]">{admin?.name || 'Admin'}</p>
                  <p className="max-w-[140px] truncate font-mono text-[10px] text-neutral-500">
                    {admin?.email || 'administrator'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ToastProvider>
      <DashboardShell />
    </ToastProvider>
  );
}

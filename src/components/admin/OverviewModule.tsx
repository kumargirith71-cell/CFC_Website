import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Box,
  Briefcase,
  FileText,
  FolderKanban,
  Layers,
  Mail,
  MailOpen,
  Plus,
  RefreshCw,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { AdminOverview, ContactMessage } from '@/types/portfolio';
import type { AdminModuleId } from './types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  extractErrorMessage,
  formatRelativeTime,
} from './ui';

interface OverviewModuleProps {
  onNavigate: (moduleId: AdminModuleId) => void;
}

const STATUS_BADGE: Record<string, 'orange' | 'blue' | 'green' | 'neutral'> = {
  NEW: 'orange',
  READ: 'blue',
  REPLIED: 'green',
  ARCHIVED: 'neutral',
};

export default function OverviewModule({ onNavigate }: OverviewModuleProps) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [recentMessages, setRecentMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
      if (data.recentMessages && data.recentMessages.length > 0) {
        setRecentMessages(data.recentMessages.slice(0, 6));
      } else {
        // Fallback fetch if backend overview omits recentMessages array
        const msgs = await adminApi.getMessages({ page: 0, size: 5 }).catch(() => []);
        const list = Array.isArray(msgs) ? msgs : msgs?.content || [];
        setRecentMessages(list.slice(0, 5));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState label="Loading overview metrics..." />;
  if (error || !overview) {
    return <ErrorState message={error || 'No overview data available.'} onRetry={loadData} />;
  }

  const kpis: {
    label: string;
    value: number;
    sub?: string;
    icon: React.ComponentType<{ className?: string }>;
    accent?: boolean;
    target: AdminModuleId;
  }[] = [
    {
      label: 'Total Projects',
      value: overview.totalProjects ?? 0,
      sub:
        overview.publishedProjects !== undefined
          ? `${overview.publishedProjects} published`
          : undefined,
      icon: FolderKanban,
      accent: true,
      target: 'projects',
    },
    {
      label: 'Technical Skills',
      value: overview.totalSkills ?? 0,
      sub: 'Across 5 categories',
      icon: Layers,
      target: 'skills',
    },
    {
      label: 'Experience Entries',
      value: overview.totalExperience ?? 0,
      sub:
        overview.totalEducation !== undefined
          ? `${overview.totalEducation} education`
          : 'Career timeline',
      icon: Briefcase,
      target: 'experience',
    },
    {
      label: 'Certifications',
      value: overview.totalCertifications ?? 0,
      sub:
        overview.totalGalleryImages !== undefined
          ? `${overview.totalGalleryImages} gallery photos`
          : 'Verified credentials',
      icon: Award,
      target: 'certifications',
    },
    {
      label: 'Unread Messages',
      value: overview.unreadMessages ?? 0,
      sub: 'Awaiting review',
      icon: Mail,
      accent: (overview.unreadMessages ?? 0) > 0,
      target: 'messages',
    },
    {
      label: 'Total Messages',
      value: overview.totalMessages ?? 0,
      sub: 'All contact enquiries',
      icon: MailOpen,
      target: 'messages',
    },
  ];

  const quickActions: {
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    target: AdminModuleId;
  }[] = [
    {
      label: 'Manage Projects',
      description: 'Add, reorder or publish portfolio work',
      icon: Plus,
      target: 'projects',
    },
    {
      label: 'Edit Hero Section',
      description: 'Update headline, CTAs & availability',
      icon: Sparkles,
      target: 'hero',
    },
    {
      label: 'Upload Resume PDF',
      description: 'Publish the latest CV version',
      icon: FileText,
      target: 'resume',
    },
    {
      label: '3D Character Studio',
      description: 'Preview GLB & adjust camera rig',
      icon: Box,
      target: 'character',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.target)}
              className="group flex items-start justify-between rounded-2xl border border-neutral-200/80 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#FF5A1F]/40 hover:shadow-card"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  {kpi.label}
                </p>
                <p className="mt-2 font-display text-4xl font-extrabold tracking-tight text-[#171717]">
                  {kpi.value}
                </p>
                {kpi.sub && <p className="mt-1 text-xs text-neutral-500">{kpi.sub}</p>}
              </div>
              <div
                className={
                  kpi.accent
                    ? 'flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF5A1F] text-white shadow-sm transition group-hover:bg-[#E94B0B]'
                    : 'flex h-11 w-11 items-center justify-center rounded-xl bg-[#111111]/5 text-[#171717] transition group-hover:bg-[#FF5A1F]/10 group-hover:text-[#FF5A1F]'
                }
              >
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader
          title="Quick Actions"
          description="Jump directly into high-frequency portfolio updates."
          actions={
            <Button variant="secondary" size="sm" onClick={loadData}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Stats
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => onNavigate(action.target)}
                className="group flex flex-col justify-between rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-left transition hover:border-[#FF5A1F]/40 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#111111] text-[#FF5A1F]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-[#FF5A1F]" />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-bold text-[#171717]">{action.label}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">{action.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Published Assets Status Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-neutral-200/80 bg-[#111111] p-5 text-white">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-white/50">
              Active Published Resume
            </p>
            <p className="mt-1 truncate text-base font-bold">
              {overview.publishedResumeTitle || 'No resume published yet'}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('resume')}
            className="shrink-0"
          >
            Manage
          </Button>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-neutral-200/80 bg-[#111111] p-5 text-white">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-white/50">
              Active 3D Hero Stage
            </p>
            <p className="mt-1 truncate text-base font-bold">
              {overview.publishedCharacterName || 'Default Interactive Hero Stage'}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('character')}
            className="shrink-0"
          >
            Open Studio
          </Button>
        </div>
      </div>

      {/* Bottom Two Columns: Recent Enquiries + Recent Updates */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Recent Enquiries"
            description="Latest contact form submissions from your live portfolio."
            actions={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('messages')}>
                Open Inbox <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          {recentMessages.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="No messages yet"
              description="New enquiries submitted through your portfolio contact form will appear here."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {recentMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => onNavigate('messages')}
                  className="flex w-full items-start justify-between gap-4 py-3.5 text-left transition hover:bg-neutral-50/80"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#171717]">{msg.name}</span>
                      <Badge variant={STATUS_BADGE[msg.status] || 'neutral'}>{msg.status}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-neutral-600">
                      {msg.subject || 'General Enquiry'} · {msg.email}
                    </p>
                    <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{msg.message}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-neutral-400">
                    {formatRelativeTime(msg.createdAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Recent Content Updates"
            description="Latest persisted updates across portfolio modules."
          />
          {!overview.recentUpdates || overview.recentUpdates.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No recent activity logged"
              description="Updates you save across profile, projects, skills, resume, or 3D models will surface here."
            />
          ) : (
            <ul className="space-y-3">
              {overview.recentUpdates.slice(0, 8).map((item, idx) => (
                <li
                  key={`${item.type}-${item.id ?? idx}-${item.timestamp ?? idx}`}
                  className="flex items-start gap-3 rounded-xl border border-neutral-100 bg-neutral-50/60 px-3.5 py-2.5"
                >
                  <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/10 text-[#FF5A1F]">
                    <Clock className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#171717]">{item.title}</p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-neutral-500">
                      <span className="font-mono uppercase tracking-wider text-[10px]">
                        {item.type}
                      </span>
                      {item.timestamp && <span>· {formatRelativeTime(item.timestamp)}</span>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

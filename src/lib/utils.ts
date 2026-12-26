import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { NavItemConfig } from '@/types/portfolio';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/api/')) {
    return `${API_BASE_URL}${trimmed}`;
  }
  return trimmed;
}

export function parseStringList(value?: string | string[] | null): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fall through to delimiter split.
    }
  }
  return trimmed
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseLineList(value?: string | string[] | null): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fall through to line split.
    }
  }
  return trimmed
    .split(/\r?\n+/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function parseJsonRecord<T extends Record<string, unknown>>(
  value?: string | T | null,
  fallback: T = {} as T,
): T {
  if (!value) return fallback;
  if (typeof value === 'object' && !Array.isArray(value)) {
    return value as T;
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as T;
      }
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export const DEFAULT_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Work', href: '#work', enabled: true },
  { label: 'About', href: '#about', enabled: true },
  { label: 'Skills', href: '#skills', enabled: true },
  { label: 'Experience', href: '#experience', enabled: true },
  { label: 'Contact', href: '#contact', enabled: true },
];

export function parseNavItems(value?: string | NavItemConfig[] | null): NavItemConfig[] {
  if (!value) return DEFAULT_NAV_ITEMS;
  if (Array.isArray(value)) {
    return value.filter((item) => item && item.label && item.href && item.enabled !== false);
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is NavItemConfig =>
            Boolean(item && item.label && item.href && item.enabled !== false),
        );
      }
    } catch {
      return DEFAULT_NAV_ITEMS;
    }
  }
  return DEFAULT_NAV_ITEMS;
}

export const DEFAULT_SECTION_ORDER = [
  'about',
  'skills',
  'projects',
  'experience',
  'education',
  'gallery',
  'contact',
];

export function parseSectionOrder(value?: string | string[] | null): string[] {
  const list = parseStringList(value);
  if (list.length === 0) return DEFAULT_SECTION_ORDER;
  const normalized = list.map((s) => s.toLowerCase());
  const missing = DEFAULT_SECTION_ORDER.filter((s) => !normalized.includes(s));
  return [...normalized, ...missing];
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateRange(
  startDate?: string | null,
  endDate?: string | null,
  isCurrent?: boolean,
): string | null {
  const start = startDate?.trim() || '';
  const end = endDate?.trim() || '';
  if (!start && !end && !isCurrent) return null;
  const formatPart = (val: string) => {
    if (!val) return '';
    // Keep YYYY or plain text intact; nicely format ISO dates.
    if (/^\d{4}-\d{2}(-\d{2})?$/.test(val)) {
      const date = new Date(val.length === 7 ? `${val}-01` : val);
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      }
    }
    return val;
  };
  const startLabel = formatPart(start);
  const endLabel = isCurrent ? 'Present' : formatPart(end);
  if (startLabel && endLabel) return `${startLabel} — ${endLabel}`;
  return startLabel || endLabel || null;
}

export function applyThemeColors(primary?: string | null, secondary?: string | null): void {
  const root = document.documentElement;
  if (primary && /^#[0-9a-fA-F]{3,8}$/.test(primary.trim())) {
    root.style.setProperty('--color-primary', primary.trim());
  }
  if (secondary && /^#[0-9a-fA-F]{3,8}$/.test(secondary.trim())) {
    root.style.setProperty('--color-secondary', secondary.trim());
  }
}

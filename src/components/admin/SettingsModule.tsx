import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import {
  DEFAULT_NAV_ITEMS,
  DEFAULT_SECTION_ORDER,
  applyThemeColors,
  parseJsonRecord,
  parseSectionOrder,
} from '@/lib/utils';
import type { NavItemConfig, WebsiteSettings } from '@/types/portfolio';
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  Field,
  LoadingState,
  TextArea,
  TextInput,
  ToggleSwitch,
  extractErrorMessage,
  useToast,
} from './ui';

const SECTION_LABELS: Record<string, string> = {
  about: 'About Me',
  skills: 'Skills & Stack',
  projects: 'Projects / Work',
  experience: 'Experience Timeline',
  education: 'Education & Certifications',
  gallery: 'Photo Gallery',
  contact: 'Contact Form',
};

function parseAllNavItems(value?: string | NavItemConfig[] | null): NavItemConfig[] {
  if (!value) return DEFAULT_NAV_ITEMS.map((i) => ({ ...i, enabled: true }));
  if (Array.isArray(value)) {
    return value.map((i) => ({
      label: i.label || '',
      href: i.href || '#',
      enabled: i.enabled !== false,
    }));
  }
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map((i: NavItemConfig) => ({
        label: i.label || '',
        href: i.href || '#',
        enabled: i.enabled !== false,
      }));
    }
  } catch {
    // Fall back to defaults
  }
  return DEFAULT_NAV_ITEMS.map((i) => ({ ...i, enabled: true }));
}

export default function SettingsModule() {
  const toast = useToast();
  const [siteTitle, setSiteTitle] = useState('');
  const [siteDescription, setSiteDescription] = useState('');
  const [footerText, setFooterText] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactLocation, setContactLocation] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#FF5A1F');
  const [secondaryColor, setSecondaryColor] = useState('#E94B0B');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [twitterUrl, setTwitterUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [availabilityEnabled, setAvailabilityEnabled] = useState(true);
  const [navItems, setNavItems] = useState<NavItemConfig[]>(DEFAULT_NAV_ITEMS);
  const [sectionOrder, setSectionOrder] = useState<string[]>(DEFAULT_SECTION_ORDER);
  const [sectionVisibility, setSectionVisibility] = useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getSettings();
      setSiteTitle(data.siteTitle ?? '');
      setSiteDescription(data.siteDescription ?? '');
      setFooterText(data.footerText ?? '');
      setContactEmail(data.contactEmail ?? '');
      setContactLocation(data.contactLocation ?? '');
      setPrimaryColor(data.primaryColor || '#FF5A1F');
      setSecondaryColor(data.secondaryColor || '#E94B0B');
      setGithubUrl(data.githubUrl ?? '');
      setLinkedinUrl(data.linkedinUrl ?? '');
      setTwitterUrl(data.twitterUrl ?? '');
      setInstagramUrl(data.instagramUrl ?? '');
      setWebsiteUrl(data.websiteUrl ?? '');
      setAvailabilityEnabled(data.availabilityEnabled !== false);
      setNavItems(parseAllNavItems(data.navItems));
      setSectionOrder(parseSectionOrder(data.sectionOrder));
      const vis = parseJsonRecord<Record<string, boolean>>(data.sectionVisibility, {});
      const normalizedVis: Record<string, boolean> = {};
      DEFAULT_SECTION_ORDER.forEach((sec) => {
        normalizedVis[sec] = vis[sec] !== false;
      });
      setSectionVisibility(normalizedVis);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load website settings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sectionOrder.length) return;
    setSectionOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const moveNav = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= navItems.length) return;
    setNavItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: Partial<WebsiteSettings> = {
      siteTitle: siteTitle.trim() || null,
      siteDescription: siteDescription.trim() || null,
      footerText: footerText.trim() || null,
      contactEmail: contactEmail.trim() || null,
      contactLocation: contactLocation.trim() || null,
      primaryColor: primaryColor.trim() || '#FF5A1F',
      secondaryColor: secondaryColor.trim() || '#E94B0B',
      githubUrl: githubUrl.trim() || null,
      linkedinUrl: linkedinUrl.trim() || null,
      twitterUrl: twitterUrl.trim() || null,
      instagramUrl: instagramUrl.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      availabilityEnabled,
      navItems: JSON.stringify(navItems.filter((n) => n.label.trim() && n.href.trim())),
      sectionOrder: JSON.stringify(sectionOrder),
      sectionVisibility: JSON.stringify(sectionVisibility),
    };
    try {
      await adminApi.updateSettings(payload);
      applyThemeColors(primaryColor, secondaryColor);
      toast.success('Website settings saved', 'Theme, navigation, and section layout updated.');
    } catch (err) {
      toast.error('Failed to save settings', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading website settings..." />;
  if (error) return <ErrorState message={error} onRetry={loadSettings} />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* General Site Info */}
      <Card>
        <CardHeader
          title="General & SEO Metadata"
          description="Global title, description, footer copy, and availability toggle."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Site Title">
            <TextInput
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              placeholder="Girith Kumar — Java Backend Developer"
            />
          </Field>
          <Field label="Contact Email">
            <TextInput
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@domain.com"
            />
          </Field>
          <Field label="Site Description" className="md:col-span-2">
            <TextArea
              rows={2}
              value={siteDescription}
              onChange={(e) => setSiteDescription(e.target.value)}
              placeholder="Portfolio metadata description for search engines and link previews."
            />
          </Field>
          <Field label="Contact Location">
            <TextInput
              value={contactLocation}
              onChange={(e) => setContactLocation(e.target.value)}
              placeholder="City, Country"
            />
          </Field>
          <Field label="Footer Text">
            <TextInput
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              placeholder="© Girith Kumar. Built with Spring Boot & React."
            />
          </Field>
          <div className="md:col-span-2">
            <ToggleSwitch
              checked={availabilityEnabled}
              onChange={setAvailabilityEnabled}
              label="Show Availability Indicator"
              description="Displays the pulsing orange availability status pill in the Hero & Contact sections."
            />
          </div>
        </div>
      </Card>

      {/* Theme Colors */}
      <Card>
        <CardHeader
          title="Brand Theme Colors"
          description="Dynamically drives CSS variables across the live portfolio."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setPrimaryColor('#FF5A1F');
                setSecondaryColor('#E94B0B');
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Brand Defaults
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Primary Accent">
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-xl border border-neutral-200 bg-white p-1"
              />
              <TextInput
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="font-mono uppercase"
              />
            </div>
          </Field>
          <Field label="Secondary / Hover Accent">
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-xl border border-neutral-200 bg-white p-1"
              />
              <TextInput
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="font-mono uppercase"
              />
            </div>
          </Field>
          <div className="flex items-end">
            <div
              className="flex h-11 w-full items-center justify-center rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
              }}
            >
              Gradient Preview
            </div>
          </div>
        </div>
      </Card>

      {/* Navigation Editor & Section Order */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Navigation Items"
            description="Customize links shown inside the public header navigation."
            actions={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setNavItems((prev) => [...prev, { label: 'New Link', href: '#', enabled: true }])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Link
              </Button>
            }
          />
          <div className="space-y-2.5">
            {navItems.map((item, idx) => (
              <div
                key={`nav-${idx}`}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-2.5"
              >
                <TextInput
                  value={item.label}
                  onChange={(e) =>
                    setNavItems((prev) =>
                      prev.map((n, i) => (i === idx ? { ...n, label: e.target.value } : n)),
                    )
                  }
                  placeholder="Label"
                  className="w-28 flex-1 py-1.5 text-xs"
                />
                <TextInput
                  value={item.href}
                  onChange={(e) =>
                    setNavItems((prev) =>
                      prev.map((n, i) => (i === idx ? { ...n, href: e.target.value } : n)),
                    )
                  }
                  placeholder="#section"
                  className="w-28 flex-1 py-1.5 font-mono text-xs"
                />
                <ToggleSwitch
                  checked={item.enabled !== false}
                  onChange={(enabled) =>
                    setNavItems((prev) =>
                      prev.map((n, i) => (i === idx ? { ...n, enabled } : n)),
                    )
                  }
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveNav(idx, -1)}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-200 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === navItems.length - 1}
                  onClick={() => moveNav(idx, 1)}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-200 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setNavItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Section Order & Visibility"
            description="Reorder or toggle public portfolio sections dynamically."
          />
          <div className="space-y-2.5">
            {sectionOrder.map((sec, idx) => (
              <div
                key={sec}
                className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#111111] font-mono text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      {SECTION_LABELS[sec] || sec}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      #{sec}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ToggleSwitch
                    checked={sectionVisibility[sec] !== false}
                    onChange={(checked) =>
                      setSectionVisibility((prev) => ({ ...prev, [sec]: checked }))
                    }
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30"
                    title="Move section up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sectionOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30"
                    title="Move section down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Social Links Override */}
      <Card>
        <CardHeader
          title="Global Social URLs"
          description="Optional site-level overrides used in footer & metadata."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Field label="GitHub">
            <TextInput value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} />
          </Field>
          <Field label="LinkedIn">
            <TextInput value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
          </Field>
          <Field label="Twitter / X">
            <TextInput value={twitterUrl} onChange={(e) => setTwitterUrl(e.target.value)} />
          </Field>
          <Field label="Instagram">
            <TextInput value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} />
          </Field>
          <Field label="Website" className="md:col-span-2 lg:col-span-2">
            <TextInput value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} />
          </Field>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" loading={saving}>
          <Save className="h-4 w-4" /> Save Website Settings
        </Button>
      </div>
    </form>
  );
}

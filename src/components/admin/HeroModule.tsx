import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Save } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/utils';
import type { HeroContent } from '@/types/portfolio';
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  Field,
  FileDropzone,
  LoadingState,
  SelectInput,
  TextArea,
  TextInput,
  extractErrorMessage,
  useToast,
} from './ui';

const EMPTY_HERO: HeroContent = {
  heading: '',
  subtitle: '',
  description: '',
  primaryCtaText: '',
  primaryCtaLink: '#work',
  secondaryCtaText: '',
  secondaryCtaLink: '',
  availabilityLabel: 'AVAILABLE FOR',
  availabilityText: '',
  displayedDesignation: '',
  backgroundMode: 'split-orange',
  heroImageUrl: '',
};

export default function HeroModule() {
  const toast = useToast();
  const [form, setForm] = useState<HeroContent>(EMPTY_HERO);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [headingError, setHeadingError] = useState<string | undefined>();

  const loadHero = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getHero();
      setForm({
        ...EMPTY_HERO,
        ...data,
        subtitle: data.subtitle ?? '',
        description: data.description ?? '',
        primaryCtaText: data.primaryCtaText ?? '',
        primaryCtaLink: data.primaryCtaLink ?? '#work',
        secondaryCtaText: data.secondaryCtaText ?? '',
        secondaryCtaLink: data.secondaryCtaLink ?? '',
        availabilityLabel: data.availabilityLabel ?? 'AVAILABLE FOR',
        availabilityText: data.availabilityText ?? '',
        displayedDesignation: data.displayedDesignation ?? '',
        backgroundMode: data.backgroundMode ?? 'split-orange',
        heroImageUrl: data.heroImageUrl ?? '',
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load hero content.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHero();
  }, [loadHero]);

  const setField = <K extends keyof HeroContent>(key: K, value: HeroContent[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'heading') setHeadingError(undefined);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.heading.trim()) {
      setHeadingError('Main hero heading is required.');
      return;
    }
    setSaving(true);
    try {
      const updated = await adminApi.updateHero({
        ...form,
        heading: form.heading,
      });
      setForm((prev) => ({ ...prev, ...updated }));
      toast.success('Hero section updated', 'Public hero now reflects your latest copy.');
    } catch (err) {
      toast.error('Failed to save hero', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Invalid file', 'Please upload an image file.');
      return;
    }
    setUploading(true);
    try {
      const updated = await adminApi.uploadHeroImage(file);
      setForm((prev) => ({ ...prev, ...updated }));
      toast.success('Hero image uploaded');
    } catch (err) {
      toast.error('Upload failed', extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <LoadingState label="Loading hero configuration..." />;
  if (error) return <ErrorState message={error} onRetry={loadHero} />;

  const headingLines = (form.heading || 'CREATE\nBUILD\nINNOVATE')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  const heroImg = resolveMediaUrl(form.heroImageUrl);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Live Compact Mini Preview */}
      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">
              Live Split Hero Preview
            </p>
            <p className="text-[11px] text-neutral-400">
              Compact preview of your Reference-styled orange + white composition
            </p>
          </div>
          <span className="rounded-full bg-[#FF5A1F]/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E94B0B]">
            {form.backgroundMode || 'split-orange'}
          </span>
        </div>

        <div
          className="relative grid min-h-[260px] grid-cols-1 gap-4 p-5 sm:grid-cols-12 sm:p-6"
          style={{
            background:
              form.backgroundMode === 'dark'
                ? 'linear-gradient(135deg, #111111 0%, #1d1d20 100%)'
                : 'linear-gradient(135deg, #FF5A1F 0%, #E94B0B 68%, #c93b06 100%)',
          }}
        >
          <div className="flex flex-col justify-between text-white sm:col-span-6">
            <span className="text-[11px] font-semibold tracking-wide text-white/90">
              {form.displayedDesignation || form.subtitle || 'Java Backend Developer'}
            </span>
            <div className="my-4">
              <div className="font-display text-4xl font-black uppercase leading-[0.88] tracking-tight sm:text-5xl">
                {headingLines.map((line, i) => (
                  <div key={`${line}-${i}`}>{line}</div>
                ))}
              </div>
              <p className="mt-3 max-w-sm line-clamp-2 text-xs leading-relaxed text-white/90">
                {form.description || 'Supporting hero intro copy appears here.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#111111]">
                {form.primaryCtaText || 'EXPLORE MY WORK'}
                <ArrowUpRight className="h-3 w-3" />
              </span>
              {form.secondaryCtaText && (
                <span className="inline-flex items-center rounded-full border border-white/40 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  {form.secondaryCtaText}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-xl sm:col-span-6">
            <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-500">
              <span>Work · About · Skills · Contact</span>
              <span className="h-5 w-5 rounded-full bg-[#111111]" />
            </div>
            <div className="my-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  <span className="h-2 w-2 rounded-full bg-[#FF5A1F]" />
                  {form.availabilityLabel || 'AVAILABLE FOR'}
                </div>
                <p className="mt-1 text-sm font-bold text-[#171717]">
                  {form.availabilityText || 'Full-Time & Freelance'}
                </p>
              </div>
              {heroImg && (
                <img
                  src={heroImg}
                  alt="Hero media preview"
                  className="h-16 w-16 rounded-xl border border-neutral-200 object-cover"
                />
              )}
            </div>
            <div className="rounded-xl bg-[#F5F5F5] px-3 py-2 text-[10px] font-medium text-neutral-500">
              Interactive 3D character overlaps the orange/white seam on the live site.
            </div>
          </div>
        </div>
      </Card>

      {/* Form Fields */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader
            title="Hero Copy & Messaging"
            description="Press Enter in Main Heading to stack multiple bold condensed display lines."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Main Heading"
              required
              hint="Multi-line supported"
              error={headingError}
              className="sm:col-span-2"
            >
              <TextArea
                rows={3}
                value={form.heading}
                onChange={(e) => setField('heading', e.target.value)}
                placeholder={'CREATE\nBUILD\nINNOVATE'}
                className="font-display text-xl font-bold uppercase tracking-wide"
              />
            </Field>
            <Field label="Subtitle">
              <TextInput
                value={form.subtitle ?? ''}
                onChange={(e) => setField('subtitle', e.target.value)}
                placeholder="Java Backend Developer"
              />
            </Field>
            <Field label="Displayed Designation">
              <TextInput
                value={form.displayedDesignation ?? ''}
                onChange={(e) => setField('displayedDesignation', e.target.value)}
                placeholder="Shown on hero panel"
              />
            </Field>
            <Field label="Description / Intro" className="sm:col-span-2">
              <TextArea
                rows={3}
                value={form.description ?? ''}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="I build scalable backend applications..."
              />
            </Field>
            <Field label="Primary CTA Text">
              <TextInput
                value={form.primaryCtaText ?? ''}
                onChange={(e) => setField('primaryCtaText', e.target.value)}
                placeholder="EXPLORE MY WORK"
              />
            </Field>
            <Field label="Primary CTA Link">
              <TextInput
                value={form.primaryCtaLink ?? ''}
                onChange={(e) => setField('primaryCtaLink', e.target.value)}
                placeholder="#work"
              />
            </Field>
            <Field label="Secondary CTA Text">
              <TextInput
                value={form.secondaryCtaText ?? ''}
                onChange={(e) => setField('secondaryCtaText', e.target.value)}
                placeholder="DOWNLOAD RESUME"
              />
            </Field>
            <Field label="Secondary CTA Link" hint="Optional override (defaults to published resume)">
              <TextInput
                value={form.secondaryCtaLink ?? ''}
                onChange={(e) => setField('secondaryCtaLink', e.target.value)}
                placeholder="Leave blank to auto-link latest PDF"
              />
            </Field>
            <Field label="Availability Label">
              <TextInput
                value={form.availabilityLabel ?? ''}
                onChange={(e) => setField('availabilityLabel', e.target.value)}
                placeholder="AVAILABLE FOR"
              />
            </Field>
            <Field label="Availability Text">
              <TextInput
                value={form.availabilityText ?? ''}
                onChange={(e) => setField('availabilityText', e.target.value)}
                placeholder="Full-Time & Freelance"
              />
            </Field>
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Visual Mode & Image"
            description="Optional backdrop styling and fallback hero asset."
          />
          <div className="space-y-4">
            <Field label="Background Mode">
              <SelectInput
                value={form.backgroundMode ?? 'split-orange'}
                onChange={(e) => setField('backgroundMode', e.target.value)}
              >
                <option value="split-orange">Split Orange & White (Signature)</option>
                <option value="orange-solid">Full Orange Editorial</option>
                <option value="dark">Obsidian Dark Stage</option>
              </SelectInput>
            </Field>

            {heroImg && (
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
                <img
                  src={heroImg}
                  alt="Hero uploaded visual"
                  className="h-36 w-full object-cover"
                />
              </div>
            )}

            <FileDropzone
              accept="image/*"
              compact
              disabled={uploading}
              label={uploading ? 'Uploading image...' : 'Upload Hero Image'}
              hint="JPG, PNG, WebP · max 10 MB"
              onFiles={handleImageUpload}
            />

            <Field label="Hero Image URL">
              <TextInput
                value={form.heroImageUrl ?? ''}
                onChange={(e) => setField('heroImageUrl', e.target.value)}
                placeholder="Optional image URL"
              />
            </Field>
          </div>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" loading={saving}>
          <Save className="h-4 w-4" /> Save Hero Section
        </Button>
      </div>
    </form>
  );
}

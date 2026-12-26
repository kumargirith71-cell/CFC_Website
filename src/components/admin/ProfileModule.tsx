import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Save, UserCircle, Github, Linkedin, Twitter, Instagram } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/utils';
import type { Profile } from '@/types/portfolio';
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  Field,
  FileDropzone,
  LoadingState,
  TextArea,
  TextInput,
  extractErrorMessage,
  useToast,
} from './ui';

const EMPTY_PROFILE: Profile = {
  name: '',
  designation: '',
  intro: '',
  bio: '',
  email: '',
  phone: '',
  location: '',
  profileImageUrl: '',
  availabilityStatus: '',
  careerInterests: '',
  achievements: '',
  githubUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  instagramUrl: '',
  websiteUrl: '',
};

export default function ProfileModule() {
  const toast = useToast();
  const [form, setForm] = useState<Profile>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getProfile();
      setForm({
        ...EMPTY_PROFILE,
        ...data,
        intro: data.intro ?? '',
        bio: data.bio ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        location: data.location ?? '',
        profileImageUrl: data.profileImageUrl ?? '',
        availabilityStatus: data.availabilityStatus ?? '',
        careerInterests: data.careerInterests ?? '',
        achievements: data.achievements ?? '',
        githubUrl: data.githubUrl ?? '',
        linkedinUrl: data.linkedinUrl ?? '',
        twitterUrl: data.twitterUrl ?? '',
        instagramUrl: data.instagramUrl ?? '',
        websiteUrl: data.websiteUrl ?? '',
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const setField = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = 'Full name is required.';
    if (!form.designation.trim()) nextErrors.designation = 'Designation is required.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const updated = await adminApi.updateProfile({
        ...form,
        name: form.name.trim(),
        designation: form.designation.trim(),
      });
      setForm((prev) => ({ ...prev, ...updated }));
      toast.success('Profile saved', 'Changes are now live on the public portfolio.');
    } catch (err) {
      toast.error('Could not save profile', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Invalid file type', 'Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File too large', 'Profile photo must be 10 MB or smaller.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const updated = await adminApi.uploadProfilePhoto(file);
      setForm((prev) => ({ ...prev, ...updated }));
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error('Photo upload failed', extractErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) return <LoadingState label="Loading profile..." />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;

  const photoPreview = resolveMediaUrl(form.profileImageUrl);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Profile Photo */}
        <Card className="xl:col-span-4">
          <CardHeader
            title="Profile Photo"
            description="Used in the About section and hero references."
          />
          <div className="flex flex-col items-center gap-4">
            <div className="relative h-48 w-48 overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100 shadow-inner">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt={form.name || 'Profile preview'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-neutral-300">
                  <UserCircle className="h-20 w-20" />
                </div>
              )}
            </div>
            <div className="w-full">
              <FileDropzone
                accept="image/*"
                compact
                disabled={uploadingPhoto}
                label={uploadingPhoto ? 'Uploading photo...' : 'Upload or replace photo'}
                hint="JPG, PNG, WebP · max 10 MB"
                onFiles={handlePhotoUpload}
              />
            </div>
            <Field label="Image URL" hint="Auto-filled on upload" className="w-full">
              <TextInput
                value={form.profileImageUrl ?? ''}
                onChange={(e) => setField('profileImageUrl', e.target.value)}
                placeholder="/assets/girith-reference.jpg"
              />
            </Field>
          </div>
        </Card>

        {/* Core Identity */}
        <Card className="xl:col-span-8">
          <CardHeader
            title="Identity & Contact Information"
            description="Displayed across your portfolio header, About Me, and Contact sections."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full Name" required error={fieldErrors.name}>
              <TextInput
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="Girith Kumar"
              />
            </Field>
            <Field label="Designation / Title" required error={fieldErrors.designation}>
              <TextInput
                value={form.designation}
                onChange={(e) => setField('designation', e.target.value)}
                placeholder="Java Backend Developer"
              />
            </Field>
            <Field label="Email Address" error={fieldErrors.email}>
              <TextInput
                type="email"
                value={form.email ?? ''}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="you@domain.com"
              />
            </Field>
            <Field label="Phone">
              <TextInput
                value={form.phone ?? ''}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="+91 ..."
              />
            </Field>
            <Field label="Location">
              <TextInput
                value={form.location ?? ''}
                onChange={(e) => setField('location', e.target.value)}
                placeholder="Coimbatore, India"
              />
            </Field>
            <Field label="Availability Status">
              <TextInput
                value={form.availabilityStatus ?? ''}
                onChange={(e) => setField('availabilityStatus', e.target.value)}
                placeholder="Available for opportunities"
              />
            </Field>
            <Field label="Short Intro" className="sm:col-span-2">
              <TextArea
                rows={2}
                value={form.intro ?? ''}
                onChange={(e) => setField('intro', e.target.value)}
                placeholder="Concise introduction shown under your headline."
              />
            </Field>
            <Field label="Full Biography" className="sm:col-span-2">
              <TextArea
                rows={5}
                value={form.bio ?? ''}
                onChange={(e) => setField('bio', e.target.value)}
                placeholder="Tell visitors about your engineering background, focus, and journey."
              />
            </Field>
          </div>
        </Card>
      </div>

      {/* Career Interests & Achievements */}
      <Card>
        <CardHeader
          title="Career Interests & Achievements"
          description="One item per line (or comma-separated) — synced with the About Me module."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Career Interests" hint="One per line">
            <TextArea
              rows={4}
              value={form.careerInterests ?? ''}
              onChange={(e) => setField('careerInterests', e.target.value)}
              placeholder={'Distributed Backend Systems\nCloud-Native Architecture'}
            />
          </Field>
          <Field label="Achievements" hint="One per line">
            <TextArea
              rows={4}
              value={form.achievements ?? ''}
              onChange={(e) => setField('achievements', e.target.value)}
              placeholder="List verified milestones or recognitions..."
            />
          </Field>
        </div>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader
          title="Social Profiles"
          description="Leave blank to hide a social icon on the live site."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Field label="GitHub URL">
            <div className="relative">
              <Github className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <TextInput
                className="pl-9"
                value={form.githubUrl ?? ''}
                onChange={(e) => setField('githubUrl', e.target.value)}
                placeholder="https://github.com/username"
              />
            </div>
          </Field>
          <Field label="LinkedIn URL">
            <div className="relative">
              <Linkedin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <TextInput
                className="pl-9"
                value={form.linkedinUrl ?? ''}
                onChange={(e) => setField('linkedinUrl', e.target.value)}
                placeholder="https://linkedin.com/in/username"
              />
            </div>
          </Field>
          <Field label="Twitter / X URL">
            <div className="relative">
              <Twitter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <TextInput
                className="pl-9"
                value={form.twitterUrl ?? ''}
                onChange={(e) => setField('twitterUrl', e.target.value)}
                placeholder="https://x.com/username"
              />
            </div>
          </Field>
          <Field label="Instagram URL">
            <div className="relative">
              <Instagram className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <TextInput
                className="pl-9"
                value={form.instagramUrl ?? ''}
                onChange={(e) => setField('instagramUrl', e.target.value)}
                placeholder="https://instagram.com/username"
              />
            </div>
          </Field>
          <Field label="Portfolio / Other Website" className="md:col-span-2 lg:col-span-2">
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <TextInput
                className="pl-9"
                value={form.websiteUrl ?? ''}
                onChange={(e) => setField('websiteUrl', e.target.value)}
                placeholder="https://yourdomain.com"
              />
            </div>
          </Field>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" loading={saving}>
          <Save className="h-4 w-4" /> Save Profile Changes
        </Button>
      </div>
    </form>
  );
}

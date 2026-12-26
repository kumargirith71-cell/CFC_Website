import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Save, Trash2, UserCircle } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { parseLineList, resolveMediaUrl } from '@/lib/utils';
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

export default function AboutModule() {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [bio, setBio] = useState('');
  const [intro, setIntro] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [newInterest, setNewInterest] = useState('');
  const [newAchievement, setNewAchievement] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getProfile();
      setProfile(data);
      setBio(data.bio ?? '');
      setIntro(data.intro ?? '');
      setInterests(parseLineList(data.careerInterests));
      setAchievements(parseLineList(data.achievements));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load About Me data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const updated = await adminApi.updateProfile({
        ...profile,
        intro,
        bio,
        careerInterests: interests.join('\n'),
        achievements: achievements.join('\n'),
      });
      setProfile(updated);
      toast.success('About Me saved', 'Synced cleanly with your Profile API.');
    } catch (err) {
      toast.error('Failed to save About Me', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Invalid file', 'Upload a PNG, JPG, or WebP portrait image.');
      return;
    }
    setUploading(true);
    try {
      const updated = await adminApi.uploadProfilePhoto(file);
      setProfile(updated);
      toast.success('Portrait photo replaced');
    } catch (err) {
      toast.error('Photo upload failed', extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const addInterest = () => {
    const trimmed = newInterest.trim();
    if (!trimmed) return;
    setInterests((prev) => [...prev, trimmed]);
    setNewInterest('');
  };

  const addAchievement = () => {
    const trimmed = newAchievement.trim();
    if (!trimmed) return;
    setAchievements((prev) => [...prev, trimmed]);
    setNewAchievement('');
  };

  if (loading) return <LoadingState label="Loading About Me content..." />;
  if (error || !profile) {
    return <ErrorState message={error || 'Profile unavailable.'} onRetry={loadData} />;
  }

  const photo = resolveMediaUrl(profile.profileImageUrl);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Biography & Intro */}
        <Card className="xl:col-span-8">
          <CardHeader
            title="Biography & Highlights"
            description="Changes here sync directly with the Profile record displayed in your About section."
          />
          <div className="space-y-4">
            <Field label="Highlight Intro / Lead Summary">
              <TextArea
                rows={3}
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="A crisp 1-2 sentence statement introducing what you build."
              />
            </Field>
            <Field
              label="Full Biography"
              hint={`${bio.trim() ? bio.trim().split(/\s+/).length : 0} words`}
            >
              <TextArea
                rows={9}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write paragraphs separated by blank lines. Each paragraph renders cleanly on the public About section."
              />
            </Field>
          </div>
        </Card>

        {/* Portrait Card */}
        <Card className="xl:col-span-4">
          <CardHeader
            title="Portrait Photo"
            description="Synced with Profile Photo."
          />
          <div className="flex flex-col items-center gap-4">
            <div className="h-56 w-full max-w-[260px] overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100">
              {photo ? (
                <img src={photo} alt={profile.name} className="h-full w-full object-cover" />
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
                disabled={uploading}
                label={uploading ? 'Uploading...' : 'Replace Portrait'}
                hint="JPG, PNG, WebP · max 10 MB"
                onFiles={handlePhotoUpload}
              />
            </div>
            <div className="w-full rounded-xl bg-neutral-50 p-3 text-xs text-neutral-600">
              <p className="font-semibold text-[#171717]">{profile.name}</p>
              <p className="mt-0.5">{profile.designation}</p>
              {profile.location && <p className="mt-0.5 text-neutral-400">{profile.location}</p>}
            </div>
          </div>
        </Card>
      </div>

      {/* Interactive Bullet Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Career Interests"
            description="Add areas you are passionate about exploring and building."
          />
          <div className="space-y-3">
            <div className="flex gap-2">
              <TextInput
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInterest();
                  }
                }}
                placeholder="e.g. Distributed Microservices"
              />
              <Button variant="dark" onClick={addInterest} className="shrink-0">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            {interests.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-200 px-4 py-6 text-center text-xs text-neutral-400">
                No career interests added yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {interests.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2"
                  >
                    <input
                      type="text"
                      value={item}
                      onChange={(e) =>
                        setInterests((prev) =>
                          prev.map((v, i) => (i === idx ? e.target.value : v)),
                        )
                      }
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#171717] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setInterests((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove interest"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Achievements"
            description="Only add verified accomplishments you want displayed publicly."
          />
          <div className="space-y-3">
            <div className="flex gap-2">
              <TextInput
                value={newAchievement}
                onChange={(e) => setNewAchievement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addAchievement();
                  }
                }}
                placeholder="Add an achievement..."
              />
              <Button variant="dark" onClick={addAchievement} className="shrink-0">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            {achievements.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-200 px-4 py-6 text-center text-xs text-neutral-400">
                No achievements listed yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {achievements.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2"
                  >
                    <input
                      type="text"
                      value={item}
                      onChange={(e) =>
                        setAchievements((prev) =>
                          prev.map((v, i) => (i === idx ? e.target.value : v)),
                        )
                      }
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#171717] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setAchievements((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove achievement"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" loading={saving}>
          <Save className="h-4 w-4" /> Save About Me
        </Button>
      </div>
    </form>
  );
}

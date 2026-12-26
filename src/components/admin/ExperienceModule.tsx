import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { formatDateRange, parseStringList, resolveMediaUrl } from '@/lib/utils';
import type { Experience, ExperiencePayload } from '@/types/portfolio';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  FileDropzone,
  LoadingState,
  Modal,
  SelectInput,
  TagChipInput,
  TextArea,
  TextInput,
  ToggleSwitch,
  extractErrorMessage,
  useToast,
} from './ui';

interface ExpFormState {
  company: string;
  designation: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  responsibilities: string;
  technologies: string[];
  displayOrder: number;
}

const EMPTY_FORM: ExpFormState = {
  company: '',
  designation: '',
  employmentType: 'Full-Time',
  location: '',
  startDate: '',
  endDate: '',
  current: false,
  description: '',
  responsibilities: '',
  technologies: [],
  displayOrder: 0,
};

export default function ExperienceModule() {
  const toast = useToast();
  const [items, setItems] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Experience | null>(null);
  const [form, setForm] = useState<ExpFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<{ company?: string; designation?: string }>({});
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Experience | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getExperience();
      setItems([...data].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load experience entries.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: Experience) => {
    setEditing(item);
    setForm({
      company: item.company,
      designation: item.designation,
      employmentType: item.employmentType ?? 'Full-Time',
      location: item.location ?? '',
      startDate: item.startDate ?? '',
      endDate: item.endDate ?? '',
      current: Boolean(item.current),
      description: item.description ?? '',
      responsibilities: item.responsibilities ?? '',
      technologies: parseStringList(item.technologies),
      displayOrder: item.displayOrder ?? 0,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErr: { company?: string; designation?: string } = {};
    if (!form.company.trim()) nextErr.company = 'Company name is required.';
    if (!form.designation.trim()) nextErr.designation = 'Designation is required.';
    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSaving(true);
    const payload: ExperiencePayload = {
      company: form.company.trim(),
      designation: form.designation.trim(),
      employmentType: form.employmentType.trim() || null,
      location: form.location.trim() || null,
      startDate: form.startDate.trim() || null,
      endDate: form.current ? null : form.endDate.trim() || null,
      current: form.current,
      description: form.description.trim() || null,
      responsibilities: form.responsibilities.trim() || null,
      technologies: form.technologies.join(', '),
      logoUrl: editing?.logoUrl ?? null,
      displayOrder: Number.isFinite(form.displayOrder) ? form.displayOrder : 0,
    };
    try {
      if (editing) {
        const updated = await adminApi.updateExperience(editing.id, payload);
        setItems((prev) =>
          prev
            .map((it) => (it.id === updated.id ? updated : it))
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(updated);
        toast.success('Experience updated');
      } else {
        const created = await adminApi.createExperience(payload);
        setItems((prev) =>
          [...prev, created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(created);
        toast.success('Experience entry added');
      }
    } catch (err) {
      toast.error('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (files: File[]) => {
    if (!editing || !files[0]) return;
    setUploadingLogo(true);
    try {
      const updated = await adminApi.uploadExperienceLogo(editing.id, files[0]);
      setEditing(updated);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      toast.success('Company logo uploaded');
    } catch (err) {
      toast.error('Logo upload failed', extractErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteExperience(deleteTarget.id);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      toast.success('Experience entry deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading experience..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-500">
          {items.length} experience record{items.length === 1 ? '' : 's'}
        </p>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Experience
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No experience added"
          description="Add your work roles, dates, responsibilities, and technology stack."
          action={
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Experience
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const logo = resolveMediaUrl(item.logoUrl);
            const dateRange = formatDateRange(item.startDate, item.endDate, item.current);
            const techs = parseStringList(item.technologies);
            return (
              <Card key={item.id} className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50">
                  {logo ? (
                    <img src={logo} alt={item.company} className="h-10 w-10 object-contain" />
                  ) : (
                    <Briefcase className="h-6 w-6 text-[#FF5A1F]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-[#171717]">{item.designation}</h4>
                    {item.current && <Badge variant="orange">Current</Badge>}
                    {item.employmentType && <Badge variant="neutral">{item.employmentType}</Badge>}
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-neutral-700">
                    {item.company}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-neutral-400">
                    {dateRange || 'Dates not specified'}
                  </p>
                  {item.responsibilities && (
                    <p className="mt-2 whitespace-pre-line text-sm text-neutral-600 line-clamp-3">
                      {item.responsibilities}
                    </p>
                  )}
                  {techs.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {techs.map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-700"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(item)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Experience — ${editing.company}` : 'Add Experience'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              {editing ? 'Save Changes' : 'Create Experience'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company Name" required error={errors.company}>
              <TextInput
                value={form.company}
                onChange={(e) => {
                  setForm((p) => ({ ...p, company: e.target.value }));
                  if (errors.company) setErrors((p) => ({ ...p, company: undefined }));
                }}
                placeholder="Profenaa Infotech"
              />
            </Field>
            <Field label="Designation / Role" required error={errors.designation}>
              <TextInput
                value={form.designation}
                onChange={(e) => {
                  setForm((p) => ({ ...p, designation: e.target.value }));
                  if (errors.designation) setErrors((p) => ({ ...p, designation: undefined }));
                }}
                placeholder="Backend Java Developer"
              />
            </Field>
            <Field label="Employment Type">
              <SelectInput
                value={form.employmentType}
                onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))}
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Freelance">Freelance</option>
              </SelectInput>
            </Field>
            <Field label="Location">
              <TextInput
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="City / Remote"
              />
            </Field>
            <Field label="Start Date" hint="YYYY-MM or text">
              <TextInput
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                placeholder="e.g. 2024-01"
              />
            </Field>
            <Field label="End Date" hint="Leave blank if current">
              <TextInput
                disabled={form.current}
                value={form.current ? '' : form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                placeholder="e.g. 2025-06"
              />
            </Field>
            <div className="sm:col-span-2">
              <ToggleSwitch
                checked={form.current}
                onChange={(current) => setForm((p) => ({ ...p, current }))}
                label="I currently work here"
              />
            </div>
            <Field label="Summary Description" className="sm:col-span-2">
              <TextArea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Short overview of your role."
              />
            </Field>
            <Field label="Responsibilities" hint="One bullet per line" className="sm:col-span-2">
              <TextArea
                rows={4}
                value={form.responsibilities}
                onChange={(e) => setForm((p) => ({ ...p, responsibilities: e.target.value }))}
                placeholder={'Built REST APIs using Spring Boot\nOptimized MySQL queries and Redis caching'}
              />
            </Field>
            <Field label="Technologies" className="sm:col-span-2">
              <TagChipInput
                value={form.technologies}
                onChange={(technologies) => setForm((p) => ({ ...p, technologies }))}
                placeholder="Java, Spring Boot, MySQL, Redis, Docker..."
              />
            </Field>
            <Field label="Display Order">
              <TextInput
                type="number"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </Field>
          </div>

          {editing ? (
            <div className="border-t border-neutral-200 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Company Logo
              </p>
              <div className="flex items-center gap-4">
                {editing.logoUrl && (
                  <img
                    src={resolveMediaUrl(editing.logoUrl) || ''}
                    alt={editing.company}
                    className="h-14 w-14 rounded-xl border border-neutral-200 bg-white object-contain p-2"
                  />
                )}
                <div className="flex-1">
                  <FileDropzone
                    accept="image/*"
                    compact
                    disabled={uploadingLogo}
                    label={uploadingLogo ? 'Uploading logo...' : 'Upload Company Logo'}
                    hint="PNG, JPG, WebP, SVG · max 10 MB"
                    onFiles={handleLogoUpload}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
              Save this experience record first to upload a company logo.
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Experience"
        message={`Delete "${deleteTarget?.designation}" at "${deleteTarget?.company}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

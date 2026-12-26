import React, { useCallback, useEffect, useState } from 'react';
import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { formatDateRange } from '@/lib/utils';
import type { Education, EducationPayload } from '@/types/portfolio';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  TextArea,
  TextInput,
  extractErrorMessage,
  useToast,
} from './ui';

interface EduFormState {
  degree: string;
  institution: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  grade: string;
  description: string;
  displayOrder: number;
}

const EMPTY_FORM: EduFormState = {
  degree: '',
  institution: '',
  fieldOfStudy: '',
  startDate: '',
  endDate: '',
  grade: '',
  description: '',
  displayOrder: 0,
};

export default function EducationModule() {
  const toast = useToast();
  const [items, setItems] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Education | null>(null);
  const [form, setForm] = useState<EduFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<{ degree?: string; institution?: string }>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Education | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getEducation();
      setItems([...data].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load education records.'));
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

  const openEdit = (item: Education) => {
    setEditing(item);
    setForm({
      degree: item.degree,
      institution: item.institution,
      fieldOfStudy: item.fieldOfStudy ?? '',
      startDate: item.startDate ?? '',
      endDate: item.endDate ?? '',
      grade: item.grade ?? '',
      description: item.description ?? '',
      displayOrder: item.displayOrder ?? 0,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErr: { degree?: string; institution?: string } = {};
    if (!form.degree.trim()) nextErr.degree = 'Degree is required.';
    if (!form.institution.trim()) nextErr.institution = 'Institution is required.';
    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSaving(true);
    const payload: EducationPayload = {
      degree: form.degree.trim(),
      institution: form.institution.trim(),
      fieldOfStudy: form.fieldOfStudy.trim() || null,
      startDate: form.startDate.trim() || null,
      endDate: form.endDate.trim() || null,
      grade: form.grade.trim() || null,
      description: form.description.trim() || null,
      displayOrder: Number.isFinite(form.displayOrder) ? form.displayOrder : 0,
    };
    try {
      if (editing) {
        const updated = await adminApi.updateEducation(editing.id, payload);
        setItems((prev) =>
          prev
            .map((it) => (it.id === updated.id ? updated : it))
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        toast.success('Education updated');
      } else {
        const created = await adminApi.createEducation(payload);
        setItems((prev) =>
          [...prev, created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        toast.success('Education added');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteEducation(deleteTarget.id);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      toast.success('Education deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading education..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-500">
          {items.length} education record{items.length === 1 ? '' : 's'}
        </p>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Education
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No education records"
          description="Add your academic degrees, institutions, and optional dates or grades."
          action={
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Education
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => {
            const dates = formatDateRange(item.startDate, item.endDate);
            return (
              <Card key={item.id} className="flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF5A1F]/10 text-[#FF5A1F]">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-bold text-[#171717]">{item.degree}</h4>
                    <p className="mt-0.5 text-sm font-semibold text-neutral-700">
                      {item.institution}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {item.fieldOfStudy && <Badge variant="neutral">{item.fieldOfStudy}</Badge>}
                      {item.grade && <Badge variant="orange">{item.grade}</Badge>}
                    </div>
                    <p className="mt-2 font-mono text-xs text-neutral-400">
                      {dates || 'Dates not specified'}
                    </p>
                    {item.description && (
                      <p className="mt-2 text-sm text-neutral-600">{item.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end gap-2 border-t border-neutral-100 pt-3">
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
        title={editing ? 'Edit Education' : 'Add Education'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              {editing ? 'Save Changes' : 'Add Education'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Degree" required error={errors.degree} className="sm:col-span-2">
            <TextInput
              value={form.degree}
              onChange={(e) => {
                setForm((p) => ({ ...p, degree: e.target.value }));
                if (errors.degree) setErrors((p) => ({ ...p, degree: undefined }));
              }}
              placeholder="BE Electronics and Communication Engineering"
            />
          </Field>
          <Field
            label="Institution"
            required
            error={errors.institution}
            className="sm:col-span-2"
          >
            <TextInput
              value={form.institution}
              onChange={(e) => {
                setForm((p) => ({ ...p, institution: e.target.value }));
                if (errors.institution) setErrors((p) => ({ ...p, institution: undefined }));
              }}
              placeholder="Sri Ramakrishna Institute of Technology"
            />
          </Field>
          <Field label="Field of Study">
            <TextInput
              value={form.fieldOfStudy}
              onChange={(e) => setForm((p) => ({ ...p, fieldOfStudy: e.target.value }))}
              placeholder="Electronics and Communication"
            />
          </Field>
          <Field label="Grade / CGPA">
            <TextInput
              value={form.grade}
              onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))}
              placeholder="e.g. 8.5 CGPA"
            />
          </Field>
          <Field label="Start Date">
            <TextInput
              value={form.startDate}
              onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
              placeholder="Optional (e.g. 2020)"
            />
          </Field>
          <Field label="End Date">
            <TextInput
              value={form.endDate}
              onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
              placeholder="Optional (e.g. 2024)"
            />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <TextArea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional coursework or focus notes."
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
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Education"
        message={`Delete "${deleteTarget?.degree}" from "${deleteTarget?.institution}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

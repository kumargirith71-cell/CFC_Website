import React, { useCallback, useEffect, useState } from 'react';
import { Award, ExternalLink, Eye, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/utils';
import type { Certification, CertificationPayload } from '@/types/portfolio';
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
  TextArea,
  TextInput,
  extractErrorMessage,
  useToast,
} from './ui';

interface CertFormState {
  title: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  credentialUrl: string;
  description: string;
  displayOrder: number;
}

const EMPTY_FORM: CertFormState = {
  title: '',
  issuer: '',
  issueDate: '',
  credentialId: '',
  credentialUrl: '',
  description: '',
  displayOrder: 0,
};

function isPdf(cert: Certification): boolean {
  if (cert.fileType?.toLowerCase().includes('pdf')) return true;
  if (cert.fileUrl?.toLowerCase().endsWith('.pdf')) return true;
  return false;
}

export default function CertificationsModule() {
  const toast = useToast();
  const [items, setItems] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Certification | null>(null);
  const [form, setForm] = useState<CertFormState>(EMPTY_FORM);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [previewCert, setPreviewCert] = useState<Certification | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Certification | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getCertifications();
      setItems([...data].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load certifications.'));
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
    setTitleError(undefined);
    setModalOpen(true);
  };

  const openEdit = (item: Certification) => {
    setEditing(item);
    setForm({
      title: item.title,
      issuer: item.issuer ?? '',
      issueDate: item.issueDate ?? '',
      credentialId: item.credentialId ?? '',
      credentialUrl: item.credentialUrl ?? '',
      description: item.description ?? '',
      displayOrder: item.displayOrder ?? 0,
    });
    setTitleError(undefined);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setTitleError('Certification title is required.');
      return;
    }
    setSaving(true);
    const payload: CertificationPayload = {
      title: form.title.trim(),
      issuer: form.issuer.trim() || null,
      issueDate: form.issueDate.trim() || null,
      credentialId: form.credentialId.trim() || null,
      credentialUrl: form.credentialUrl.trim() || null,
      fileUrl: editing?.fileUrl ?? null,
      fileType: editing?.fileType ?? null,
      description: form.description.trim() || null,
      displayOrder: Number.isFinite(form.displayOrder) ? form.displayOrder : 0,
    };
    try {
      if (editing) {
        const updated = await adminApi.updateCertification(editing.id, payload);
        setItems((prev) =>
          prev
            .map((it) => (it.id === updated.id ? updated : it))
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(updated);
        toast.success('Certification updated');
      } else {
        const created = await adminApi.createCertification(payload);
        setItems((prev) =>
          [...prev, created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(created);
        toast.success('Certification added', 'You can now upload the certificate image or PDF.');
      }
    } catch (err) {
      toast.error('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (files: File[]) => {
    if (!editing || !files[0]) return;
    const file = files[0];
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File too large', 'Certificate file must be 15 MB or smaller.');
      return;
    }
    setUploadingFile(true);
    try {
      const updated = await adminApi.uploadCertificationFile(editing.id, file);
      setEditing(updated);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      toast.success('Certificate file uploaded');
    } catch (err) {
      toast.error('File upload failed', extractErrorMessage(err));
    } finally {
      setUploadingFile(false);
    }
  };

  const handleRemoveFile = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await adminApi.updateCertification(editing.id, {
        title: editing.title,
        issuer: editing.issuer,
        issueDate: editing.issueDate,
        credentialId: editing.credentialId,
        credentialUrl: editing.credentialUrl,
        description: editing.description,
        displayOrder: editing.displayOrder,
        fileUrl: null,
        fileType: null,
      });
      setEditing(updated);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      toast.success('Attached file cleared');
    } catch (err) {
      toast.error('Failed to clear file', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteCertification(deleteTarget.id);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      toast.success('Certification deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading certifications..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-500">
          {items.length} certification{items.length === 1 ? '' : 's'}
        </p>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Certification
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certifications added yet"
          description="Upload certificates (image or PDF), credential IDs, and verification links."
          action={
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Certification
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((cert) => {
            const fileUrl = resolveMediaUrl(cert.fileUrl);
            const pdf = isPdf(cert);
            return (
              <Card key={cert.id} className="flex flex-col justify-between gap-4">
                <div>
                  {fileUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="group relative mb-4 block h-36 w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50"
                    >
                      {pdf ? (
                        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-neutral-500">
                          <FileText className="h-9 w-9 text-[#FF5A1F]" />
                          <span className="font-mono text-xs uppercase">PDF Certificate</span>
                        </div>
                      ) : (
                        <img
                          src={fileUrl}
                          alt={cert.title}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      )}
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                        <Eye className="h-3 w-3" /> Preview
                      </span>
                    </button>
                  ) : (
                    <div className="mb-4 flex h-24 w-full items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50 text-neutral-300">
                      <Award className="h-8 w-8" />
                    </div>
                  )}

                  <h4 className="text-base font-bold text-[#171717]">{cert.title}</h4>
                  <p className="mt-0.5 text-sm font-medium text-neutral-600">
                    {cert.issuer || 'Issuer not specified'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {cert.issueDate && <Badge variant="neutral">{cert.issueDate}</Badge>}
                    {cert.credentialId && (
                      <Badge variant="orange" className="font-mono">
                        ID: {cert.credentialId}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                  <div className="flex items-center gap-1.5">
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100"
                      >
                        Verify <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="secondary" size="sm" onClick={() => openEdit(cert)}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cert)}
                      className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Certification — ${editing.title}` : 'Add Certification'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              {editing ? 'Save Changes' : 'Create Certification'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Title" required error={titleError} className="sm:col-span-2">
              <TextInput
                value={form.title}
                onChange={(e) => {
                  setForm((p) => ({ ...p, title: e.target.value }));
                  if (titleError) setTitleError(undefined);
                }}
                placeholder="AWS Certified Cloud Practitioner"
              />
            </Field>
            <Field label="Issuer">
              <TextInput
                value={form.issuer}
                onChange={(e) => setForm((p) => ({ ...p, issuer: e.target.value }))}
                placeholder="Amazon Web Services"
              />
            </Field>
            <Field label="Issue Date">
              <TextInput
                value={form.issueDate}
                onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))}
                placeholder="e.g. 2024-08"
              />
            </Field>
            <Field label="Credential ID">
              <TextInput
                value={form.credentialId}
                onChange={(e) => setForm((p) => ({ ...p, credentialId: e.target.value }))}
                placeholder="Optional ID"
              />
            </Field>
            <Field label="Credential Verification URL">
              <TextInput
                value={form.credentialUrl}
                onChange={(e) => setForm((p) => ({ ...p, credentialUrl: e.target.value }))}
                placeholder="https://..."
              />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <TextArea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Optional notes"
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
            <div className="space-y-3 border-t border-neutral-200 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
                  Certificate File (Image or PDF)
                </p>
                {editing.fileUrl && (
                  <Button variant="ghost" size="sm" onClick={handleRemoveFile} disabled={saving}>
                    <Trash2 className="h-3.5 w-3.5 text-red-600" /> Remove File
                  </Button>
                )}
              </div>
              {editing.fileUrl && (
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                  {isPdf(editing) ? (
                    <iframe
                      title={editing.title}
                      src={resolveMediaUrl(editing.fileUrl) || ''}
                      className="h-56 w-full"
                    />
                  ) : (
                    <img
                      src={resolveMediaUrl(editing.fileUrl) || ''}
                      alt={editing.title}
                      className="max-h-56 w-full object-contain"
                    />
                  )}
                </div>
              )}
              <FileDropzone
                accept="image/*,application/pdf"
                compact
                disabled={uploadingFile}
                label={uploadingFile ? 'Uploading file...' : 'Upload or Replace Certificate'}
                hint="PNG, JPG, WebP, or PDF · max 15 MB"
                onFiles={handleFileUpload}
              />
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
              Save the certification first to attach an image or PDF certificate.
            </p>
          )}
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title={previewCert?.title || 'Certificate Preview'}
        size="xl"
        footer={
          previewCert?.fileUrl && (
            <a
              href={resolveMediaUrl(previewCert.fileUrl) || '#'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E94B0B]"
            >
              Open Full File <ExternalLink className="h-4 w-4" />
            </a>
          )
        }
      >
        {previewCert?.fileUrl &&
          (isPdf(previewCert) ? (
            <iframe
              title={previewCert.title}
              src={resolveMediaUrl(previewCert.fileUrl) || ''}
              className="h-[68vh] w-full rounded-xl border border-neutral-200"
            />
          ) : (
            <img
              src={resolveMediaUrl(previewCert.fileUrl) || ''}
              alt={previewCert.title}
              className="mx-auto max-h-[68vh] rounded-xl object-contain"
            />
          ))}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Certification"
        message={`Delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

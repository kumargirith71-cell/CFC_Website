import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { formatFileSize, resolveMediaUrl } from '@/lib/utils';
import type { Resume } from '@/types/portfolio';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  FileDropzone,
  LoadingState,
  TextInput,
  ToggleSwitch,
  extractErrorMessage,
  formatDateTime,
  useToast,
} from './ui';

export default function ResumeModule() {
  const toast = useToast();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [version, setVersion] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadResumes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getResumes();
      setResumes(data);
      const published = data.find((r) => r.published);
      setSelectedId((prev) =>
        prev && data.some((r) => r.id === prev)
          ? prev
          : (published?.id ?? data[0]?.id ?? null),
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load resumes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const handleSelectPdf = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('PDF required', 'Please upload a valid .pdf resume document.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File too large', 'Resume PDF must be 15 MB or smaller.');
      return;
    }
    setPendingFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '));
    }
  };

  const handleUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    try {
      const created = await adminApi.uploadResume(
        pendingFile,
        title.trim() || pendingFile.name,
        version.trim() || undefined,
        publishImmediately,
      );
      await loadResumes();
      setSelectedId(created.id);
      setPendingFile(null);
      setTitle('');
      setVersion('');
      toast.success(
        publishImmediately ? 'Resume uploaded & published' : 'Resume version uploaded',
      );
    } catch (err) {
      toast.error('Upload failed', extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handlePublish = async (resume: Resume) => {
    setPublishingId(resume.id);
    try {
      await adminApi.publishResume(resume.id);
      setResumes((prev) =>
        prev.map((r) => ({ ...r, published: r.id === resume.id })),
      );
      setSelectedId(resume.id);
      toast.success('Resume published', `"${resume.title}" is now the public download.`);
    } catch (err) {
      toast.error('Publish failed', extractErrorMessage(err));
    } finally {
      setPublishingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteResume(deleteTarget.id);
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      toast.success('Resume version deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading resume versions..." />;
  if (error) return <ErrorState message={error} onRetry={loadResumes} />;

  const selectedResume = resumes.find((r) => r.id === selectedId) || null;
  const previewUrl = resolveMediaUrl(selectedResume?.fileUrl);

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <Card>
        <CardHeader
          title="Upload New Resume PDF"
          description="The latest published PDF is automatically linked to the public Download Resume button."
        />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <FileDropzone
              accept="application/pdf,.pdf"
              label={
                pendingFile
                  ? `Selected: ${pendingFile.name} (${formatFileSize(pendingFile.size)})`
                  : 'Drop resume PDF here or click to select'
              }
              hint="PDF only · max 15 MB"
              onFiles={handleSelectPdf}
            />
          </div>
          <div className="flex flex-col justify-between gap-3 lg:col-span-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Title">
                <TextInput
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Girith Kumar — Resume"
                />
              </Field>
              <Field label="Version Tag">
                <TextInput
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="e.g. v2.0"
                />
              </Field>
            </div>
            <ToggleSwitch
              checked={publishImmediately}
              onChange={setPublishImmediately}
              label="Publish immediately"
              description="Replaces the active public resume download"
            />
            <div className="flex justify-end gap-2">
              {pendingFile && (
                <Button variant="secondary" onClick={() => setPendingFile(null)}>
                  Clear
                </Button>
              )}
              <Button
                variant="primary"
                disabled={!pendingFile}
                loading={uploading}
                onClick={handleUpload}
              >
                <Upload className="h-4 w-4" /> Upload Resume
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Version List + Preview */}
      {resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resume uploaded yet"
          description="Upload your first PDF resume above to preview it and publish it on your live portfolio."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-5">
            <CardHeader
              title={`Versions (${resumes.length})`}
              description="Click any version to preview or publish."
            />
            <div className="space-y-3">
              {resumes.map((r) => {
                const isSelected = r.id === selectedId;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`cursor-pointer rounded-xl border p-4 transition ${
                      isSelected
                        ? 'border-[#FF5A1F] bg-[#FF5A1F]/[0.04]'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate text-sm font-bold text-[#171717]">{r.title}</h4>
                          {r.version && <Badge variant="neutral">{r.version}</Badge>}
                          {r.published && (
                            <Badge variant="green">
                              <CheckCircle2 className="h-3 w-3" /> Published
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-neutral-500">
                          {formatFileSize(r.fileSize)} · {formatDateTime(r.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div
                      className="mt-3 flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!r.published && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={publishingId === r.id}
                          onClick={() => handlePublish(r)}
                        >
                          Publish
                        </Button>
                      )}
                      {r.fileUrl && (
                        <a
                          href={resolveMediaUrl(r.fileUrl) || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                        >
                          <Download className="h-3.5 w-3.5" /> Open
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
                        className="ml-auto rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        title="Delete version"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="xl:col-span-7">
            <CardHeader
              title="Embedded PDF Preview"
              description={selectedResume?.title || 'Select a version to preview'}
              actions={
                previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    Open in New Tab <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )
              }
            />
            {previewUrl ? (
              <iframe
                title={selectedResume?.title || 'Resume PDF Preview'}
                src={previewUrl}
                className="h-[540px] w-full rounded-xl border border-neutral-200 bg-neutral-100"
              />
            ) : (
              <div className="flex h-[320px] items-center justify-center rounded-xl border border-dashed border-neutral-200 text-sm text-neutral-400">
                Select a resume version to view preview.
              </div>
            )}
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume Version"
        message={`Delete "${deleteTarget?.title}"?${
          deleteTarget?.published
            ? ' Warning: this is currently the published public resume.'
            : ''
        }`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

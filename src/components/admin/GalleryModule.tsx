import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/utils';
import type { GalleryImage } from '@/types/portfolio';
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
  Modal,
  TextArea,
  TextInput,
  extractErrorMessage,
  useToast,
} from './ui';

export default function GalleryModule() {
  const toast = useToast();
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadCategory, setUploadCategory] = useState('');

  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [replacing, setReplacing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<GalleryImage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getGallery();
      setImages([...data].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load gallery.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleMultiUpload = async (files: File[]) => {
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) {
      toast.error('No valid images', 'Please select PNG, JPG, or WebP files.');
      return;
    }
    setUploading(true);
    const created: GalleryImage[] = [];
    let failedCount = 0;
    for (const file of valid) {
      try {
        const title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        const img = await adminApi.uploadGalleryImage(file, {
          title,
          category: uploadCategory.trim() || undefined,
        });
        created.push(img);
      } catch {
        failedCount += 1;
      }
    }
    if (created.length > 0) {
      setImages((prev) =>
        [...prev, ...created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
      );
      toast.success(
        `Uploaded ${created.length} image${created.length === 1 ? '' : 's'}`,
        failedCount > 0 ? `${failedCount} failed to upload.` : undefined,
      );
    } else {
      toast.error('Upload failed', 'Could not upload selected images.');
    }
    setUploading(false);
  };

  const openEdit = (img: GalleryImage) => {
    setEditing(img);
    setEditTitle(img.title ?? '');
    setEditDescription(img.description ?? '');
    setEditCategory(img.category ?? '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await adminApi.updateGalleryImage(editing.id, {
        title: editTitle.trim() || null,
        description: editDescription.trim() || null,
        category: editCategory.trim() || null,
        imageUrl: editing.imageUrl,
        displayOrder: editing.displayOrder,
      });
      setImages((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setEditing(null);
      toast.success('Gallery item updated');
    } catch (err) {
      toast.error('Update failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReplaceImage = async (files: File[]) => {
    if (!editing || !files[0]) return;
    setReplacing(true);
    try {
      // Upload new image preserving metadata, then remove old record so DB & storage stay clean
      const replacement = await adminApi.uploadGalleryImage(files[0], {
        title: editTitle.trim() || editing.title || undefined,
        description: editDescription.trim() || editing.description || undefined,
        category: editCategory.trim() || editing.category || undefined,
      });
      const updated = await adminApi.updateGalleryImage(replacement.id, {
        title: editTitle.trim() || null,
        description: editDescription.trim() || null,
        category: editCategory.trim() || null,
        imageUrl: replacement.imageUrl,
        displayOrder: editing.displayOrder,
      });
      await adminApi.deleteGalleryImage(editing.id);
      setImages((prev) =>
        prev
          .map((it) => (it.id === editing.id ? updated : it))
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
      );
      setEditing(updated);
      toast.success('Image replaced');
    } catch (err) {
      toast.error('Replace failed', extractErrorMessage(err));
    } finally {
      setReplacing(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const optimistic = reordered.map((img, i) => ({ ...img, displayOrder: i }));
    setImages(optimistic);
    try {
      await adminApi.reorderGallery(reordered.map((img, i) => ({ id: img.id, displayOrder: i })));
      toast.success('Gallery order saved');
    } catch (err) {
      toast.error('Reorder failed', extractErrorMessage(err));
      loadGallery();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteGalleryImage(deleteTarget.id);
      setImages((prev) => prev.filter((img) => img.id !== deleteTarget.id));
      toast.success('Image deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading gallery..." />;
  if (error) return <ErrorState message={error} onRetry={loadGallery} />;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Upload Photos"
          description="Select one or multiple images to add them to your portfolio gallery."
          actions={
            <div className="w-48">
              <TextInput
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                placeholder="Default category (optional)"
              />
            </div>
          }
        />
        <FileDropzone
          accept="image/*"
          multiple
          disabled={uploading}
          label={
            uploading
              ? 'Uploading images...'
              : 'Drop multiple images here or click to browse'
          }
          hint="JPG, PNG, WebP · max 10 MB per image"
          onFiles={handleMultiUpload}
        />
      </Card>

      {images.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="Gallery is empty"
          description="Upload event photos, workspace snapshots, or project visuals to display them publicly."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {images.map((img, idx) => (
            <Card key={img.id} className="overflow-hidden p-0 sm:p-0">
              <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                <img
                  src={resolveMediaUrl(img.imageUrl) || ''}
                  alt={img.title || 'Gallery image'}
                  className="h-full w-full object-cover"
                />
                {img.category && (
                  <div className="absolute left-2.5 top-2.5">
                    <Badge variant="dark" className="bg-black/75 backdrop-blur-sm">
                      {img.category}
                    </Badge>
                  </div>
                )}
              </div>
              <div className="p-4">
                <h4 className="truncate text-sm font-bold text-[#171717]">
                  {img.title || 'Untitled Image'}
                </h4>
                <p className="mt-0.5 line-clamp-2 min-h-[2rem] text-xs text-neutral-500">
                  {img.description || 'No description'}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(img)}
                      className="rounded-lg border border-neutral-200 p-1.5 text-neutral-700 transition hover:bg-[#111111] hover:text-white"
                      title="Edit / Replace"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(img)}
                      className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Gallery Image"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSaveEdit}>
              Save Details
            </Button>
          </>
        }
      >
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
              <img
                src={resolveMediaUrl(editing.imageUrl) || ''}
                alt={editing.title || 'Preview'}
                className="max-h-60 w-full object-contain"
              />
            </div>
            <FileDropzone
              accept="image/*"
              compact
              disabled={replacing}
              label={replacing ? 'Replacing image...' : 'Replace Image File'}
              onFiles={handleReplaceImage}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Title">
                <TextInput value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </Field>
              <Field label="Category">
                <TextInput
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  placeholder="Workspace, Events, Demo..."
                />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <TextArea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </Field>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Gallery Image"
        message={`Permanently delete "${deleteTarget?.title || 'this image'}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

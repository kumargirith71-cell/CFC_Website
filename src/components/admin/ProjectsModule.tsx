import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FolderKanban,
  Github,
  Images,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { parseStringList, resolveMediaUrl } from '@/lib/utils';
import type { Project, ProjectImage, ProjectPayload } from '@/types/portfolio';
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

interface ProjectFormState {
  title: string;
  shortDescription: string;
  fullDescription: string;
  technologies: string[];
  githubUrl: string;
  liveUrl: string;
  featured: boolean;
  published: boolean;
  displayOrder: number;
}

const EMPTY_FORM: ProjectFormState = {
  title: '',
  shortDescription: '',
  fullDescription: '',
  technologies: [],
  githubUrl: '',
  liveUrl: '',
  featured: false,
  published: true,
  displayOrder: 0,
};

export default function ProjectsModule() {
  const toast = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getProjects();
      const sorted = [...data].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      setProjects(sorted);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'published' && !p.published) return false;
      if (filter === 'draft' && p.published) return false;
      if (filter === 'featured' && !p.featured) return false;
      if (!q) return true;
      const tags = parseStringList(p.technologies).join(' ').toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        (p.shortDescription ?? '').toLowerCase().includes(q) ||
        tags.includes(q)
      );
    });
  }, [projects, search, filter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: projects.length,
    });
    setFormError(undefined);
    setModalOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setForm({
      title: project.title,
      shortDescription: project.shortDescription ?? '',
      fullDescription: project.fullDescription ?? '',
      technologies: parseStringList(project.technologies),
      githubUrl: project.githubUrl ?? '',
      liveUrl: project.liveUrl ?? '',
      featured: Boolean(project.featured),
      published: Boolean(project.published),
      displayOrder: project.displayOrder ?? 0,
    });
    setFormError(undefined);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Project title is required.');
      return;
    }
    setSaving(true);
    const payload: ProjectPayload = {
      title: form.title.trim(),
      shortDescription: form.shortDescription.trim() || null,
      fullDescription: form.fullDescription.trim() || null,
      technologies: form.technologies.join(', '),
      githubUrl: form.githubUrl.trim() || null,
      liveUrl: form.liveUrl.trim() || null,
      featured: form.featured,
      published: form.published,
      displayOrder: Number.isFinite(form.displayOrder) ? form.displayOrder : 0,
      thumbnailUrl: editing?.thumbnailUrl ?? null,
    };
    try {
      if (editing) {
        const updated = await adminApi.updateProject(editing.id, payload);
        setProjects((prev) =>
          prev
            .map((p) => (p.id === updated.id ? { ...p, ...updated } : p))
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(updated);
        toast.success('Project updated', `"${updated.title}" saved.`);
      } else {
        const created = await adminApi.createProject(payload);
        setProjects((prev) =>
          [...prev, created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(created);
        toast.success('Project created', 'You can now upload a thumbnail and screenshots.');
      }
    } catch (err) {
      toast.error('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (project: Project, field: 'featured' | 'published') => {
    const nextVal = !project[field];
    try {
      const updated = await adminApi.updateProject(project.id, {
        title: project.title,
        shortDescription: project.shortDescription,
        fullDescription: project.fullDescription,
        technologies: parseStringList(project.technologies).join(', '),
        thumbnailUrl: project.thumbnailUrl,
        githubUrl: project.githubUrl,
        liveUrl: project.liveUrl,
        featured: field === 'featured' ? nextVal : project.featured,
        published: field === 'published' ? nextVal : project.published,
        displayOrder: project.displayOrder,
      });
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, ...updated } : p)));
      toast.success(
        field === 'featured'
          ? nextVal
            ? 'Marked as featured'
            : 'Removed from featured'
          : nextVal
            ? 'Project published'
            : 'Moved to draft',
      );
    } catch (err) {
      toast.error('Update failed', extractErrorMessage(err));
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= projects.length) return;
    const reordered = [...projects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const items = reordered.map((p, idx) => ({ id: p.id, displayOrder: idx }));
    const optimistic = reordered.map((p, idx) => ({ ...p, displayOrder: idx }));
    setProjects(optimistic);
    setReordering(true);
    try {
      await adminApi.reorderProjects(items);
      toast.success('Project order updated');
    } catch (err) {
      toast.error('Reorder failed', extractErrorMessage(err));
      loadProjects();
    } finally {
      setReordering(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteProject(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success('Project deleted', `"${deleteTarget.title}" removed.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleThumbnailUpload = async (files: File[]) => {
    if (!editing || !files[0]) return;
    setUploadingThumb(true);
    try {
      const updated = await adminApi.uploadProjectThumbnail(editing.id, files[0]);
      setEditing(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      toast.success('Thumbnail uploaded');
    } catch (err) {
      toast.error('Thumbnail upload failed', extractErrorMessage(err));
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleGalleryUpload = async (files: File[]) => {
    if (!editing || files.length === 0) return;
    setUploadingGallery(true);
    try {
      const result = await adminApi.uploadProjectImages(editing.id, files);
      let nextImages: ProjectImage[] = editing.images || [];
      if (Array.isArray(result)) {
        nextImages = [...nextImages, ...result];
      } else if (result && Array.isArray(result.images)) {
        nextImages = result.images;
      } else {
        // Re-fetch project list to keep state exact
        const all = await adminApi.getProjects();
        const found = all.find((p) => p.id === editing.id);
        if (found) nextImages = found.images || [];
      }
      const updatedProject: Project = { ...editing, images: nextImages };
      setEditing(updatedProject);
      setProjects((prev) => prev.map((p) => (p.id === editing.id ? updatedProject : p)));
      toast.success('Screenshots uploaded', `${files.length} image(s) added.`);
    } catch (err) {
      toast.error('Gallery upload failed', extractErrorMessage(err));
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleDeleteScreenshot = async (imageId: number) => {
    if (!editing) return;
    try {
      await adminApi.deleteProjectImage(editing.id, imageId);
      const updatedImages = (editing.images || []).filter((img) => img.id !== imageId);
      const updatedProject: Project = { ...editing, images: updatedImages };
      setEditing(updatedProject);
      setProjects((prev) => prev.map((p) => (p.id === editing.id ? updatedProject : p)));
      toast.success('Screenshot removed');
    } catch (err) {
      toast.error('Failed to remove screenshot', extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingState label="Loading projects..." />;
  if (error) return <ErrorState message={error} onRetry={loadProjects} />;

  const isFiltering = Boolean(search.trim()) || filter !== 'all';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or tech stack..."
                className="pl-9"
              />
            </div>
            <SelectInput
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="sm:w-44"
            >
              <option value="all">All Projects ({projects.length})</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="featured">Featured</option>
            </SelectInput>
          </div>
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Project
          </Button>
        </div>
      </Card>

      {/* Projects List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}
          description={
            projects.length === 0
              ? 'Create your first portfolio project with technologies, links, thumbnail, and screenshots.'
              : 'Try adjusting your search query or status filter.'
          }
          action={
            projects.length === 0 ? (
              <Button variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Create First Project
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((project) => {
            const masterIndex = projects.findIndex((p) => p.id === project.id);
            const tags = parseStringList(project.technologies);
            const thumb = resolveMediaUrl(project.thumbnailUrl);

            return (
              <Card
                key={project.id}
                className="flex flex-col gap-4 p-4 transition hover:border-neutral-300 sm:flex-row sm:items-center sm:p-5"
              >
                {/* Thumbnail */}
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 sm:h-24 sm:w-36">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={project.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-neutral-300">
                      <FolderKanban className="h-6 w-6" />
                      <span className="font-mono text-[10px]">No cover</span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-[#171717]">{project.title}</h4>
                    <Badge variant={project.published ? 'green' : 'neutral'}>
                      {project.published ? 'Published' : 'Draft'}
                    </Badge>
                    {project.featured && (
                      <Badge variant="orange">
                        <Star className="h-3 w-3 fill-current" /> Featured
                      </Badge>
                    )}
                    {(project.images?.length ?? 0) > 0 && (
                      <Badge variant="neutral">
                        <Images className="h-3 w-3" /> {project.images?.length}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-neutral-500">
                    {project.shortDescription || project.fullDescription || 'No description yet.'}
                  </p>
                  {tags.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-end lg:flex-row">
                  <div className="flex items-center gap-1">
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#171717]"
                        title="Open GitHub"
                      >
                        <Github className="h-4 w-4" />
                      </a>
                    )}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#171717]"
                        title="Open Live Demo"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(project, 'featured')}
                      title={project.featured ? 'Unfeature' : 'Mark Featured'}
                      className={`rounded-lg border p-2 transition ${
                        project.featured
                          ? 'border-[#FF5A1F]/40 bg-[#FF5A1F]/10 text-[#FF5A1F]'
                          : 'border-neutral-200 text-neutral-400 hover:text-[#171717]'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${project.featured ? 'fill-current' : ''}`} />
                    </button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleFlag(project, 'published')}
                    >
                      {project.published ? 'Unpublish' : 'Publish'}
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    {!isFiltering && (
                      <>
                        <button
                          type="button"
                          disabled={reordering || masterIndex <= 0}
                          onClick={() => handleMove(masterIndex, -1)}
                          className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-35"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={reordering || masterIndex >= projects.length - 1}
                          onClick={() => handleMove(masterIndex, 1)}
                          className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-35"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(project)}
                      className="rounded-lg border border-neutral-200 p-2 text-neutral-700 transition hover:bg-[#111111] hover:text-white"
                      title="Edit project"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Delete project"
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
        title={editing ? `Edit Project — ${editing.title}` : 'Add New Project'}
        description="Save core details first, then upload thumbnail and screenshot gallery images."
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              {editing ? 'Save Changes' : 'Create Project'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Project Title" required error={formError} className="sm:col-span-2">
              <TextInput
                value={form.title}
                onChange={(e) => {
                  setForm((p) => ({ ...p, title: e.target.value }));
                  if (formError) setFormError(undefined);
                }}
                placeholder="Online Book Store"
              />
            </Field>
            <Field label="Short Description" className="sm:col-span-2">
              <TextArea
                rows={2}
                value={form.shortDescription}
                onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                placeholder="Concise summary displayed on the project card."
              />
            </Field>
            <Field label="Full Description" className="sm:col-span-2">
              <TextArea
                rows={4}
                value={form.fullDescription}
                onChange={(e) => setForm((p) => ({ ...p, fullDescription: e.target.value }))}
                placeholder="Architecture, features, challenges solved, and outcomes..."
              />
            </Field>
            <Field label="Technologies" hint="Press Enter or comma" className="sm:col-span-2">
              <TagChipInput
                value={form.technologies}
                onChange={(technologies) => setForm((p) => ({ ...p, technologies }))}
                placeholder="Java, Spring Boot, MySQL, React..."
              />
            </Field>
            <Field label="GitHub Repository URL">
              <TextInput
                value={form.githubUrl}
                onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
                placeholder="https://github.com/..."
              />
            </Field>
            <Field label="Live Demo URL">
              <TextInput
                value={form.liveUrl}
                onChange={(e) => setForm((p) => ({ ...p, liveUrl: e.target.value }))}
                placeholder="https://..."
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
            <div className="flex flex-col gap-2.5 pt-5">
              <ToggleSwitch
                checked={form.featured}
                onChange={(featured) => setForm((p) => ({ ...p, featured }))}
                label="Featured Project"
                description="Highlighted prominently in the Work section"
              />
              <ToggleSwitch
                checked={form.published}
                onChange={(published) => setForm((p) => ({ ...p, published }))}
                label="Published"
                description="Visible on the public portfolio"
              />
            </div>
          </div>

          {/* Media Upload Sections (available once project exists) */}
          {editing ? (
            <div className="grid grid-cols-1 gap-5 border-t border-neutral-200 pt-5 md:grid-cols-2">
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-[#171717]">Cover Thumbnail</h4>
                {editing.thumbnailUrl && (
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
                    <img
                      src={resolveMediaUrl(editing.thumbnailUrl) || ''}
                      alt="Project thumbnail"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}
                <FileDropzone
                  accept="image/*"
                  compact
                  disabled={uploadingThumb}
                  label={uploadingThumb ? 'Uploading thumbnail...' : 'Upload Thumbnail'}
                  hint="JPG, PNG, WebP · max 10 MB"
                  onFiles={handleThumbnailUpload}
                />
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold text-[#171717]">
                  Screenshots Gallery ({editing.images?.length || 0})
                </h4>
                <FileDropzone
                  accept="image/*"
                  multiple
                  compact
                  disabled={uploadingGallery}
                  label={uploadingGallery ? 'Uploading screenshots...' : 'Upload Screenshots'}
                  hint="Select one or multiple images"
                  onFiles={handleGalleryUpload}
                />
                {editing.images && editing.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {editing.images.map((img) => (
                      <div
                        key={img.id}
                        className="group relative aspect-video overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100"
                      >
                        <img
                          src={resolveMediaUrl(img.imageUrl) || ''}
                          alt={img.caption || 'Screenshot'}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteScreenshot(img.id)}
                          className="absolute right-1 top-1 rounded-md bg-black/70 p-1 text-white opacity-0 transition group-hover:opacity-100 hover:bg-red-600"
                          title="Delete screenshot"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 text-xs text-neutral-500">
              Click <strong>Create Project</strong> first to unlock cover thumbnail and multiple
              screenshot uploads.
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}" and its screenshots? This action cannot be undone.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

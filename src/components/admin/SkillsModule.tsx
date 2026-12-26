import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/utils';
import type { Skill, SkillCategory, SkillPayload } from '@/types/portfolio';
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
  SelectInput,
  TextInput,
  ToggleSwitch,
  extractErrorMessage,
  useToast,
} from './ui';

const CATEGORIES: SkillCategory[] = ['BACKEND', 'DATABASE', 'FRONTEND', 'DEVOPS', 'TOOLS'];

interface SkillFormState {
  name: string;
  category: SkillCategory;
  proficiency: number;
  iconKey: string;
  enabled: boolean;
  displayOrder: number;
}

const EMPTY_FORM: SkillFormState = {
  name: '',
  category: 'BACKEND',
  proficiency: 80,
  iconKey: '',
  enabled: true,
  displayOrder: 0,
};

export default function SkillsModule() {
  const toast = useToast();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<'ALL' | SkillCategory>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Skill | null>(null);
  const [form, setForm] = useState<SkillFormState>(EMPTY_FORM);
  const [nameError, setNameError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Skill | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getSkills();
      setSkills([...data].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load skills.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const grouped = useMemo(() => {
    const map: Record<string, Skill[]> = {};
    CATEGORIES.forEach((c) => {
      map[c] = [];
    });
    skills.forEach((skill) => {
      const cat = String(skill.category || 'TOOLS').toUpperCase();
      if (!map[cat]) map[cat] = [];
      map[cat].push(skill);
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    );
    return map;
  }, [skills]);

  const openCreate = (presetCategory?: SkillCategory) => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category: presetCategory || 'BACKEND',
      displayOrder: skills.length,
    });
    setNameError(undefined);
    setModalOpen(true);
  };

  const openEdit = (skill: Skill) => {
    const cat = CATEGORIES.includes(skill.category as SkillCategory)
      ? (skill.category as SkillCategory)
      : 'TOOLS';
    setEditing(skill);
    setForm({
      name: skill.name,
      category: cat,
      proficiency: typeof skill.proficiency === 'number' ? skill.proficiency : 75,
      iconKey: skill.iconKey ?? '',
      enabled: Boolean(skill.enabled),
      displayOrder: skill.displayOrder ?? 0,
    });
    setNameError(undefined);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setNameError('Skill name is required.');
      return;
    }
    setSaving(true);
    const payload: SkillPayload = {
      name: form.name.trim(),
      category: form.category,
      proficiency: Math.min(100, Math.max(0, Number(form.proficiency) || 0)),
      iconKey: form.iconKey.trim() || null,
      iconUrl: editing?.iconUrl ?? null,
      enabled: form.enabled,
      displayOrder: Number.isFinite(form.displayOrder) ? form.displayOrder : 0,
    };
    try {
      if (editing) {
        const updated = await adminApi.updateSkill(editing.id, payload);
        setSkills((prev) =>
          prev
            .map((s) => (s.id === updated.id ? updated : s))
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(updated);
        toast.success('Skill updated');
      } else {
        const created = await adminApi.createSkill(payload);
        setSkills((prev) =>
          [...prev, created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        );
        setEditing(created);
        toast.success('Skill added', `"${created.name}" added to ${created.category}.`);
      }
    } catch (err) {
      toast.error('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (skill: Skill) => {
    try {
      const updated = await adminApi.updateSkill(skill.id, {
        name: skill.name,
        category: skill.category,
        proficiency: skill.proficiency,
        iconUrl: skill.iconUrl,
        iconKey: skill.iconKey,
        enabled: !skill.enabled,
        displayOrder: skill.displayOrder,
      });
      setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      toast.success(updated.enabled ? 'Skill enabled' : 'Skill hidden');
    } catch (err) {
      toast.error('Toggle failed', extractErrorMessage(err));
    }
  };

  const handleMoveInCategory = async (category: string, index: number, direction: -1 | 1) => {
    const group = [...(grouped[category] || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= group.length) return;
    const [moved] = group.splice(index, 1);
    group.splice(targetIdx, 0, moved);

    // Rebuild global ordered list keeping category groups intact
    const nextAll: Skill[] = [];
    let orderCounter = 0;
    const payloadItems: { id: number; displayOrder: number }[] = [];

    const orderedKeys = [...CATEGORIES, ...Object.keys(grouped).filter((k) => !CATEGORIES.includes(k as SkillCategory))];
    orderedKeys.forEach((cat) => {
      const list = cat === category ? group : grouped[cat] || [];
      list.forEach((item) => {
        nextAll.push({ ...item, displayOrder: orderCounter });
        payloadItems.push({ id: item.id, displayOrder: orderCounter });
        orderCounter += 1;
      });
    });

    setSkills(nextAll);
    try {
      await adminApi.reorderSkills(payloadItems);
      toast.success('Skills reordered');
    } catch (err) {
      toast.error('Reorder failed', extractErrorMessage(err));
      loadSkills();
    }
  };

  const handleIconUpload = async (files: File[]) => {
    if (!editing || !files[0]) return;
    setUploadingIcon(true);
    try {
      const updated = await adminApi.uploadSkillIcon(editing.id, files[0]);
      setEditing(updated);
      setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      toast.success('Skill icon uploaded');
    } catch (err) {
      toast.error('Icon upload failed', extractErrorMessage(err));
    } finally {
      setUploadingIcon(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteSkill(deleteTarget.id);
      setSkills((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      toast.success('Skill deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading skills..." />;
  if (error) return <ErrorState message={error} onRetry={loadSkills} />;

  const visibleCategories = activeCat === 'ALL' ? CATEGORIES : [activeCat];

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  activeCat === cat
                    ? 'bg-[#111111] text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {cat === 'ALL' ? `All (${skills.length})` : `${cat} (${grouped[cat]?.length || 0})`}
              </button>
            ))}
          </div>
          <Button
            variant="primary"
            onClick={() => openCreate(activeCat === 'ALL' ? 'BACKEND' : activeCat)}
          >
            <Plus className="h-4 w-4" /> Add Skill
          </Button>
        </div>
      </Card>

      {skills.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No skills configured"
          description="Add technical skills grouped across Backend, Database, Frontend, DevOps, and Tools."
          action={
            <Button variant="primary" onClick={() => openCreate('BACKEND')}>
              <Plus className="h-4 w-4" /> Add First Skill
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {visibleCategories.map((cat) => {
            const list = grouped[cat] || [];
            return (
              <Card key={cat}>
                <CardHeader
                  title={cat}
                  description={`${list.length} skill${list.length === 1 ? '' : 's'} in this category`}
                  actions={
                    <Button variant="secondary" size="sm" onClick={() => openCreate(cat)}>
                      <Plus className="h-3.5 w-3.5" /> Add to {cat}
                    </Button>
                  }
                />
                {list.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-neutral-200 py-6 text-center text-xs text-neutral-400">
                    No skills in {cat} yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {list.map((skill, idx) => {
                      const icon = resolveMediaUrl(skill.iconUrl);
                      const pct =
                        typeof skill.proficiency === 'number' ? skill.proficiency : 0;
                      return (
                        <div
                          key={skill.id}
                          className="flex items-center gap-3 rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-3 transition hover:border-neutral-300 hover:bg-white"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white">
                            {icon ? (
                              <img
                                src={icon}
                                alt={skill.name}
                                className="h-6 w-6 object-contain"
                              />
                            ) : (
                              <span className="font-mono text-xs font-bold text-[#FF5A1F]">
                                {skill.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-bold text-[#171717]">
                                {skill.name}
                              </span>
                              <Badge variant={skill.enabled ? 'green' : 'neutral'}>
                                {skill.enabled ? 'On' : 'Hidden'}
                              </Badge>
                            </div>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200">
                                <div
                                  className="h-full rounded-full bg-[#FF5A1F]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="w-8 text-right font-mono text-[10px] text-neutral-500">
                                {pct}%
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <ToggleSwitch
                              checked={Boolean(skill.enabled)}
                              onChange={() => handleToggleEnabled(skill)}
                            />
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveInCategory(cat, idx, -1)}
                              className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#171717] disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === list.length - 1}
                              onClick={() => handleMoveInCategory(cat, idx, 1)}
                              className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#171717] disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(skill)}
                              className="rounded-lg p-1.5 text-neutral-600 transition hover:bg-[#111111] hover:text-white"
                              title="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(skill)}
                              className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Skill Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Skill — ${editing.name}` : 'Add New Skill'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              {editing ? 'Save Skill' : 'Create Skill'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Skill Name" required error={nameError}>
            <TextInput
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (nameError) setNameError(undefined);
              }}
              placeholder="Spring Boot"
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category">
              <SelectInput
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as SkillCategory }))
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Icon Key" hint="Optional slug">
              <TextInput
                value={form.iconKey}
                onChange={(e) => setForm((p) => ({ ...p, iconKey: e.target.value }))}
                placeholder="java / spring / docker"
              />
            </Field>
          </div>
          <Field label={`Proficiency (${form.proficiency}%)`}>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={form.proficiency}
              onChange={(e) => setForm((p) => ({ ...p, proficiency: Number(e.target.value) }))}
              className="w-full accent-[#FF5A1F]"
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Display Order">
              <TextInput
                type="number"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </Field>
            <div className="pt-5">
              <ToggleSwitch
                checked={form.enabled}
                onChange={(enabled) => setForm((p) => ({ ...p, enabled }))}
                label="Visible on site"
              />
            </div>
          </div>

          {editing ? (
            <div className="border-t border-neutral-200 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Custom Icon Upload
              </p>
              <div className="flex items-center gap-3">
                {editing.iconUrl && (
                  <img
                    src={resolveMediaUrl(editing.iconUrl) || ''}
                    alt={editing.name}
                    className="h-12 w-12 rounded-xl border border-neutral-200 bg-white object-contain p-1.5"
                  />
                )}
                <div className="flex-1">
                  <FileDropzone
                    accept="image/*,.svg"
                    compact
                    disabled={uploadingIcon}
                    label={uploadingIcon ? 'Uploading...' : 'Upload SVG/PNG icon'}
                    onFiles={handleIconUpload}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
              Save the skill first to upload a custom icon file.
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Skill"
        message={`Delete "${deleteTarget?.name}" from ${deleteTarget?.category}?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

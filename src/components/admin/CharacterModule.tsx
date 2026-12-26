import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Info,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { formatFileSize, resolveMediaUrl } from '@/lib/utils';
import type { CharacterModel, CharacterModelPayload } from '@/types/portfolio';
import {
  CharacterPreviewCanvas,
  DEFAULT_CHARACTER_CONFIG,
  type CharacterConfig,
} from '@/components/three';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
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

const MAX_GLB_BYTES = 50 * 1024 * 1024;

function toConfig(model?: CharacterModel | null): CharacterConfig {
  if (!model) return { ...DEFAULT_CHARACTER_CONFIG };
  return {
    id: model.id,
    name: model.name,
    modelUrl: resolveMediaUrl(model.modelUrl),
    scale: model.scale ?? DEFAULT_CHARACTER_CONFIG.scale,
    positionX: model.positionX ?? DEFAULT_CHARACTER_CONFIG.positionX,
    positionY: model.positionY ?? DEFAULT_CHARACTER_CONFIG.positionY,
    positionZ: model.positionZ ?? DEFAULT_CHARACTER_CONFIG.positionZ,
    rotationX: model.rotationX ?? DEFAULT_CHARACTER_CONFIG.rotationX,
    rotationY: model.rotationY ?? DEFAULT_CHARACTER_CONFIG.rotationY,
    rotationZ: model.rotationZ ?? DEFAULT_CHARACTER_CONFIG.rotationZ,
    cameraX: model.cameraX ?? DEFAULT_CHARACTER_CONFIG.cameraX,
    cameraY: model.cameraY ?? DEFAULT_CHARACTER_CONFIG.cameraY,
    cameraZ: model.cameraZ ?? DEFAULT_CHARACTER_CONFIG.cameraZ,
    enableIdleAnimation: Boolean(model.enableIdleAnimation),
    enableMouseParallax: Boolean(model.enableMouseParallax),
    enableScrollMotion: Boolean(model.enableScrollMotion),
    primaryColor: '#FF5A1F',
  };
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (next: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-semibold text-neutral-700">{label}</span>
        <span className="font-mono text-neutral-500">
          {value.toFixed(2)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#FF5A1F]"
      />
    </div>
  );
}

export default function CharacterModule() {
  const toast = useToast();
  const [models, setModels] = useState<CharacterModel[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<CharacterConfig>({ ...DEFAULT_CHARACTER_CONFIG });
  const [name, setName] = useState(DEFAULT_CHARACTER_CONFIG.name || 'Hero 3D Character');
  const [publishOnUpload, setPublishOnUpload] = useState(true);

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CharacterModel | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Clean up object URLs on change/unmount
  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const loadModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getCharacters();
      setModels(data);
      const active = data.find((m) => m.isPublished) || data[0] || null;
      if (active) {
        setSelectedId(active.id);
        setDraft(toConfig(active));
        setName(active.name);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load 3D character models.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedId) || null,
    [models, selectedId],
  );

  const selectVersion = (model: CharacterModel) => {
    setSelectedId(model.id);
    setDraft(toConfig(model));
    setName(model.name);
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setPendingFile(null);
    setFileError(null);
  };

  const handleFilePick = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setFileError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      setFileError('Only .glb or .gltf 3D model files are supported.');
      toast.error('Invalid 3D file', 'Choose a .glb or .gltf file.');
      return;
    }
    if (file.size > MAX_GLB_BYTES) {
      setFileError(`File exceeds 50 MB limit (${formatFileSize(file.size)}).`);
      toast.error('Model too large', 'Maximum allowed size is 50 MB.');
      return;
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    const objUrl = URL.createObjectURL(file);
    setPendingFile(file);
    setPreviewObjectUrl(objUrl);
    setName(file.name.replace(/\.(glb|gltf)$/i, '').replace(/[-_]+/g, ' '));
    toast.info('Live preview loaded', 'Inspect the model before uploading & saving.');
  };

  const clearPendingFile = () => {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(null);
    setPendingFile(null);
    setFileError(null);
    if (selectedModel) {
      setName(selectedModel.name);
    }
  };

  const buildPayload = (): CharacterModelPayload => ({
    name: name.trim() || 'Hero 3D Character',
    modelUrl: selectedModel?.modelUrl ?? null,
    isPublished: pendingFile ? publishOnUpload : Boolean(selectedModel?.isPublished),
    scale: draft.scale,
    positionX: draft.positionX,
    positionY: draft.positionY,
    positionZ: draft.positionZ,
    rotationX: draft.rotationX,
    rotationY: draft.rotationY,
    rotationZ: draft.rotationZ,
    cameraX: draft.cameraX,
    cameraY: draft.cameraY,
    cameraZ: draft.cameraZ,
    enableIdleAnimation: draft.enableIdleAnimation,
    enableMouseParallax: draft.enableMouseParallax,
    enableScrollMotion: draft.enableScrollMotion,
  });

  const handleUploadAndSave = async () => {
    if (!pendingFile) return;
    setSaving(true);
    try {
      const created = await adminApi.uploadCharacterModel(pendingFile, {
        ...buildPayload(),
        modelUrl: null,
        isPublished: publishOnUpload,
      });
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
      setPendingFile(null);
      await loadModels();
      setSelectedId(created.id);
      setDraft(toConfig(created));
      setName(created.name);
      toast.success(
        publishOnUpload ? '3D model uploaded & published' : '3D model uploaded as version',
      );
    } catch (err) {
      toast.error('Upload failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      if (selectedModel) {
        const updated = await adminApi.updateCharacter(selectedModel.id, buildPayload());
        setModels((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setDraft(toConfig(updated));
        toast.success('3D configuration saved', 'Hero camera & transforms updated.');
      } else {
        const created = await adminApi.uploadCharacterModel(null, {
          ...buildPayload(),
          isPublished: true,
        });
        setModels([created]);
        setSelectedId(created.id);
        setDraft(toConfig(created));
        toast.success('3D configuration created');
      }
    } catch (err) {
      toast.error('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (model: CharacterModel) => {
    setPublishingId(model.id);
    try {
      await adminApi.publishCharacter(model.id);
      setModels((prev) => prev.map((m) => ({ ...m, isPublished: m.id === model.id })));
      selectVersion({ ...model, isPublished: true });
      toast.success('Published 3D model', `"${model.name}" is now live in the Hero section.`);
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
      await adminApi.deleteCharacter(deleteTarget.id);
      const remaining = models.filter((m) => m.id !== deleteTarget.id);
      setModels(remaining);
      if (selectedId === deleteTarget.id) {
        const next = remaining.find((m) => m.isPublished) || remaining[0] || null;
        if (next) selectVersion(next);
        else {
          setSelectedId(null);
          setDraft({ ...DEFAULT_CHARACTER_CONFIG });
        }
      }
      toast.success('3D version deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const applyAutoFrameReset = () => {
    setDraft((prev) => ({
      ...prev,
      scale: 1,
      positionX: 0,
      positionY: -1.35,
      positionZ: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      cameraX: 0,
      cameraY: 0.35,
      cameraZ: 4.8,
    }));
    toast.info('Auto-Frame Reset applied', 'Centered for normalized Box3 portrait framing.');
  };

  const applyThreeQuarterPortrait = () => {
    setDraft((prev) => ({
      ...prev,
      scale: 1.05,
      positionX: 0,
      positionY: -1.35,
      positionZ: 0,
      rotationX: 0,
      rotationY: -0.32,
      rotationZ: 0,
      cameraX: 0,
      cameraY: 0.38,
      cameraZ: 4.4,
    }));
    toast.info('3/4 Hero Portrait preset applied', 'Save config to publish this angle live.');
  };

  const updateDraft = <K extends keyof CharacterConfig>(key: K, value: CharacterConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  if (loading) return <LoadingState label="Initializing 3D studio..." />;
  if (error) return <ErrorState message={error} onRetry={loadModels} />;

  return (
    <div className="space-y-6">
      {/* Studio Workspace: Canvas + Controls */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Preview Canvas */}
        <div className="space-y-4 xl:col-span-7">
          <div className="h-[460px] w-full sm:h-[520px]">
            <CharacterPreviewCanvas config={draft} previewFileUrl={previewObjectUrl} />
          </div>

          {/* Model File Dropzone */}
          <Card>
            <CardHeader
              title="Upload GLB / GLTF Model"
              description="Preview locally in the studio above BEFORE uploading to storage."
              actions={
                pendingFile && (
                  <Button variant="secondary" size="sm" onClick={clearPendingFile}>
                    Discard Preview
                  </Button>
                )
              }
            />
            <FileDropzone
              accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
              compact
              label={
                pendingFile
                  ? `Previewing: ${pendingFile.name} (${formatFileSize(pendingFile.size)})`
                  : 'Drop a .glb or .gltf character file here'
              }
              hint="Draco/standard GLB or GLTF · max 50 MB · +Y up, facing +Z"
              onFiles={handleFilePick}
            />
            {fileError && (
              <p className="mt-2 text-xs font-medium text-red-600">{fileError}</p>
            )}

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FF5A1F]/20 bg-[#FF5A1F]/[0.05] px-3 py-2.5 text-xs text-neutral-700">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
              <p className="leading-relaxed">
                Uploaded .glb models are automatically centered, normalized, and lit with
                skin-accurate portrait PBR lighting. Drag sliders to fine-tune.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Model / Preset Name">
                <TextInput
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Girith 3D Character v1"
                />
              </Field>
              <div className="flex items-end">
                <ToggleSwitch
                  checked={publishOnUpload}
                  onChange={setPublishOnUpload}
                  label="Publish on upload"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {pendingFile ? (
                <Button variant="primary" loading={saving} onClick={handleUploadAndSave}>
                  <Upload className="h-4 w-4" /> Upload & Save Model
                </Button>
              ) : (
                <Button variant="primary" loading={saving} onClick={handleSaveConfig}>
                  <Save className="h-4 w-4" /> Save Transform & Camera Config
                </Button>
              )}
            </div>
          </Card>
        </div>

        {/* Sliders & Toggles */}
        <Card className="xl:col-span-5">
          <CardHeader
            title="Stage Controls"
            description="Changes reflect live in the 3D viewport."
          />
          <div className="space-y-5">
            {/* One-Click Framing Presets */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={applyAutoFrameReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-[#171717] transition hover:border-neutral-300 hover:bg-neutral-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-neutral-500" />
                Auto-Frame Reset
              </button>
              <button
                type="button"
                onClick={applyThreeQuarterPortrait}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FF5A1F]/30 bg-[#FF5A1F]/10 px-3 py-2 text-xs font-semibold text-[#E94B0B] transition hover:bg-[#FF5A1F] hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                3/4 Hero Portrait
              </button>
            </div>
            {/* Scale */}
            <div className="space-y-3 rounded-xl bg-neutral-50 p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Scale
              </p>
              <SliderControl
                label="Uniform Scale"
                value={draft.scale}
                min={0.1}
                max={3.5}
                step={0.05}
                unit="×"
                onChange={(v) => updateDraft('scale', v)}
              />
            </div>

            {/* Position */}
            <div className="space-y-3 rounded-xl bg-neutral-50 p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Position (World Units)
              </p>
              <SliderControl
                label="Position X"
                value={draft.positionX}
                min={-3}
                max={3}
                step={0.05}
                onChange={(v) => updateDraft('positionX', v)}
              />
              <SliderControl
                label="Position Y"
                value={draft.positionY}
                min={-3.5}
                max={2.5}
                step={0.05}
                onChange={(v) => updateDraft('positionY', v)}
              />
              <SliderControl
                label="Position Z"
                value={draft.positionZ}
                min={-3}
                max={3}
                step={0.05}
                onChange={(v) => updateDraft('positionZ', v)}
              />
            </div>

            {/* Rotation (radians) */}
            <div className="space-y-3 rounded-xl bg-neutral-50 p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Rotation (Radians)
              </p>
              <SliderControl
                label="Rotation X"
                value={draft.rotationX}
                min={-3.14}
                max={3.14}
                step={0.05}
                unit=" rad"
                onChange={(v) => updateDraft('rotationX', v)}
              />
              <SliderControl
                label="Rotation Y"
                value={draft.rotationY}
                min={-3.14}
                max={3.14}
                step={0.05}
                unit=" rad"
                onChange={(v) => updateDraft('rotationY', v)}
              />
              <SliderControl
                label="Rotation Z"
                value={draft.rotationZ}
                min={-3.14}
                max={3.14}
                step={0.05}
                unit=" rad"
                onChange={(v) => updateDraft('rotationZ', v)}
              />
            </div>

            {/* Camera Position */}
            <div className="space-y-3 rounded-xl bg-neutral-50 p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Camera Position
              </p>
              <SliderControl
                label="Camera X"
                value={draft.cameraX}
                min={-5}
                max={5}
                step={0.05}
                onChange={(v) => updateDraft('cameraX', v)}
              />
              <SliderControl
                label="Camera Y"
                value={draft.cameraY}
                min={-2}
                max={4}
                step={0.05}
                onChange={(v) => updateDraft('cameraY', v)}
              />
              <SliderControl
                label="Camera Z (Distance)"
                value={draft.cameraZ}
                min={1.4}
                max={10}
                step={0.1}
                onChange={(v) => updateDraft('cameraZ', v)}
              />
            </div>

            {/* Motion Toggles */}
            <div className="space-y-2.5">
              <ToggleSwitch
                checked={draft.enableIdleAnimation}
                onChange={(v) => updateDraft('enableIdleAnimation', v)}
                label="Idle Animation"
                description="Plays embedded GLB idle clip or subtle breathing motion"
              />
              <ToggleSwitch
                checked={draft.enableMouseParallax}
                onChange={(v) => updateDraft('enableMouseParallax', v)}
                label="Mouse Parallax"
                description="Smoothly tracks pointer movement in Hero"
              />
              <ToggleSwitch
                checked={draft.enableScrollMotion}
                onChange={(v) => updateDraft('enableScrollMotion', v)}
                label="Scroll Motion"
                description="Subtle camera & rotation parallax during scroll"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Uploaded Model Versions History */}
      <Card>
        <CardHeader
          title={`Model Versions (${models.length})`}
          description="Publish or revert to any previously saved 3D stage or uploaded GLB model."
        />
        {models.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-200 py-8 text-center text-sm text-neutral-500">
            No saved model records yet. Click <strong>Save Transform & Camera Config</strong> or
            upload a GLB file.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {models.map((m) => {
              const isSelected = m.id === selectedId;
              return (
                <div
                  key={m.id}
                  onClick={() => selectVersion(m)}
                  className={`flex cursor-pointer flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                    isSelected
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/[0.04]'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Box className="h-4 w-4 text-[#FF5A1F]" />
                        <h4 className="text-sm font-bold text-[#171717]">{m.name}</h4>
                      </div>
                      {m.isPublished ? (
                        <Badge variant="green">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </Badge>
                      ) : (
                        <Badge variant="neutral">Version</Badge>
                      )}
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] text-neutral-500">
                      {m.modelUrl
                        ? `${m.fileName || 'Custom GLB'} · ${formatFileSize(m.fileSize)}`
                        : 'Procedural Stylized Stage (no GLB)'}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-neutral-400">
                      Updated {formatDateTime(m.updatedAt || m.createdAt)}
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-2 border-t border-neutral-100 pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!m.isPublished && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={publishingId === m.id}
                        onClick={() => handlePublish(m)}
                      >
                        Publish / Revert
                      </Button>
                    )}
                    {!m.isPublished && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        className="ml-auto rounded-lg border border-neutral-200 p-1.5 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        title="Delete inactive version"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {m.isPublished && (
                      <span className="text-[11px] font-medium text-emerald-700">
                        Currently live on hero
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete 3D Model Version"
        message={`Delete inactive 3D model version "${deleteTarget?.name}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

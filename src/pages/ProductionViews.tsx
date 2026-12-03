import React, { useState } from 'react';
import { Check, Film, Mic, Plus, Trash2, Upload } from 'lucide-react';
import {
  AUTHORIZED_CHANNEL,
  DEFAULT_VOICE_DIRECTION,
  EXPORT_PRESETS,
  type NavSectionId,
  VOICE_CANDIDATES,
} from '../../shared/constants/channel.ts';
import type { VideoFormat } from '../../shared/types/index.ts';
import { useNewsroom } from '../context/NewsroomContext.tsx';

export function ProductionViews({ section }: { section: NavSectionId }) {
  const {
    isAuthorizedOwner,
    projects,
    pronunciations,
    createProject,
    addPronunciation,
    deletePronunciation,
    validateUploadMetadata,
    setActiveSection,
  } = useNewsroom();

  // Upload Video state (Path A)
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadFormat, setUploadFormat] = useState<VideoFormat>('short');
  const [uploadValidation, setUploadValidation] = useState<{
    valid: boolean;
    lowMemAndroidWarning: string | null;
    recommendedPreset?: string;
    error?: string;
  } | null>(null);

  // Create New Video state (Path B)
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newFormat, setNewFormat] = useState<VideoFormat>('short');
  const [aiDisclosure, setAiDisclosure] = useState(false);

  // Voice Studio state
  const [selectedVoice, setSelectedVoice] = useState<string>('Charon');
  const [voiceDirection, setVoiceDirection] = useState<string>(DEFAULT_VOICE_DIRECTION);
  const [termInput, setTermInput] = useState('');
  const [phoneticInput, setPhoneticInput] = useState('');
  const [regionInput, setRegionInput] = useState('');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const res = await validateUploadMetadata({
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      format: uploadFormat,
    });
    setUploadValidation(res);
  };

  const handleSaveUploadProject = async () => {
    if (!selectedFile || !uploadValidation?.valid) return;
    const id = await createProject({
      title: selectedFile.name.replace(/\.[^.]+$/, ''),
      format: uploadFormat,
      workflowPath: 'improve_upload',
      topic: `Uploaded asset (${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB) — non-destructive working copy`,
      aiDisclosureRequired: false,
    });
    if (id) {
      setSelectedFile(null);
      setUploadValidation(null);
    }
  };

  const handleCreateNewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await createProject({
      title: newTitle,
      format: newFormat,
      workflowPath: 'create_new',
      topic: newTopic,
      aiDisclosureRequired: aiDisclosure,
    });
    if (id) {
      setNewTitle('');
      setNewTopic('');
    }
  };

  const handleAddPronunciation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termInput.trim() || !phoneticInput.trim()) return;
    await addPronunciation(termInput, phoneticInput, regionInput);
    setTermInput('');
    setPhoneticInput('');
    setRegionInput('');
  };

  if (section === 'upload-video') {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold">Path A — Upload & Improve Video</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Validate MP4, MOV, WebM, or audio files before creating a non-destructive editing project for {AUTHORIZED_CHANNEL.channelTitle}. Original files are never overwritten.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setUploadFormat('short')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium cursor-pointer ${
                uploadFormat === 'short'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              Shorts (9:16 · 1080x1920)
            </button>
            <button
              type="button"
              onClick={() => setUploadFormat('long_form')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium cursor-pointer ${
                uploadFormat === 'long_form'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              Long-Form (16:9 · 1920x1080)
            </button>
          </div>

          <label className="block border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
            <Upload className="w-6 h-6 mx-auto mb-2 text-slate-500" />
            <div className="text-sm font-medium">Select video or audio file (MP4, MOV, WebM, WAV, MP3)</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Max 2 GB · Android mobile-safe metadata validation runs before saving
            </div>
            <input
              type="file"
              accept="video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,audio/mp4,audio/aac"
              onChange={handleFileSelect}
              className="sr-only"
            />
          </label>

          {selectedFile && uploadValidation && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium truncate">{selectedFile.name}</span>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
              {uploadValidation.error && (
                <div className="text-xs text-red-700 dark:text-red-300">{uploadValidation.error}</div>
              )}
              {uploadValidation.lowMemAndroidWarning && (
                <div className="text-xs text-amber-800 dark:text-amber-300">
                  {uploadValidation.lowMemAndroidWarning}
                </div>
              )}
              {uploadValidation.valid && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    Validated · Preset: {uploadValidation.recommendedPreset}
                  </span>
                  <button
                    type="button"
                    disabled={!isAuthorizedOwner}
                    onClick={handleSaveUploadProject}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50 cursor-pointer"
                  >
                    Create Safe Working Project
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <ProjectListCard projects={projects.filter((p) => p.workflowPath === 'improve_upload')} title="Path A Working Projects" />
      </div>
    );
  }

  if (section === 'create-video') {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold">Path B — Create New Weather Video</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Start an evidence-based Natural American English weather documentary project locked to {AUTHORIZED_CHANNEL.channelHandle}.
            </p>
          </div>

          <form onSubmit={handleCreateNewProject} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Working Title
                </label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  maxLength={160}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Atmospheric River Rain Surge Across Coastal Oregon"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Target Format</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewFormat('short')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                      newFormat === 'short'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Short (9:16)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewFormat('long_form')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                      newFormat === 'long_form'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Long-Form (16:9)
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-topic" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Verified Meteorological Event & Region
              </label>
              <input
                id="proj-topic"
                type="text"
                maxLength={240}
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Location, official agency bulletin, and timeframe"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={aiDisclosure}
                onChange={(e) => setAiDisclosure(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Requires YouTube altered/synthetic content disclosure (illustrative scenes)</span>
            </label>

            <button
              type="submit"
              disabled={!isAuthorizedOwner}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save Project to Firestore</span>
            </button>
          </form>
        </section>

        <ProjectListCard projects={projects} title="All Saved Video Projects" />
      </div>
    );
  }

  if (section === 'voice-studio') {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold">Voice Studio — Presenter Consistency</h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Natural American English broadcast voice configuration. Gemini TTS synthesis activates in Phase 4 (configurable model ID, with owner-uploaded voice fallback).
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Active voice: {selectedVoice}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {VOICE_CANDIDATES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVoice(v.id)}
                className={`min-h-[56px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  selectedVoice === v.id
                    ? 'border-slate-900 dark:border-slate-100 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-sm">
                  <Mic className="w-4 h-4 shrink-0" />
                  <span>{v.id}</span>
                </div>
                <div className={`text-xs mt-1 ${selectedVoice === v.id ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                  {v.note}
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="voice-dir" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Broadcast Presenter Direction Prompt
            </label>
            <textarea
              id="voice-dir"
              rows={3}
              value={voiceDirection}
              onChange={(e) => setVoiceDirection(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm leading-relaxed"
            />
          </div>
        </section>

        {/* Pronunciation Dictionary persisted in Firestore */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Pronunciation Dictionary (Firestore)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ensure accurate American English pronunciation of global cities, basins, and meteorological terms.
            </p>
          </div>

          <form onSubmit={handleAddPronunciation} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              maxLength={80}
              value={termInput}
              onChange={(e) => setTermInput(e.target.value)}
              placeholder="Term (e.g., Gwadar)"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="text"
              required
              maxLength={120}
              value={phoneticInput}
              onChange={(e) => setPhoneticInput(e.target.value)}
              placeholder="Phonetic (gwah-dar)"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="text"
              maxLength={80}
              value={regionInput}
              onChange={(e) => setRegionInput(e.target.value)}
              placeholder="Region (Arabian Sea)"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              disabled={!isAuthorizedOwner}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              Add Entry
            </button>
          </form>

          {pronunciations.length === 0 ? (
            <div className="text-sm text-slate-500 dark:text-slate-400 py-3">
              No pronunciation rules saved yet. Add your first city or atmospheric term above.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pronunciations.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="text-sm">
                    <span className="font-semibold">{p.term}</span>
                    <span className="text-slate-400 mx-2">·</span>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{p.phonetic}</span>
                    {p.region && <span className="text-xs text-slate-500 ml-2">({p.region})</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void deletePronunciation(p.id)}
                    aria-label={`Remove ${p.term}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Video Editor & Staged Production Modules (Phases 3-6)
  const deviceMemoryGb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const phaseNotes: Record<string, { title: string; phase: string; desc: string }> = {
    'video-editor': {
      title: 'Professional Video Editor',
      phase: 'Phase 3 Production Pipeline',
      desc: 'Non-destructive multi-track timeline, trim/split, cut detection, lower thirds, safe-area guides, and FFmpeg.wasm preview/export presets.',
    },
    'audio-design': {
      title: 'Audio & Sound Design',
      phase: 'Phase 4 Production Pipeline',
      desc: 'Broadcast voice clarity, ducking, normalization, EQ, and licensed music/SFX tracking (YouTube Audio Library & owner-supplied tracks).',
    },
    'storyboard-graphics': {
      title: 'Storyboard & Weather Graphics',
      phase: 'Phase 5 Production Pipeline',
      desc: 'Scene-by-scene weather maps, location charts, and explicit observational vs illustrative visual labeling.',
    },
    'subtitles-studio': {
      title: 'Subtitles & Accessibility Studio',
      phase: 'Phase 3 Production Pipeline',
      desc: 'Verifiable spoken-word transcription, 9:16 & 16:9 safe-zone layout, and SRT/VTT/burned-in export.',
    },
    'thumbnail-studio': {
      title: 'Thumbnail & Branding Director',
      phase: 'Phase 6 Production Pipeline',
      desc: 'Honest, mobile-legible WeatherScope 24 thumbnails with zero false disaster imagery.',
    },
  };

  const info = phaseNotes[section] || phaseNotes['video-editor'];

  return (
    <div className="space-y-5">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-amber-700 dark:text-amber-400">{info.phase}</div>
            <h1 className="font-display text-xl sm:text-2xl font-bold mt-0.5">{info.title}</h1>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('upload-video')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Validate Source Media First
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{info.desc}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Film className="w-4 h-4" />
              <span>{EXPORT_PRESETS.SHORTS.label}</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Target: {EXPORT_PRESETS.SHORTS.targetResolution} · Preview: {EXPORT_PRESETS.SHORTS.previewResolution}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Film className="w-4 h-4" />
              <span>{EXPORT_PRESETS.LONG_FORM.label}</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Target: {EXPORT_PRESETS.LONG_FORM.targetResolution} · Preview: {EXPORT_PRESETS.LONG_FORM.previewResolution}
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
          Device browser RAM check:{' '}
          <span className="font-mono tabular-nums">
            {deviceMemoryGb ? `~${deviceMemoryGb} GB reported` : 'Not reported by browser'}
          </span>{' '}
          · Lightweight preview presets will be offered automatically for low-memory Android devices when Phase 3 FFmpeg.wasm activates.
        </div>
      </section>
    </div>
  );
}

function ProjectListCard({
  projects,
  title,
}: {
  projects: ReturnType<typeof useNewsroom>['projects'];
  title: string;
}) {
  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {projects.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No projects created in Firestore yet.</p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {projects.map((p) => (
            <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{p.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {p.format} · {p.workflowPath} · {p.status}
                </div>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">{p.id}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

import { useRef, useState } from 'react';
import { Check, Music, Play, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import type { AudioSettings, ProjectLanguage, ReelProject, VoicePreset } from '../types/studio';

interface VoiceLibraryPageProps {
  voices: VoicePreset[];
  musicTracks: string[];
  project: ReelProject | null;
  onUpdateAudio: (audio: AudioSettings) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function VoiceLibraryPage({
  voices,
  musicTracks,
  project,
  onUpdateAudio,
  onNotify,
}: VoiceLibraryPageProps) {
  const [langFilter, setLangFilter] = useState<'All' | ProjectLanguage>('All');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female'>('All');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const audio = project?.audio;

  const stopPreview = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const previewVoice = (voice: VoicePreset) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Browser speech synthesis is unavailable in this environment.', 'error');
      return;
    }
    stopPreview();
    const utter = new SpeechSynthesisUtterance(voice.sampleLine);
    utter.lang = voice.language === 'Hindi' ? 'hi-IN' : 'en-IN';
    utter.rate = audio && audio.voiceId === voice.id ? audio.speed : voice.defaultSpeed;
    utter.pitch = audio && audio.voiceId === voice.id ? audio.pitch : voice.defaultPitch;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(voice.id);
    window.speechSynthesis.speak(utter);
  };

  const filtered = voices.filter((v) => {
    if (langFilter !== 'All' && v.language !== langFilter) return false;
    if (genderFilter !== 'All' && v.gender !== genderFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">Voice &amp; Audio Studio</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Preview Hindi, English, and Hinglish voices using live browser synthesis while your external Neural TTS adapter is optional.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl border border-[#1F2A3E] bg-[#111827] p-1">
          {(['All', 'Hinglish', 'Hindi', 'English'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLangFilter(l)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                langFilter === l ? 'bg-[#00D4FF]/12 text-[#C084FC]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-xl border border-[#1F2A3E] bg-[#111827] p-1">
          {(['All', 'Male', 'Female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                genderFilter === g ? 'bg-[#00D4FF]/12 text-[#C084FC]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Voices Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-2">
          {filtered.map((voice) => {
            const isSelected = audio?.voiceId === voice.id;
            const isSpeaking = speakingId === voice.id;
            return (
              <div
                key={voice.id}
                className={`flex flex-col rounded-2xl border bg-[#080B14] p-5 transition-colors ${
                  isSelected ? 'border-[#A855F7]/55' : 'border-[#1F2A3E]'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>
                    {voice.language} · {voice.gender} · {voice.emotion}
                  </span>
                  {isSelected && <span className="font-medium text-[#C084FC]">Active</span>}
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[#F1F5F9]">{voice.name}</h3>
                <p className="mt-1 text-xs text-[#94A3B8]">{voice.style}</p>
                <p className="mt-3 rounded-xl bg-[#111827] px-3 py-2 text-xs italic leading-relaxed text-[#CBD5E1]">
                  “{voice.sampleLine}”
                </p>
                <div className="mt-auto flex items-center gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => (isSpeaking ? stopPreview() : previewVoice(voice))}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2B3A55] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
                  >
                    {isSpeaking ? <Square className="h-3.5 w-3.5 text-[#00D4FF]" /> : <Play className="h-3.5 w-3.5 text-[#00D4FF]" />}
                    {isSpeaking ? 'Stop' : 'Preview Voice'}
                  </button>
                  <button
                    type="button"
                    disabled={!project}
                    onClick={() => {
                      if (!project || !audio) return;
                      onUpdateAudio({
                        ...audio,
                        voiceId: voice.id,
                        voiceName: voice.name,
                        language: voice.language,
                        gender: voice.gender,
                        speed: voice.defaultSpeed,
                        pitch: voice.defaultPitch,
                        emotion: voice.emotion,
                      });
                      onNotify(`Assigned "${voice.name}" to ${project.name}.`);
                    }}
                    className={`ml-auto inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-[#00D4FF]/12 text-[#C084FC]'
                        : 'bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                    {isSelected ? 'Selected' : 'Use Voice'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Project Audio Controls */}
        <div className="space-y-5 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
              <Volume2 className="h-4 w-4 text-[#00D4FF]" />
              Active Project Audio
            </div>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {project ? project.name : 'Select a project to adjust voice & music'}
            </p>
          </div>

          {project && audio && (
            <>
              <div>
                <div className="flex justify-between text-xs text-[#CBD5E1]">
                  <span>Voice Speed</span>
                  <span className="font-mono tabular-nums">{audio.speed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.05}
                  value={audio.speed}
                  onChange={(e) => onUpdateAudio({ ...audio, speed: Number(e.target.value) })}
                  className="mt-1.5 w-full accent-[#00D4FF]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#CBD5E1]">
                  <span>Pitch</span>
                  <span className="font-mono tabular-nums">{audio.pitch.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.35}
                  step={0.05}
                  value={audio.pitch}
                  onChange={(e) => onUpdateAudio({ ...audio, pitch: Number(e.target.value) })}
                  className="mt-1.5 w-full accent-[#00D4FF]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">
                  <Music className="mr-1 inline h-3.5 w-3.5 text-[#00D4FF]" />
                  Background Music (Licensed / Built-in)
                </label>
                <select
                  value={audio.musicTrack}
                  onChange={(e) => onUpdateAudio({ ...audio, musicTrack: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                >
                  {musicTracks.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#CBD5E1]">
                  <span>Music Volume</span>
                  <span className="font-mono tabular-nums">{Math.round(audio.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.musicVolume}
                  onChange={(e) => onUpdateAudio({ ...audio, musicVolume: Number(e.target.value) })}
                  className="mt-1.5 w-full accent-[#00D4FF]"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-[#CBD5E1]">
                <span>Enable Sound Effects Cues</span>
                <input
                  type="checkbox"
                  checked={audio.sfxEnabled}
                  onChange={(e) => onUpdateAudio({ ...audio, sfxEnabled: e.target.checked })}
                  className="accent-[#00D4FF]"
                />
              </label>

              <div className="border-t border-[#1F2A3E] pt-4">
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    onUpdateAudio({ ...audio, customAudioName: f.name });
                    onNotify(`Attached audio file "${f.name}" to project.`);
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3A55] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Audio
                  </button>
                  {audio.customAudioName && (
                    <button
                      type="button"
                      onClick={() => onUpdateAudio({ ...audio, customAudioName: undefined })}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] px-3 py-2 text-xs text-[#FB7185] hover:border-[#F43F5E]/35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Audio
                    </button>
                  )}
                </div>
                {audio.customAudioName && (
                  <p className="mt-2 truncate text-xs text-[#C084FC]">Attached: {audio.customAudioName}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Subtitles,
  Video,
  Wand2,
} from 'lucide-react';
import type { CoverAndCaption, ExportedAsset, ReelProject } from '../types/studio';
import {
  buildScriptText,
  buildSrtContent,
  downloadBlobFile,
  recordReelToVideoBlob,
  renderCoverPngBlob,
} from '../utils/reelRenderer';

interface ExportsPageProps {
  project: ReelProject | null;
  exportsList: ExportedAsset[];
  onGenerateCoverAndCaption: () => Promise<void>;
  onUpdateCoverAndCaption: (data: CoverAndCaption) => void;
  onExportRecorded: (
    resolution: '1080x1920' | '1920x1080' | '1080x1080',
    fileName: string,
    format: 'MP4' | 'WEBM',
    duration: number
  ) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ExportsPage({
  project,
  exportsList,
  onGenerateCoverAndCaption,
  onUpdateCoverAndCaption,
  onExportRecorded,
  onNotify,
}: ExportsPageProps) {
  const [resolution, setResolution] = useState<'1080x1920' | '1920x1080' | '1080x1080'>(
    project?.aspectRatio === '16:9'
      ? '1920x1080'
      : project?.aspectRatio === '1:1'
      ? '1080x1080'
      : '1080x1920'
  );
  const [busyAi, setBusyAi] = useState(false);
  const [busyVideo, setBusyVideo] = useState(false);
  const [videoPct, setVideoPct] = useState(0);
  const [editingCover, setEditingCover] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDownloadVideo = async () => {
    if (!project) return;
    setBusyVideo(true);
    setVideoPct(0);
    try {
      const { blob, format } = await recordReelToVideoBlob(project, (pct) => setVideoPct(pct));
      const fileName = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${resolution}.${format.toLowerCase()}`;
      downloadBlobFile(blob, fileName);
      onExportRecorded(resolution, fileName, format, project.duration);
      onNotify(`Downloaded ${fileName}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setBusyVideo(false);
    }
  };

  const handleDownloadThumbnail = async () => {
    if (!project) return;
    try {
      const blob = await renderCoverPngBlob(project);
      downloadBlobFile(blob, `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-cover.png`);
      onNotify('Thumbnail cover downloaded as PNG.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Thumbnail render failed.', 'error');
    }
  };

  const handleDownloadSrt = () => {
    if (!project) return;
    const srt = buildSrtContent(project);
    downloadBlobFile(
      new Blob([srt], { type: 'text/plain;charset=utf-8' }),
      `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.srt`
    );
    onNotify('Subtitles (.srt) downloaded.');
  };

  const handleDownloadScript = () => {
    if (!project) return;
    const txt = buildScriptText(project);
    downloadBlobFile(
      new Blob([txt], { type: 'text/plain;charset=utf-8' }),
      `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-script.txt`
    );
    onNotify('Script (.txt) downloaded.');
  };

  const copyCaption = async () => {
    if (!project) return;
    const text = `${project.coverAndCaption.caption}\n\n${project.coverAndCaption.hashtags.join(' ')}\n\n${project.coverAndCaption.cta}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    onNotify('Caption and hashtags copied.');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">Export &amp; Packaging Studio</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Generate your cover copy, hashtags, and YouTube metadata, then download video, thumbnail, subtitles, and script files.
        </p>
      </div>

      {project && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cover & Caption Generator */}
          <section className="space-y-5 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#F1F5F9]">Cover &amp; Caption Generator</h2>
                <p className="text-xs text-[#94A3B8]">Active Project: {project.name}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyAi}
                  onClick={async () => {
                    setBusyAi(true);
                    try {
                      await onGenerateCoverAndCaption();
                    } finally {
                      setBusyAi(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00D4FF] px-3.5 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-50"
                >
                  {busyAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  Generate Caption &amp; Cover Copy
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCover(!editingCover)}
                  className="whitespace-nowrap rounded-lg border border-[#2B3A55] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
                >
                  {editingCover ? 'Done' : 'Edit Cover'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <div className="relative overflow-hidden rounded-xl border border-[#1F2A3E] bg-[#0D1322] aspect-[9/16]">
                  {project.coverAndCaption.coverImageUrl || project.thumbnailUrl ? (
                    <img loading="lazy" decoding="async"
                      src={project.coverAndCaption.coverImageUrl || project.thumbnailUrl}
                      alt="Reel cover art"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="font-mono text-[10px] font-semibold text-[#C084FC]">CHUSKIFY AI</p>
                    <p className="mt-1 text-sm font-extrabold leading-tight text-[#F1F5F9]">
                      {project.coverAndCaption.coverTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#00D4FF]">
                      {project.coverAndCaption.coverSubtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 sm:col-span-8">
                {editingCover ? (
                  <>
                    <input
                      type="text"
                      value={project.coverAndCaption.coverTitle}
                      onChange={(e) =>
                        onUpdateCoverAndCaption({
                          ...project.coverAndCaption,
                          coverTitle: e.target.value,
                        })
                      }
                      placeholder="Cover title"
                      className="w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={project.coverAndCaption.coverSubtitle}
                      onChange={(e) =>
                        onUpdateCoverAndCaption({
                          ...project.coverAndCaption,
                          coverSubtitle: e.target.value,
                        })
                      }
                      placeholder="Cover subtitle"
                      className="w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      value={project.coverAndCaption.caption}
                      onChange={(e) =>
                        onUpdateCoverAndCaption({
                          ...project.coverAndCaption,
                          caption: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={project.coverAndCaption.hashtags.join(' ')}
                      onChange={(e) =>
                        onUpdateCoverAndCaption({
                          ...project.coverAndCaption,
                          hashtags: e.target.value.split(/\s+/).filter(Boolean),
                        })
                      }
                      className="w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-xs text-[#C084FC] focus:border-[#00D4FF] focus:outline-none"
                    />
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-xs text-[#94A3B8]">Caption</p>
                      <p className="mt-1 text-sm leading-relaxed text-[#E8E8E8]">
                        {project.coverAndCaption.caption}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#94A3B8]">Hashtags</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#C084FC]">
                        {project.coverAndCaption.hashtags.join(' ')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#94A3B8]">YouTube Title</p>
                      <p className="mt-1 text-sm font-medium text-[#F1F5F9]">
                        {project.coverAndCaption.youtubeTitle}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#94A3B8]">YouTube Description</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                        {project.coverAndCaption.youtubeDescription}
                      </p>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={copyCaption}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3A55] bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy Caption'}
                </button>
              </div>
            </div>
          </section>

          {/* Export Downloads */}
          <section className="space-y-4 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6 lg:col-span-5">
            <div>
              <h2 className="text-base font-semibold text-[#F1F5F9]">Export Format</h2>
              <p className="text-xs text-[#94A3B8]">
                Browser Canvas/MediaRecorder capture produces a real playable video file immediately. Connect FFmpeg + Remotion in API Connections for server-side H.264 rendering.
              </p>
            </div>

            <div className="space-y-2">
              {(
                [
                  ['1080x1920', '1080 × 1920 · Reels / Shorts (9:16)'],
                  ['1920x1080', '1920 × 1080 · Landscape (16:9)'],
                  ['1080x1080', '1080 × 1080 · Square (1:1)'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setResolution(val)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                    resolution === val
                      ? 'border-[#00D4FF] bg-[#00D4FF]/12 text-[#C084FC]'
                      : 'border-[#1F2A3E] bg-[#111827] text-[#CBD5E1] hover:text-[#F1F5F9]'
                  }`}
                >
                  <span>{label}</span>
                  {resolution === val && <Check className="h-4 w-4 text-[#00D4FF]" />}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-[#1F2A3E] pt-4">
              <button
                type="button"
                disabled={busyVideo}
                onClick={handleDownloadVideo}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-50"
              >
                {busyVideo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
                {busyVideo ? `Rendering Video ${videoPct}%` : 'Download Video'}
              </button>
              <button
                type="button"
                onClick={handleDownloadThumbnail}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2B3A55] bg-[#111827] px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
              >
                <ImageIcon className="h-4 w-4 text-[#00D4FF]" />
                Download Thumbnail (.PNG)
              </button>
              <button
                type="button"
                onClick={handleDownloadSrt}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2B3A55] bg-[#111827] px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
              >
                <Subtitles className="h-4 w-4 text-[#00D4FF]" />
                Download Subtitles (.SRT)
              </button>
              <button
                type="button"
                onClick={handleDownloadScript}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2B3A55] bg-[#111827] px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
              >
                <FileText className="h-4 w-4 text-[#00D4FF]" />
                Download Script (.TXT)
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Exported Videos Archive */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-[#F1F5F9]">Exported Videos</h2>
        <div className="overflow-x-auto rounded-2xl border border-[#1F2A3E] bg-[#080B14]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#1F2A3E] bg-[#111827] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Resolution</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Exported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A3E]">
              {exportsList.map((item) => (
                <tr key={item.id} className="hover:bg-[#080B14]">
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-[#F1F5F9]">{item.projectName}</div>
                    <div className="text-xs text-[#94A3B8]">{item.notes}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#CBD5E1]">
                    {item.resolution}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#C084FC]">{item.format}</td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#CBD5E1]">
                    {item.duration}s
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-[#94A3B8]">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

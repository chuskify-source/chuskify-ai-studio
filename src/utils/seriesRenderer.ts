import type { CharacterProfile, DailySeries, SeriesEpisode, SeriesScene } from '../types/studio';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawSeriesEpisodeFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  series: DailySeries,
  episode: SeriesEpisode,
  scene: SeriesScene,
  hostChar: CharacterProfile | undefined,
  sceneProgress: number,
  globalProgress: number,
  hostImg?: HTMLImageElement | null
) {
  const t = Math.max(0, Math.min(1, sceneProgress));
  ctx.save();

  // 1. Reusable Room Backdrop (Teal & Purple or Obsidian)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  if (series.backgroundPreset === 'obsidian-gold') {
    bg.addColorStop(0, '#0a0a0a');
    bg.addColorStop(0.68, '#171308');
    bg.addColorStop(1, '#050505');
  } else {
    bg.addColorStop(0, '#06252B');
    bg.addColorStop(0.68, '#1A0E2E');
    bg.addColorStop(1, '#09090D');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid
  const pad = Math.round(width * 0.065);
  const grid = Math.round(width / 14);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= width; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height * 0.72);
  }
  for (let y = 0; y <= height * 0.72; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // 2. Fixed Studio Floor Plane with Perspective Lines
  const horizonY = Math.round(height * 0.70);
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  floorGrad.addColorStop(0, '#121216');
  floorGrad.addColorStop(1, '#050505');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width, horizonY);
  ctx.stroke();

  // Subtle perspective rays on floor
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    ctx.moveTo(width / 2 + i * (width * 0.08), horizonY);
    ctx.lineTo(width / 2 + i * (width * 0.32), height);
  }
  ctx.stroke();

  // 3. Top Progress Bar & Episode Counter (DAY XX/60)
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(pad, Math.round(height * 0.03), width - pad * 2, 4);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(
    pad,
    Math.round(height * 0.03),
    (width - pad * 2) * Math.max(0.03, Math.min(1, globalProgress)),
    4
  );

  const dayBadgeText = `DAY ${String(episode.dayNumber).padStart(2, '0')}/${String(series.totalDays).padStart(2, '0')}`;
  const headerY = Math.round(height * 0.068);
  ctx.fillStyle = 'rgba(5, 5, 5, 0.78)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 1.5;
  const pillW = Math.round(width * 0.38);
  const pillH = Math.round(height * 0.044);
  ctx.beginPath();
  ctx.roundRect(pad, headerY - pillH * 0.65, pillW, pillH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F2D98A';
  ctx.font = `700 ${Math.round(width * 0.039)}px "JetBrains Mono", monospace`;
  ctx.fillText(dayBadgeText, pad + 12, headerY + 4);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `600 ${Math.round(width * 0.025)}px "Plus Jakarta Sans", sans-serif`;
  const seriesShort = series.title.toUpperCase().slice(0, 18);
  const sw = ctx.measureText(seriesShort).width;
  ctx.fillText(seriesShort, width - pad - sw, headerY + 2);

  // 4. Dynamic Progress Board on Wall
  const boardX = pad;
  const boardY = Math.round(height * 0.13);
  const boardW = width - pad * 2;
  const boardItems = episode.boardSnapshot.slice(0, 3);
  const boardH = Math.round(height * 0.175);

  ctx.fillStyle = 'rgba(8, 12, 16, 0.86)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boardX, boardY, boardW, boardH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D4AF37';
  ctx.font = `700 ${Math.round(width * 0.026)}px "JetBrains Mono", monospace`;
  ctx.fillText('LIVE PROGRESS BOARD · REAL UPDATES', boardX + 14, boardY + 24);

  const rowStartY = boardY + 48;
  const rowGap = Math.round((boardH - 58) / Math.max(1, boardItems.length));
  boardItems.forEach((row, i) => {
    const ry = rowStartY + i * rowGap;
    ctx.fillStyle = '#B8B8B8';
    ctx.font = `500 ${Math.round(width * 0.03)}px "DM Sans", sans-serif`;
    ctx.fillText(row.label, boardX + 14, ry);

    const val = `${row.current} / ${row.target}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(width * 0.03)}px "JetBrains Mono", monospace`;
    const vw = ctx.measureText(val).width;
    ctx.fillText(val, boardX + boardW - 14 - vw, ry);

    if (i < boardItems.length - 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(boardX + 14, ry + 10);
      ctx.lineTo(boardX + boardW - 14, ry + 10);
      ctx.stroke();
    }
  });

  // 5. Floating Animated Graphic Bubble Overlay
  const bubbleFloat = Math.sin(t * Math.PI * 2) * 5;
  const overlayText = (scene.graphicOverlay || scene.title).toUpperCase().slice(0, 22);
  ctx.font = `800 ${Math.round(width * 0.036)}px "Plus Jakarta Sans", sans-serif`;
  const ow = Math.min(width - pad * 2, ctx.measureText(overlayText).width + 28);
  const ox = width - pad - ow;
  const oy = Math.round(height * 0.345 + bubbleFloat);
  ctx.fillStyle = 'rgba(212, 175, 55, 0.94)';
  ctx.beginPath();
  ctx.roundRect(ox, oy, ow, Math.round(height * 0.048), 999);
  ctx.fill();
  ctx.fillStyle = '#050505';
  ctx.fillText(overlayText, ox + 14, oy + Math.round(height * 0.031));

  // 6. Permanent Locked Cartoon Host Standing on Studio Floor
  const bob = Math.sin(t * Math.PI * 4) * 3.5;
  const charSize = Math.round(width * 0.48);
  const charX = Math.round((width - charSize) / 2);
  const charY = Math.round(horizonY - charSize * 0.92 + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.ellipse(width / 2, horizonY + 8, charSize * 0.34, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(charX, charY, charSize, charSize, 24);
  ctx.clip();
  if (hostImg && hostImg.complete && hostImg.naturalWidth > 0) {
    ctx.drawImage(hostImg, charX, charY, charSize, charSize);
  } else {
    ctx.fillStyle = '#171717';
    ctx.fillRect(charX, charY, charSize, charSize);
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.arc(width / 2, charY + charSize * 0.38, charSize * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(width / 2 - charSize * 0.28, charY + charSize * 0.6, charSize * 0.56, charSize * 0.35, 18);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(charX, charY, charSize, charSize, 24);
  ctx.stroke();

  // Small host gesture/expression cue tag
  ctx.fillStyle = 'rgba(242,217,138,0.88)';
  ctx.font = `500 ${Math.round(width * 0.024)}px "DM Sans", sans-serif`;
  const cue = `${hostChar?.name || series.hostCharacterName} · ${scene.expression}`;
  const cueW = ctx.measureText(cue).width;
  ctx.fillText(cue, (width - cueW) / 2, charY - 10);

  // 7. Highlighted Hindi/Hinglish Subtitle Box
  const subX = pad;
  const subY = Math.round(height * 0.728);
  const subW = width - pad * 2;
  const subH = Math.round(height * 0.19);
  ctx.fillStyle = 'rgba(6, 6, 8, 0.92)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(subX, subY, subW, subH, 14);
  ctx.fill();
  ctx.stroke();

  const fontSize = Math.max(13, Math.round(width * 0.04));
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const lines = wrapLines(ctx, scene.dialogue, subW - 28).slice(0, 4);
  const kwLower = scene.highlightedKeywords.map((k) => k.toLowerCase());

  lines.forEach((line, lineIdx) => {
    const words = line.split(' ');
    let cursorX = subX + 14;
    const ly = subY + 34 + lineIdx * (fontSize * 1.42);
    words.forEach((w) => {
      const clean = w.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, '');
      const isHighlight = kwLower.some((k) => k.split(/\s+/).includes(clean) && clean.length > 1);
      ctx.fillStyle = isHighlight ? '#F2D98A' : '#FFFFFF';
      ctx.fillText(w + ' ', cursorX, ly);
      cursorX += ctx.measureText(w + ' ').width;
    });
  });

  // 8. Footer Teaser Line
  ctx.fillStyle = '#A1A1A1';
  ctx.font = `500 ${Math.round(width * 0.025)}px "JetBrains Mono", monospace`;
  const footer = `EP ${String(episode.dayNumber).padStart(2, '0')} · ${scene.title.toUpperCase()}`;
  ctx.fillText(footer.slice(0, 32), pad, height - Math.round(height * 0.032));

  ctx.restore();
}

export function loadImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function recordSeriesEpisodeToVideoBlob(
  series: DailySeries,
  episode: SeriesEpisode,
  hostChar: CharacterProfile | undefined,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; format: 'MP4' | 'WEBM' }> {
  const width = 720;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  const hostImg = await loadImage(hostChar?.referenceImageUrl);
  const candidates = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'];
  const mime =
    typeof MediaRecorder !== 'undefined'
      ? candidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
      : '';
  if (!mime) throw new Error('Browser video capture unavailable.');

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const sceneDurs = episode.scenes.map((s) => Math.max(1.4, s.duration * 0.35));
  const totalMs = Math.max(2500, sceneDurs.reduce((a, b) => a + b, 0) * 1000);

  return new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Episode video export failed.'));
    recorder.onstop = () => {
      resolve({
        blob: new Blob(chunks, { type: mime }),
        format: mime.includes('mp4') ? 'MP4' : 'WEBM',
      });
    };
    recorder.start(100);
    const start = performance.now();
    const tick = () => {
      const elapsed = performance.now() - start;
      const g = Math.min(1, elapsed / totalMs);
      const sec = elapsed / 1000;
      let acc = 0;
      let sc = episode.scenes[0];
      let sp = 0;
      for (let i = 0; i < episode.scenes.length; i++) {
        const d = sceneDurs[i];
        if (sec <= acc + d || i === episode.scenes.length - 1) {
          sc = episode.scenes[i];
          sp = Math.min(1, (sec - acc) / d);
          break;
        }
        acc += d;
      }
      if (sc) {
        drawSeriesEpisodeFrame(ctx, width, height, series, episode, sc, hostChar, sp, g, hostImg);
      }
      onProgress?.(Math.round(g * 100));
      if (elapsed < totalMs) requestAnimationFrame(tick);
      else setTimeout(() => recorder.stop(), 150);
    };
    requestAnimationFrame(tick);
  });
}

import type { AspectRatio, BackgroundPreset, ReelProject, SceneItem } from '../types/studio';

const BG_PALETTES: Record<BackgroundPreset, { top: string; bottom: string; grid: string; accent: string }> = {
  'security-green-grid': {
    top: '#06261D',
    bottom: '#0A1C16',
    grid: 'rgba(52, 211, 153, 0.14)',
    accent: '#34D399',
  },
  'auth-purple-grid': {
    top: '#1C0D36',
    bottom: '#0F0820',
    grid: 'rgba(167, 139, 250, 0.14)',
    accent: '#A78BFA',
  },
  'alert-red-grid': {
    top: '#2B0B11',
    bottom: '#14060A',
    grid: 'rgba(248, 113, 113, 0.14)',
    accent: '#F2D98A',
  },
  'teal-purple-grid': {
    top: '#06252B',
    bottom: '#1A0E2E',
    grid: 'rgba(212, 175, 55, 0.11)',
    accent: '#D4AF37',
  },
  'obsidian-gold': {
    top: '#0A0A0A',
    bottom: '#171308',
    grid: 'rgba(212, 175, 55, 0.12)',
    accent: '#F2D98A',
  },
  'mumbai-night': {
    top: '#081826',
    bottom: '#1E1133',
    grid: 'rgba(116, 200, 224, 0.10)',
    accent: '#F2D98A',
  },
  'chai-stall': {
    top: '#112529',
    bottom: '#2B1810',
    grid: 'rgba(242, 217, 138, 0.10)',
    accent: '#D4AF37',
  },
  'neon-terminal': {
    top: '#160B2B',
    bottom: '#062229',
    grid: 'rgba(175, 135, 255, 0.11)',
    accent: '#F2D98A',
  },
  'courtroom-grid': {
    top: '#141720',
    bottom: '#0A0F14',
    grid: 'rgba(212, 175, 55, 0.09)',
    accent: '#D4AF37',
  },
  custom: {
    top: '#06252B',
    bottom: '#1A0E2E',
    grid: 'rgba(212, 175, 55, 0.11)',
    accent: '#D4AF37',
  },
};

export function getCanvasDimensions(ratio: AspectRatio, scale: 'preview' | 'export' = 'preview') {
  if (scale === 'export') {
    if (ratio === '16:9') return { width: 1280, height: 720 };
    if (ratio === '1:1') return { width: 960, height: 960 };
    return { width: 720, height: 1280 };
  }
  if (ratio === '16:9') return { width: 640, height: 360 };
  if (ratio === '1:1') return { width: 480, height: 480 };
  return { width: 405, height: 720 };
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawChuskifySceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: SceneItem,
  project: ReelProject,
  sceneProgress: number, // 0..1 within current scene
  globalProgress: number, // 0..1 across entire reel
  imageCache?: Map<string, HTMLImageElement>,
  showSubtitles = true,
  customSubtitleText?: string
) {
  const pal = BG_PALETTES[scene.backgroundPreset] ?? BG_PALETTES['teal-purple-grid'];
  const clamped = Math.max(0, Math.min(1, sceneProgress));

  ctx.save();

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(1, pal.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Animated blueprint grid
  const gridSize = Math.max(22, Math.round(width / 16));
  const offset = (clamped * gridSize * 0.6) % gridSize;
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -gridSize + offset; x < width + gridSize; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = -gridSize + offset; y < height + gridSize; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Subtle corner framing glow
  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    width * 0.05,
    width * 0.5,
    height * 0.42,
    Math.max(width, height) * 0.65
  );
  glow.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 3. Top progress indicator bar
  const pad = Math.round(width * 0.06);
  const barY = Math.round(height * 0.04);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(pad, barY, width - pad * 2, 4);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(pad, barY, (width - pad * 2) * Math.max(0.02, Math.min(1, globalProgress)), 4);

  // Scene label & ratio header
  ctx.fillStyle = 'rgba(242, 217, 138, 0.9)';
  ctx.font = `600 ${Math.round(width * 0.026)}px "JetBrains Mono", monospace`;
  ctx.fillText(`SCENE ${String(scene.order).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`, pad, barY + Math.round(height * 0.036));

  // Brand tag top-right
  const brandLabel = 'CHUSKIFY STUDIO';
  const brandWidth = ctx.measureText(brandLabel).width;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(brandLabel, width - pad - brandWidth, barY + Math.round(height * 0.036));

  // 4. Kinetic heading
  const headingText = (scene.captionOverlay || scene.title).toUpperCase();
  const headingY = Math.round(height * 0.13);
  const slideOffset = Math.max(0, 1 - Math.min(1, clamped * 4)) * 18;
  ctx.save();
  ctx.translate(0, -slideOffset);
  ctx.globalAlpha = Math.min(1, clamped * 5 + 0.3);
  ctx.fillStyle = '#FFFFFF';
  const headingSize = Math.round(width * (width > height ? 0.044 : 0.066));
  ctx.font = `800 ${headingSize}px "Plus Jakarta Sans", sans-serif`;
  const headingLines = wrapText(ctx, headingText, width - pad * 2).slice(0, 2);
  headingLines.forEach((line, i) => {
    ctx.fillText(line, pad, headingY + i * (headingSize * 1.12));
  });
  ctx.restore();

  // 5. Center artwork frame (with transition motion)
  const artTop = Math.round(height * (width > height ? 0.25 : 0.24));
  const artHeight = Math.round(height * (width > height ? 0.44 : 0.44));
  const artWidth = width - pad * 2;

  ctx.save();
  // Round clip
  const radius = 14;
  ctx.beginPath();
  ctx.roundRect(pad, artTop, artWidth, artHeight, radius);
  ctx.clip();

  // Apply transition transform
  const cx = pad + artWidth / 2;
  const cy = artTop + artHeight / 2;
  let zoom = 1.0 + clamped * 0.06;
  let tx = 0;
  if (scene.transition === 'zoom') zoom = 1.0 + Math.sin(clamped * Math.PI * 0.5) * 0.08;
  if (scene.transition === 'slide') tx = Math.max(0, 1 - clamped * 5) * 40;
  ctx.translate(cx + tx, cy);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);

  const useInfographicMode =
    project.style === 'Chuskify Hybrid Infographic' ||
    Boolean(scene.infographicWidget) ||
    Boolean(scene.infographicItems && scene.infographicItems.length > 0);

  const img = scene.previewImageUrl && imageCache?.get(scene.previewImageUrl);
  if (useInfographicMode) {
    // Rich dark glass backing inside the stage frame
    ctx.fillStyle = 'rgba(5, 8, 12, 0.42)';
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    const isWide = artWidth > artHeight;
    const bounce = Math.sin(clamped * Math.PI * 6) * 4;
    const mascotX = isWide ? pad + artWidth * 0.19 : pad + artWidth * 0.24;
    const mascotY = artTop + artHeight * (isWide ? 0.56 : 0.72) + bounce * 0.55;
    const scale = Math.min(artWidth, artHeight) * 0.0048;

    // 1. Animated Orange Cartoon Mascot (left/lower-left)
    if (scene.mascotEnabled !== false) {
      ctx.save();
      ctx.translate(mascotX, mascotY);
      ctx.scale(scale, scale);

      // Floor shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 74, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs walking gently
      const legSwing = Math.sin(clamped * Math.PI * 8) * 6;
      ctx.strokeStyle = '#C2410C';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, 34);
      ctx.lineTo(-14 - legSwing, 68);
      ctx.moveTo(12, 34);
      ctx.lineTo(14 + legSwing, 68);
      ctx.stroke();

      // Waving arm pointing at infographic cards
      const armWave = Math.sin(clamped * Math.PI * 6) * 14;
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(22, 8);
      ctx.lineTo(48, -16 - armWave * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.lineTo(-42, 24 + armWave * 0.25);
      ctx.stroke();

      // Body
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-24, -4, 48, 44, 16);
      ctx.fill();
      ctx.stroke();

      // Gold badge dot on chest
      ctx.fillStyle = '#F2D98A';
      ctx.beginPath();
      ctx.arc(0, 16, 6, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(0, -28, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes (blinking occasionally)
      const blink = Math.sin(clamped * Math.PI * 5) > 0.94;
      ctx.fillStyle = '#111111';
      if (blink) {
        ctx.fillRect(-13, -32, 8, 2.5);
        ctx.fillRect(5, -32, 8, 2.5);
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-9, -32, 6, 0, Math.PI * 2);
        ctx.arc(9, -32, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.arc(-7, -32, 3, 0, Math.PI * 2);
        ctx.arc(11, -32, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smile
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -20, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    }

    // 2. Animated UI Card / Diagram Header
    const panelX = isWide ? pad + artWidth * 0.36 : pad + 18;
    const panelY = artTop + 18;
    const panelW = isWide ? artWidth * 0.6 : artWidth - 36;
    const widgetType = scene.infographicWidget || 'security';
    const items =
      scene.infographicItems && scene.infographicItems.length > 0
        ? scene.infographicItems
        : [scene.title, scene.backgroundLabel, 'Animated UI', 'Live Voiceover'];

    // Mini window frame at top of infographic zone
    const cardH = Math.round(artHeight * (isWide ? 0.28 : 0.22));
    ctx.fillStyle = 'rgba(15, 18, 24, 0.9)';
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    // Window dots
    const dotColors = ['#F87171', '#FBBF24', '#34D399'];
    dotColors.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(panelX + 14 + idx * 12, panelY + 13, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    const widgetTitles: Record<string, string> = {
      security: 'SECURITY SHIELD · ACTIVE',
      auth: 'LOGIN / ACCESS CONTROL',
      backend: 'SERVER & DATABASE CLUSTER',
      uiux: 'COMMAND PALETTE · ⌘K',
      reveal: 'PRODUCTION READY ✓',
      'chai-prep': 'CHAI PREP PIPELINE',
      orders: 'LIVE ORDER DATABASE',
      voting: 'AUDIENCE VOTING POLL',
      website: 'CHUSKIFY WEBSITE UI',
    };
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(10, Math.round(width * 0.025))}px "JetBrains Mono", monospace`;
    ctx.fillText(widgetTitles[widgetType] || 'ANIMATED SYSTEM', panelX + 54, panelY + 17);

    // Animated progress/signal bars inside card
    const bars = 6;
    const barGap = 8;
    const barStartX = panelX + 14;
    const barAreaW = panelW - 28;
    const barW = Math.max(8, (barAreaW - barGap * (bars - 1)) / bars);
    for (let i = 0; i < bars; i++) {
      const wave = 0.28 + 0.62 * Math.abs(Math.sin(clamped * Math.PI * 4 + i * 0.7));
      const bh = Math.max(6, (cardH - 36) * wave);
      ctx.fillStyle = i % 2 === 0 ? pal.accent : '#F2D98A';
      ctx.beginPath();
      ctx.roundRect(barStartX + i * (barW + barGap), panelY + cardH - 10 - bh, barW, bh, 4);
      ctx.fill();
    }

    // 3. Cascading animated topic badges/chips
    const cols = isWide ? 3 : 2;
    const chipStartY = panelY + cardH + 14;
    const chipGapX = 8;
    const chipGapY = 8;
    const chipW = (panelW - chipGapX * (cols - 1)) / cols;
    const chipH = Math.max(26, Math.round(artHeight * (isWide ? 0.13 : 0.088)));
    const visibleItems = items.slice(0, isWide ? 9 : 8);

    visibleItems.forEach((label, idx) => {
      const revealAt = (idx / Math.max(1, visibleItems.length)) * 0.55;
      const alpha = Math.max(0.18, Math.min(1, (clamped - revealAt) * 5 + 0.35));
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = panelX + col * (chipW + chipGapX);
      const y = chipStartY + row * (chipH + chipGapY);
      if (y + chipH > artTop + artHeight - 10) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(10, 12, 16, 0.88)';
      ctx.strokeStyle = idx === visibleItems.length - 1 ? '#F2D98A' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(x, y, chipW, chipH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(x + 11, y + chipH / 2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${Math.max(9, Math.round(width * (isWide ? 0.017 : 0.025)))}px "DM Sans", sans-serif`;
      const trimmed = label.length > 18 ? `${label.slice(0, 17)}…` : label;
      ctx.fillText(trimmed, x + 20, y + chipH / 2 + 4);
      ctx.restore();
    });
  } else if (img && img.complete && img.naturalWidth > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = artWidth / artHeight;
    let dw = artWidth;
    let dh = artHeight;
    let dx = pad;
    let dy = artTop;
    if (imgRatio > boxRatio) {
      dh = artHeight;
      dw = dh * imgRatio;
      dx = pad - (dw - artWidth) / 2;
    } else {
      dw = artWidth;
      dh = dw / imgRatio;
      dy = artTop - (dh - artHeight) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    // Measured scrim
    const scrim = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight);
    scrim.addColorStop(0, 'rgba(5,5,5,0.12)');
    scrim.addColorStop(1, 'rgba(5,5,5,0.55)');
    ctx.fillStyle = scrim;
    ctx.fillRect(pad, artTop, artWidth, artHeight);
  } else {
    // Stylized Chuskify Vector Character Stand-in
    ctx.fillStyle = 'rgba(5, 5, 5, 0.32)';
    ctx.fillRect(pad, artTop, artWidth, artHeight);
    const pulse = Math.sin(clamped * Math.PI * 4) * 5;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 10 + pulse * 0.4, Math.min(artWidth, artHeight) * 0.24, 0, Math.PI * 2);
    ctx.stroke();

    // Stylized silhouette head + shoulders
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.arc(cx, cy - 18 + pulse * 0.4, Math.min(artWidth, artHeight) * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - artWidth * 0.14, cy + 12 + pulse * 0.4, artWidth * 0.28, artHeight * 0.22, 24);
    ctx.fill();

    ctx.fillStyle = '#F2D98A';
    ctx.font = `600 ${Math.round(width * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    const charLabel = scene.characterName || 'Studio Character';
    const cw = ctx.measureText(charLabel).width;
    ctx.fillText(charLabel, cx - cw / 2, artTop + artHeight - 18);
  }

  // Optional Chuskify ending emblem
  if (scene.hasCustomLogo && clamped > 0.35) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (clamped - 0.35) * 3);
    const badgeW = Math.round(width * 0.34);
    const badgeH = Math.round(height * 0.048);
    ctx.fillStyle = 'rgba(5, 5, 5, 0.85)';
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pad + artWidth - badgeW - 12, artTop + 12, badgeW, badgeH, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2D98A';
    ctx.font = `700 ${Math.round(width * 0.024)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('CHUSKIFY AI', pad + artWidth - badgeW, artTop + 12 + badgeH * 0.64);
    ctx.restore();
  }

  ctx.restore();

  // Thin gold hairline border around frame
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pad, artTop, artWidth, artHeight, radius);
  ctx.stroke();

  // 6. Terminal-style dialogue caption box with typewriter animation
  if (showSubtitles) {
    const boxTop = artTop + artHeight + Math.round(height * 0.035);
    const boxHeight = Math.round(height - boxTop - height * 0.055);
    ctx.fillStyle = 'rgba(8, 10, 12, 0.90)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(pad, boxTop, artWidth, Math.max(72, boxHeight), 12);
    ctx.fill();
    ctx.stroke();

    // Terminal header dots + speaker name
    const dotY = boxTop + 16;
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.arc(pad + 14, dotY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(242,217,138,0.85)';
    ctx.font = `600 ${Math.max(10, Math.round(width * 0.024))}px "JetBrains Mono", monospace`;
    ctx.fillText(`> ${scene.characterName.toUpperCase()}`, pad + 26, dotY + 4);

    // Typewriter text slice
    const fullText = customSubtitleText || scene.dialogue || scene.voiceover || scene.title;
    const revealedChars = Math.max(
      4,
      Math.floor(fullText.length * Math.min(1, clamped * 1.45 + 0.1))
    );
    const shownText = fullText.slice(0, revealedChars);
    const fontSize = Math.max(12, Math.round(width * (width > height ? 0.026 : 0.036)));
    ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#FFFFFF';
    const textLines = wrapText(ctx, shownText, artWidth - 28).slice(0, 4);
    textLines.forEach((line, idx) => {
      const suffix = idx === textLines.length - 1 && Math.floor(clamped * 10) % 2 === 0 ? '▍' : '';
      ctx.fillText(line + suffix, pad + 14, boxTop + 44 + idx * (fontSize * 1.38));
    });
  }

  ctx.restore();
}

export function preloadSceneImages(scenes: SceneItem[]): Promise<Map<string, HTMLImageElement>> {
  const cache = new Map<string, HTMLImageElement>();
  const urls = Array.from(new Set(scenes.map((s) => s.previewImageUrl).filter(Boolean))) as string[];
  return Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            cache.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  ).then(() => cache);
}

export function buildSrtContent(project: ReelProject): string {
  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.round((secs - Math.floor(secs)) * 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  };

  let cursor = 0;
  return project.scenes
    .map((scene, idx) => {
      const dur = Math.max(1, (scene.trimEnd || scene.duration) - (scene.trimStart || 0));
      const start = cursor;
      const end = cursor + dur;
      cursor = end;
      const cue = project.subtitles.find((c) => c.sceneId === scene.id)?.text || scene.dialogue || scene.voiceover;
      return `${idx + 1}\n${formatTime(start)} --> ${formatTime(end)}\n${cue}\n`;
    })
    .join('\n');
}

export function buildScriptText(project: ReelProject): string {
  return [
    `CHUSKIFY AI STUDIO — SCRIPT EXPORT`,
    `Project: ${project.name}`,
    `Language: ${project.language} | Style: ${project.style} | Tone: ${project.tone} | Duration: ${project.duration}s`,
    ``,
    `OPENING HOOK:\n${project.script.openingHook}`,
    ``,
    `NARRATION:\n${project.script.narration}`,
    ``,
    `CHARACTER DIALOGUE:\n${project.script.characterDialogue}`,
    ``,
    `SCENE DESCRIPTIONS:\n${project.script.sceneDescriptions}`,
    ``,
    `VISUAL INSTRUCTIONS:\n${project.script.visualInstructions}`,
    ``,
    `SOUND EFFECTS:\n${project.script.soundEffects}`,
    ``,
    `MUSIC DIRECTION:\n${project.script.musicDirection}`,
    ``,
    `ENDING CTA:\n${project.script.endingCta}`,
  ].join('\n');
}

export function downloadBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function recordReelToVideoBlob(
  project: ReelProject,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; format: 'MP4' | 'WEBM' }> {
  const dims = getCanvasDimensions(project.aspectRatio, 'export');
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const imageCache = await preloadSceneImages(project.scenes);
  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const chosenMime =
    typeof MediaRecorder !== 'undefined'
      ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
      : '';
  if (!chosenMime) {
    throw new Error('This browser does not support MediaRecorder video export.');
  }

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 2_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const sceneDurs = project.scenes.map((s) => Math.max(1.2, ((s.trimEnd || s.duration) - (s.trimStart || 0)) * 0.35));
  // Fast crisp export pacing (~0.35x real duration for snappy browser capture while preserving sequence)
  const totalMs = Math.max(2500, sceneDurs.reduce((a, b) => a + b, 0) * 1000);

  return new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Video recording failed.'));
    recorder.onstop = () => {
      const format = chosenMime.includes('mp4') ? 'MP4' : 'WEBM';
      resolve({ blob: new Blob(chunks, { type: chosenMime }), format });
    };

    recorder.start(100);
    const startTime = performance.now();

    const step = () => {
      const elapsed = performance.now() - startTime;
      const globalProgress = Math.min(1, elapsed / totalMs);
      const targetSec = (elapsed / 1000);
      let acc = 0;
      let activeScene = project.scenes[0];
      let sceneProgress = 0;
      for (let i = 0; i < project.scenes.length; i++) {
        const d = sceneDurs[i];
        if (targetSec <= acc + d || i === project.scenes.length - 1) {
          activeScene = project.scenes[i];
          sceneProgress = Math.min(1, (targetSec - acc) / d);
          break;
        }
        acc += d;
      }

      if (activeScene) {
        drawChuskifySceneFrame(ctx, dims.width, dims.height, activeScene, project, sceneProgress, globalProgress, imageCache, true);
      }
      onProgress?.(Math.round(globalProgress * 100));

      if (elapsed < totalMs) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => recorder.stop(), 150);
      }
    };
    requestAnimationFrame(step);
  });
}

export function renderCoverPngBlob(project: ReelProject): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const dims = getCanvasDimensions(project.aspectRatio, 'export');
    const canvas = document.createElement('canvas');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('Canvas context unavailable'));

    const firstScene = project.scenes[0];
    const finish = (img?: HTMLImageElement) => {
      const grad = ctx.createLinearGradient(0, 0, dims.width, dims.height);
      grad.addColorStop(0, '#06252B');
      grad.addColorStop(1, '#1A0E2E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, dims.width, dims.height);

      if (img && img.complete && img.naturalWidth > 0) {
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const cRatio = dims.width / dims.height;
        let dw = dims.width;
        let dh = dims.height;
        let dx = 0;
        let dy = 0;
        if (imgRatio > cRatio) {
          dw = dh * imgRatio;
          dx = -(dw - dims.width) / 2;
        } else {
          dh = dw / imgRatio;
          dy = -(dh - dims.height) / 2;
        }
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      const scrim = ctx.createLinearGradient(0, 0, 0, dims.height);
      scrim.addColorStop(0, 'rgba(5,5,5,0.45)');
      scrim.addColorStop(0.5, 'rgba(5,5,5,0.28)');
      scrim.addColorStop(1, 'rgba(5,5,5,0.88)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, dims.width, dims.height);

      const pad = Math.round(dims.width * 0.08);
      ctx.fillStyle = '#F2D98A';
      ctx.font = `700 ${Math.round(dims.width * 0.036)}px "JetBrains Mono", monospace`;
      ctx.fillText('CHUSKIFY AI STUDIO', pad, pad + 18);

      const title = (project.coverAndCaption.coverTitle || project.name).toUpperCase();
      const titleSize = Math.round(dims.width * 0.095);
      ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      const lines = wrapText(ctx, title, dims.width - pad * 2).slice(0, 3);
      const baseY = dims.height - pad - (lines.length * titleSize * 1.1) - 54;
      lines.forEach((l, i) => ctx.fillText(l, pad, baseY + i * titleSize * 1.08));

      ctx.fillStyle = '#D4AF37';
      ctx.font = `600 ${Math.round(dims.width * 0.044)}px "DM Sans", sans-serif`;
      ctx.fillText(project.coverAndCaption.coverSubtitle || project.style, pad, dims.height - pad - 12);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export PNG cover'));
      }, 'image/png');
    };

    const url = project.coverAndCaption.coverImageUrl || firstScene?.previewImageUrl;
    if (url) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => finish(img);
      img.onerror = () => finish();
      img.src = url;
    } else {
      finish();
    }
  });
}

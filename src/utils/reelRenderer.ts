import { BG_PALETTES } from '../data/editorPresets';
import type {
  AspectRatio,
  ReelProject,
  SceneEffects,
  SceneItem,
  SceneKeyframe,
  VideoFrameStyle,
} from '../types/studio';
import { drawAnimatedCartoonStage, resolveSceneWidget } from './cartoonScenes';
import { getSceneSpokenText } from './manualStoryParser';

export function getCanvasDimensions(ratio: AspectRatio, scale: 'preview' | 'export' = 'preview') {
  if (scale === 'export') {
    if (ratio === '16:9') return { width: 1280, height: 720 };
    if (ratio === '1:1') return { width: 960, height: 960 };
    if (ratio === '4:5') return { width: 864, height: 1080 };
    if (ratio === '21:9') return { width: 1344, height: 576 };
    return { width: 720, height: 1280 };
  }
  if (ratio === '16:9') return { width: 640, height: 360 };
  if (ratio === '1:1') return { width: 480, height: 480 };
  if (ratio === '4:5') return { width: 432, height: 540 };
  if (ratio === '21:9') return { width: 672, height: 288 };
  return { width: 405, height: 720 };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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

function applyEasing(t: number, easing: SceneKeyframe['easing']): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (easing === 'ease-in') return clamped * clamped;
  if (easing === 'ease-out') return 1 - (1 - clamped) * (1 - clamped);
  if (easing === 'ease-in-out') {
    return clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
  }
  return clamped;
}

function interpolateKeyframes(
  scene: SceneItem,
  t: number
): { scale: number; offsetX: number; offsetY: number; rotation: number; opacity: number } {
  const base = {
    scale: scene.mascotScale ?? 1,
    offsetX: scene.mascotOffsetX ?? 0,
    offsetY: scene.mascotOffsetY ?? 0,
    rotation: scene.mascotRotation ?? 0,
    opacity: scene.mascotOpacity ?? 1,
  };
  const kfs = scene.keyframes;
  if (!kfs || kfs.length < 2) return base;
  const sorted = [...kfs].sort((a, b) => a.at - b.at);
  if (t <= sorted[0].at) {
    return {
      scale: sorted[0].scale,
      offsetX: sorted[0].offsetX,
      offsetY: sorted[0].offsetY,
      rotation: sorted[0].rotation,
      opacity: sorted[0].opacity,
    };
  }
  const last = sorted[sorted.length - 1];
  if (t >= last.at) {
    return {
      scale: last.scale,
      offsetX: last.offsetX,
      offsetY: last.offsetY,
      rotation: last.rotation,
      opacity: last.opacity,
    };
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.at && t <= b.at) {
      const span = Math.max(0.0001, b.at - a.at);
      const u = applyEasing((t - a.at) / span, b.easing || 'ease-in-out');
      return {
        scale: a.scale + (b.scale - a.scale) * u,
        offsetX: a.offsetX + (b.offsetX - a.offsetX) * u,
        offsetY: a.offsetY + (b.offsetY - a.offsetY) * u,
        rotation: a.rotation + (b.rotation - a.rotation) * u,
        opacity: a.opacity + (b.opacity - a.opacity) * u,
      };
    }
  }
  return base;
}

function drawFrameOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameStyle: VideoFrameStyle,
  showSafeGuides: boolean
) {
  if (frameStyle === 'cinema') {
    const barH = Math.round(height * 0.085);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, barH);
    ctx.fillRect(0, height - barH, width, barH);
  } else if (frameStyle === 'mobile-reel') {
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(4, 4, width - 8, height - 8, 28);
    ctx.stroke();
    // Notch pill
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 42, 8, 84, 14, 7);
    ctx.fill();
    // Home bar
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 48, height - 10, 96, 4, 2);
    ctx.fill();
  } else if (frameStyle === 'gold-studio') {
    const inset = 10;
    const len = Math.round(Math.min(width, height) * 0.08);
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 3;
    // Four corner brackets
    ctx.beginPath();
    ctx.moveTo(inset, inset + len);
    ctx.lineTo(inset, inset);
    ctx.lineTo(inset + len, inset);
    ctx.moveTo(width - inset - len, inset);
    ctx.lineTo(width - inset, inset);
    ctx.lineTo(width - inset, inset + len);
    ctx.moveTo(inset, height - inset - len);
    ctx.lineTo(inset, height - inset);
    ctx.lineTo(inset + len, height - inset);
    ctx.moveTo(width - inset - len, height - inset);
    ctx.lineTo(width - inset, height - inset);
    ctx.lineTo(width - inset, height - inset - len);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242, 217, 138, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(inset + 5, inset + 5, width - (inset + 5) * 2, height - (inset + 5) * 2);
  } else if (frameStyle === 'polaroid') {
    const border = Math.round(width * 0.032);
    ctx.strokeStyle = '#F5F2EB';
    ctx.lineWidth = border;
    ctx.strokeRect(border / 2, border / 2, width - border, height - border);
    ctx.fillStyle = '#F5F2EB';
    ctx.fillRect(0, height - border * 2.2, width, border * 2.2);
    ctx.fillStyle = '#111111';
    ctx.font = `700 ${Math.max(10, Math.round(width * 0.028))}px "Plus Jakarta Sans", sans-serif`;
    const lbl = 'CHUSKIFY CREATOR EDITION';
    ctx.fillText(lbl, width / 2 - ctx.measureText(lbl).width / 2, height - border * 0.72);
  }

  if (showSafeGuides) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1;
    // Rule of thirds
    ctx.beginPath();
    ctx.moveTo(width / 3, 0);
    ctx.lineTo(width / 3, height);
    ctx.moveTo((width * 2) / 3, 0);
    ctx.lineTo((width * 2) / 3, height);
    ctx.moveTo(0, height / 3);
    ctx.lineTo(width, height / 3);
    ctx.moveTo(0, (height * 2) / 3);
    ctx.lineTo(width, (height * 2) / 3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.strokeRect(width * 0.07, height * 0.08, width * 0.86, height * 0.78);
    ctx.restore();
  }
}

export function drawChuskifySceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: SceneItem,
  project: ReelProject,
  sceneProgress: number,
  globalProgress: number,
  imageCache?: Map<string, HTMLImageElement>,
  showSubtitles = true,
  customSubtitleText?: string,
  options?: {
    frameStyleOverride?: VideoFrameStyle;
    showSafeGuides?: boolean;
    showSelectionBox?: boolean;
  }
) {
  const pal = BG_PALETTES[scene.backgroundPreset] ?? BG_PALETTES['teal-purple-grid'];
  const clamped = Math.max(0, Math.min(1, sceneProgress));
  const fx: SceneEffects = {
    brightness: scene.effects?.brightness ?? 100,
    contrast: scene.effects?.contrast ?? 100,
    saturation: scene.effects?.saturation ?? 100,
    blur: scene.effects?.blur ?? 0,
    vignette: scene.effects?.vignette ?? 0,
    grain: scene.effects?.grain ?? 0,
    sepia: scene.effects?.sepia ?? 0,
  };
  const kf = interpolateKeyframes(scene, clamped);
  const frameStyle = options?.frameStyleOverride ?? scene.frameStyle ?? 'clean';

  const hasCustomFilter =
    fx.brightness !== 100 ||
    fx.contrast !== 100 ||
    fx.saturation !== 100 ||
    fx.blur !== 0 ||
    fx.sepia !== 0;

  ctx.save();
  if (hasCustomFilter) {
    ctx.filter = `brightness(${fx.brightness}%) contrast(${fx.contrast}%) saturate(${fx.saturation}%) blur(${fx.blur}px) sepia(${fx.sepia}%)`;
  }

  // 1. Scene background (distinct per scene, never identical flat frame!)
  if (scene.backgroundPreset === 'custom' && scene.customBgColor) {
    ctx.fillStyle = scene.customBgColor;
    ctx.fillRect(0, 0, width, height);
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(1, pal.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle animated blueprint grid (skip heavy grid on custom full-bleed 2D story scenes)
  const resolvedPreviewWidget = resolveSceneWidget(scene.infographicWidget, scene.title, scene.order);
  const isFull2DStory =
    !scene.customImageUrl &&
    (resolvedPreviewWidget === 'indore-intro' ||
      resolvedPreviewWidget === 'brand-reveal' ||
      resolvedPreviewWidget === 'confusion-problem' ||
      resolvedPreviewWidget === 'calendar-voting' ||
      resolvedPreviewWidget === 'emotional-kitchen' ||
      resolvedPreviewWidget === 'final-ending');

  if (!isFull2DStory) {
    const gridSize = Math.max(22, Math.round(width / 15));
    const offset = (clamped * gridSize * 0.85) % gridSize;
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
  }

  // Ambient accent spotlight matching scene palette color
  const glow = ctx.createRadialGradient(
    width * (scene.order % 2 === 0 ? 0.72 : 0.28),
    height * 0.36,
    width * 0.05,
    width * 0.5,
    height * 0.44,
    Math.max(width, height) * 0.72
  );
  glow.addColorStop(0, `${pal.accent}28`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Top progress bar & metadata
  const pad = Math.round(width * 0.058);
  const barY = Math.round(height * (frameStyle === 'cinema' ? 0.11 : 0.04));
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(pad, barY, width - pad * 2, 4);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(pad, barY, (width - pad * 2) * Math.max(0.02, Math.min(1, globalProgress)), 4);

  ctx.fillStyle = '#F2D98A';
  ctx.font = `600 ${Math.max(10, Math.round(width * 0.025))}px "JetBrains Mono", monospace`;
  ctx.fillText(
    `S${String(scene.order).padStart(2, '0')}/${String(project.scenes.length).padStart(2, '0')} · ${(scene.infographicWidget || 'scene').toUpperCase()}`,
    pad,
    barY + Math.round(height * 0.036)
  );

  // Kinetic heading
  const headingText = (scene.captionOverlay || scene.title).toUpperCase();
  const headingY = Math.round(height * (width > height ? 0.22 : 0.13));
  const slideOffset = Math.max(0, 1 - Math.min(1, clamped * 4.5)) * 18;
  const headingSize = Math.round(width * (width > height ? 0.042 : 0.062) * (scene.textSize ?? 1));
  ctx.save();
  ctx.translate(0, -slideOffset);
  ctx.globalAlpha = Math.min(1, clamped * 5 + 0.35);
  ctx.fillStyle = scene.textColor || '#FFFFFF';
  ctx.font = `800 ${headingSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = scene.textAlign || 'left';
  const anchorX =
    scene.textAlign === 'center' ? width / 2 : scene.textAlign === 'right' ? width - pad : pad;
  const headingLines = wrapText(ctx, headingText, width - pad * 2).slice(0, 2);
  headingLines.forEach((line, i) => {
    ctx.fillText(line, anchorX, headingY + i * (headingSize * 1.12));
  });
  ctx.restore();

  // Generous center stage artwork area for vivid 2D cartoon storytelling
  const artTop = Math.round(height * (width > height ? 0.26 : 0.19));
  const artHeight = Math.round(height * (width > height ? 0.48 : 0.54));
  const artWidth = width - pad * 2;
  const radius = 16;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, artTop, artWidth, artHeight, radius);
  ctx.clip();

  // Scene transition transform
  const cx = pad + artWidth / 2;
  const cy = artTop + artHeight / 2;
  let transZoom = 1.0 + clamped * 0.05;
  let transX = 0;
  let transAlpha = 1;
  if (scene.transition === 'zoom') transZoom = 1.0 + Math.sin(clamped * Math.PI * 0.5) * 0.08;
  if (scene.transition === 'slide') transX = Math.max(0, 1 - clamped * 5) * 44;
  if (scene.transition === 'fade') transAlpha = Math.min(1, clamped * 4 + 0.15);
  if (scene.transition === 'glitch' && clamped < 0.12) transX = Math.sin(clamped * 220) * 14;

  ctx.globalAlpha = transAlpha;
  ctx.translate(cx + transX, cy);
  ctx.scale(transZoom, transZoom);
  ctx.translate(-cx, -cy);

  const customImgUrl = scene.customImageUrl || '';
  const customImg = customImgUrl ? imageCache?.get(customImgUrl) : undefined;
  const charImg = scene.previewImageUrl ? imageCache?.get(scene.previewImageUrl) : undefined;

  const useInfographicMode =
    !customImg &&
    (project.style === 'Chuskify Hybrid Infographic' ||
      Boolean(scene.infographicWidget) ||
      Boolean(scene.infographicItems && scene.infographicItems.length > 0));

  if (customImg && customImg.complete && customImg.naturalWidth > 0) {
    // Full-bleed uploaded/AI-generated scene media with Ken Burns motion
    const ir = customImg.naturalWidth / customImg.naturalHeight;
    const br = artWidth / artHeight;
    let dw = artWidth;
    let dh = artHeight;
    let dx = pad;
    let dy = artTop;
    if (ir > br) {
      dh = artHeight;
      dw = dh * ir;
      dx = pad - (dw - artWidth) / 2;
    } else {
      dw = artWidth;
      dh = dw / ir;
      dy = artTop - (dh - artHeight) / 2;
    }
    ctx.drawImage(customImg, dx, dy, dw, dh);
    const scrim = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight);
    scrim.addColorStop(0, 'rgba(0,0,0,0.08)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = scrim;
    ctx.fillRect(pad, artTop, artWidth, artHeight);
  } else if (useInfographicMode) {
    const resolvedWidget = resolveSceneWidget(scene.infographicWidget, scene.title, scene.order);
    const items =
      scene.infographicItems && scene.infographicItems.length > 0
        ? scene.infographicItems
        : [scene.title, scene.backgroundLabel, 'Chuskify 2D', 'Live Voice'];

    drawAnimatedCartoonStage({
      ctx,
      pad,
      artTop,
      artWidth,
      artHeight,
      width,
      accent: pal.accent,
      widget: resolvedWidget,
      items,
      clamped,
      sceneOrder: scene.order,
      mascotEnabled: scene.mascotEnabled !== false && !scene.useRealMascotPhoto,
      emotion: scene.emotion,
      mascotSide: scene.mascotSide,
      isSpeaking: clamped < 0.96,
    });
  } else if (charImg && charImg.complete && charImg.naturalWidth > 0 && !scene.useRealMascotPhoto) {
    const ir = charImg.naturalWidth / charImg.naturalHeight;
    const br = artWidth / artHeight;
    let dw = artWidth;
    let dh = artHeight;
    let dx = pad;
    let dy = artTop;
    if (ir > br) {
      dh = artHeight;
      dw = dh * ir;
      dx = pad - (dw - artWidth) / 2;
    } else {
      dw = artWidth;
      dh = dw / ir;
      dy = artTop - (dh - artHeight) / 2;
    }
    ctx.drawImage(charImg, dx, dy, dw, dh);
  }

  // Optional Real Uploaded Mascot Photo / Transformable Manual Character Overlay!
  if (scene.mascotEnabled !== false && (scene.useRealMascotPhoto || customImg) && charImg && charImg.complete && charImg.naturalWidth > 0) {
    const mScale = kf.scale;
    const baseH = artHeight * 0.62 * mScale;
    const baseW = (charImg.naturalWidth / charImg.naturalHeight) * baseH;
    const sideX =
      scene.mascotSide === 'left'
        ? pad + artWidth * 0.24
        : scene.mascotSide === 'center'
        ? pad + artWidth * 0.5
        : pad + artWidth * 0.76;
    const drawX = sideX + kf.offsetX;
    const drawY = artTop + artHeight * 0.58 + kf.offsetY + Math.sin(clamped * Math.PI * 6) * 4;

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, kf.opacity));
    ctx.translate(drawX, drawY);
    ctx.rotate((kf.rotation * Math.PI) / 180);
    if (scene.mascotFlipX) ctx.scale(-1, 1);

    // Soft circular gold frame behind uploaded mascot photo for crisp blending
    const cardR = Math.max(12, Math.min(baseW, baseH) * 0.14);
    ctx.beginPath();
    ctx.roundRect(-baseW / 2, -baseH / 2, baseW, baseH, cardR);
    ctx.save();
    ctx.clip();
    ctx.drawImage(charImg, -baseW / 2, -baseH / 2, baseW, baseH);
    ctx.restore();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (options?.showSelectionBox) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.strokeRect(-baseW / 2 - 4, -baseH / 2 - 4, baseW + 8, baseH + 8);
    }
    ctx.restore();
  }

  // Optional Chuskify watermark / ending badge
  if (scene.hasCustomLogo && clamped > 0.2) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (clamped - 0.2) * 3);
    const badgeW = Math.round(width * 0.34);
    const badgeH = Math.round(height * 0.048);
    ctx.fillStyle = 'rgba(5, 5, 5, 0.85)';
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pad + artWidth - badgeW - 12, artTop + 12, badgeW, badgeH, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2D98A';
    ctx.font = `700 ${Math.max(9, Math.round(width * 0.023))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('CHUSKIFY STUDIO', pad + artWidth - badgeW, artTop + 12 + badgeH * 0.64);
    ctx.restore();
  }

  ctx.restore();

  // Stage border
  ctx.strokeStyle = `${pal.accent}55`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pad, artTop, artWidth, artHeight, radius);
  ctx.stroke();

  // Vignette & Film Grain effects
  if (fx.vignette > 0) {
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, fx.vignette / 100)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
  if (fx.grain > 0) {
    const count = Math.round(fx.grain * 24);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < count; i++) {
      const gx = (Math.sin(i * 12.9898 + clamped * 43758.5453) * 0.5 + 0.5) * width;
      const gy = (Math.cos(i * 78.233 + clamped * 19341.21) * 0.5 + 0.5) * height;
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  // Subtitle box
  if (showSubtitles) {
    const boxTop = artTop + artHeight + Math.round(height * 0.032);
    const boxHeight = Math.max(66, Math.round(height - boxTop - height * (frameStyle === 'polaroid' ? 0.095 : 0.055)));
    ctx.fillStyle = scene.textBg || 'rgba(8, 10, 14, 0.90)';
    ctx.strokeStyle = `${pal.accent}70`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(pad, boxTop, artWidth, boxHeight, 12);
    ctx.fill();
    ctx.stroke();

    const dotY = boxTop + 15;
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(pad + 14, dotY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2D98A';
    ctx.font = `600 ${Math.max(10, Math.round(width * 0.023))}px "JetBrains Mono", monospace`;
    ctx.fillText(`> ${(scene.characterName || 'HOST').toUpperCase()}`, pad + 26, dotY + 3.5);

    const fullText = customSubtitleText || getSceneSpokenText(scene);
    const revealedChars = Math.max(4, Math.floor(fullText.length * Math.min(1, clamped * 1.45 + 0.15)));
    const shownText = fullText.slice(0, revealedChars);
    const fontSize = Math.max(11, Math.round(width * (width > height ? 0.024 : 0.033) * (scene.textSize ?? 1)));
    ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillStyle = scene.textColor || '#FFFFFF';
    const textLines = wrapText(ctx, shownText, artWidth - 28).slice(0, 4);
    textLines.forEach((line, idx) => {
      const suffix = idx === textLines.length - 1 && Math.floor(clamped * 10) % 2 === 0 ? '▍' : '';
      ctx.fillText(line + suffix, pad + 14, boxTop + 38 + idx * (fontSize * 1.35));
    });
  }

  ctx.filter = 'none';
  drawFrameOverlay(ctx, width, height, frameStyle, Boolean(options?.showSafeGuides));
  ctx.restore();
}

const globalImageCache = new Map<string, HTMLImageElement>();
const inflightImageLoads = new Map<string, Promise<void>>();

export function getGlobalImageCache(): Map<string, HTMLImageElement> {
  return globalImageCache;
}

export function preloadSceneImages(scenes: SceneItem[]): Promise<Map<string, HTMLImageElement>> {
  const urlSet = new Set<string>();
  for (const s of scenes) {
    if (s.previewImageUrl && (s.useRealMascotPhoto || !s.infographicWidget)) urlSet.add(s.previewImageUrl);
    if (s.customImageUrl) urlSet.add(s.customImageUrl);
  }
  const tasks: Promise<void>[] = [];
  for (const url of urlSet) {
    if (globalImageCache.has(url)) continue;
    const existing = inflightImageLoads.get(url);
    if (existing) {
      tasks.push(existing);
      continue;
    }
    const p = new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        globalImageCache.set(url, img);
        inflightImageLoads.delete(url);
        resolve();
      };
      img.onerror = () => {
        inflightImageLoads.delete(url);
        resolve();
      };
      img.src = url;
    });
    inflightImageLoads.set(url, p);
    tasks.push(p);
  }
  return tasks.length === 0 ? Promise.resolve(globalImageCache) : Promise.all(tasks).then(() => globalImageCache);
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
      const cue = project.subtitles.find((c) => c.sceneId === scene.id)?.text || getSceneSpokenText(scene);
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

  const stream = canvas.captureStream(25);
  const recorder = new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 3_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  // Use accurate scene durations (capped at 120s for browser recorder memory safety)
  const rawDurs = project.scenes.map((s) => Math.max(1.5, (s.trimEnd || s.duration) - (s.trimStart || 0)));
  const rawTotal = rawDurs.reduce((a, b) => a + b, 0);
  const paceScale = rawTotal > 120 ? 120 / rawTotal : 1;
  const sceneDurs = rawDurs.map((d) => Math.max(1.5, d * paceScale));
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
      const targetSec = elapsed / 1000;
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
        drawChuskifySceneFrame(
          ctx,
          dims.width,
          dims.height,
          activeScene,
          project,
          sceneProgress,
          globalProgress,
          imageCache,
          true
        );
      }
      onProgress?.(Math.round(globalProgress * 100));
      if (elapsed < totalMs) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => recorder.stop(), 160);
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
      grad.addColorStop(0, '#062830');
      grad.addColorStop(1, '#1A0E2E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, dims.width, dims.height);

      if (img && img.complete && img.naturalWidth > 0) {
        const ir = img.naturalWidth / img.naturalHeight;
        const cr = dims.width / dims.height;
        let dw = dims.width;
        let dh = dims.height;
        let dx = 0;
        let dy = 0;
        if (ir > cr) {
          dw = dh * ir;
          dx = -(dw - dims.width) / 2;
        } else {
          dh = dw / ir;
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
      const titleSize = Math.round(dims.width * 0.092);
      ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      const lines = wrapText(ctx, title, dims.width - pad * 2).slice(0, 3);
      const baseY = dims.height - pad - lines.length * titleSize * 1.1 - 54;
      lines.forEach((l, i) => ctx.fillText(l, pad, baseY + i * titleSize * 1.08));

      ctx.fillStyle = '#D4AF37';
      ctx.font = `600 ${Math.round(dims.width * 0.044)}px "DM Sans", sans-serif`;
      ctx.fillText(project.coverAndCaption.coverSubtitle || project.style, pad, dims.height - pad - 12);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export PNG cover'));
      }, 'image/png');
    };

    const url = project.coverAndCaption.coverImageUrl || firstScene?.customImageUrl || firstScene?.previewImageUrl;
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

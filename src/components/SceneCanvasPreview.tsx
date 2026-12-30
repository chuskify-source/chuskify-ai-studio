import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReelProject, SceneItem, VideoFrameStyle } from '../types/studio';
import {
  drawChuskifySceneFrame,
  getCanvasDimensions,
  getGlobalImageCache,
  preloadSceneImages,
} from '../utils/reelRenderer';

interface SceneCanvasPreviewProps {
  project: ReelProject;
  scene: SceneItem;
  sceneProgress?: number; // 0..1
  globalProgress?: number; // 0..1
  showSubtitles?: boolean;
  customSubtitleText?: string;
  className?: string;
  animate?: boolean;
  frameStyleOverride?: VideoFrameStyle;
  showSafeGuides?: boolean;
  showSelectionBox?: boolean;
  draggable?: boolean;
  onDragOffsetChange?: (offsetX: number, offsetY: number) => void;
}

export function SceneCanvasPreview({
  project,
  scene,
  sceneProgress = 0.65,
  globalProgress = 0.35,
  showSubtitles = true,
  customSubtitleText,
  className = '',
  animate = false,
  frameStyleOverride,
  showSafeGuides = false,
  showSelectionBox = false,
  draggable = false,
  onDragOffsetChange,
}: SceneCanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  // Read cached images synchronously so switching scenes never flashes blank
  const [cacheTick, setCacheTick] = useState(0);
  const [dragging, setDragging] = useState(false);

  const dims = useMemo(
    () => getCanvasDimensions(project.aspectRatio, 'preview'),
    [project.aspectRatio]
  );

  // Only preload network images if this scene actually renders a photo/image overlay
  const needsPhoto = Boolean(
    scene.customImageUrl ||
      scene.useRealMascotPhoto ||
      (project.style !== 'Chuskify Hybrid Infographic' && !scene.infographicWidget)
  );

  useEffect(() => {
    if (!needsPhoto) return;
    let active = true;
    preloadSceneImages([scene]).then(() => {
      if (active) setCacheTick((n) => n + 1);
    });
    return () => {
      active = false;
    };
  }, [needsPhoto, scene.customImageUrl, scene.previewImageUrl, scene.useRealMascotPhoto]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageCache = getGlobalImageCache();
    const opts = { frameStyleOverride, showSafeGuides, showSelectionBox };

    if (!animate) {
      drawChuskifySceneFrame(
        ctx,
        dims.width,
        dims.height,
        scene,
        project,
        sceneProgress,
        globalProgress,
        imageCache,
        showSubtitles,
        customSubtitleText,
        opts
      );
      return;
    }

    let rafId = 0;
    let lastDraw = 0;
    const start = performance.now();
    const frameInterval = 1000 / 30; // Smooth 30fps cartoon feel with low CPU usage
    const loop = (now: number) => {
      if (now - lastDraw >= frameInterval) {
        lastDraw = now;
        const cycleMs = Math.max(3200, Math.min(8000, scene.duration * 650));
        const t = ((now - start) / cycleMs) % 1;
        drawChuskifySceneFrame(
          ctx,
          dims.width,
          dims.height,
          scene,
          project,
          t,
          globalProgress,
          imageCache,
          showSubtitles,
          customSubtitleText,
          opts
        );
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    animate,
    cacheTick,
    customSubtitleText,
    dims.height,
    dims.width,
    frameStyleOverride,
    globalProgress,
    project,
    scene,
    sceneProgress,
    showSafeGuides,
    showSelectionBox,
    showSubtitles,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggable || !onDragOffsetChange) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: scene.mascotOffsetX ?? 0,
      origY: scene.mascotOffsetY ?? 0,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging || !dragStateRef.current || !onDragOffsetChange || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = dims.width / Math.max(1, rect.width);
    const scaleY = dims.height / Math.max(1, rect.height);
    const dx = (e.clientX - dragStateRef.current.startX) * scaleX;
    const dy = (e.clientY - dragStateRef.current.startY) * scaleY;
    const nextX = Math.max(-220, Math.min(220, Math.round(dragStateRef.current.origX + dx)));
    const nextY = Math.max(-220, Math.min(220, Math.round(dragStateRef.current.origY + dy)));
    onDragOffsetChange(nextX, nextY);
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
    setDragging(false);
  };

  return (
    <canvas
      ref={canvasRef}
      width={dims.width}
      height={dims.height}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      title={draggable ? 'Drag on canvas to reposition character overlay' : undefined}
      className={`block rounded-xl bg-[#080B14] ${draggable ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''} ${className}`}
    />
  );
}

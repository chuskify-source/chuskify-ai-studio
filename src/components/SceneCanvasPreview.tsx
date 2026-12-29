import { useEffect, useRef, useState } from 'react';
import type { ReelProject, SceneItem } from '../types/studio';
import {
  drawChuskifySceneFrame,
  getCanvasDimensions,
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
}: SceneCanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageCache, setImageCache] = useState<Map<string, HTMLImageElement>>(new Map());
  const dims = getCanvasDimensions(project.aspectRatio, 'preview');

  useEffect(() => {
    let active = true;
    preloadSceneImages([scene]).then((cache) => {
      if (active) setImageCache(cache);
    });
    return () => {
      active = false;
    };
  }, [scene.previewImageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
        customSubtitleText
      );
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = ((now - start) / 4200) % 1;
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
        customSubtitleText
      );
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    animate,
    customSubtitleText,
    dims.height,
    dims.width,
    globalProgress,
    imageCache,
    project,
    scene,
    sceneProgress,
    showSubtitles,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={dims.width}
      height={dims.height}
      className={`block rounded-xl bg-[#06252B] ${className}`}
    />
  );
}

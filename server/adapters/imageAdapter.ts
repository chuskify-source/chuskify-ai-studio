import fs from 'fs/promises';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { ALLOWED_ASSET_PATHS } from '../../src/data/brandAssets';

const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

const ALLOWED_RATIOS = new Set([
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
]);

function getMimeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/png';
}

export interface GenerateBrandImageRequest {
  prompt: string;
  aspectRatio?: string;
  referenceAssetPaths?: string[];
}

export interface GenerateBrandImageResult {
  imageUrl: string;
  mimeType: string;
  model: string;
  prompt: string;
  referencesUsed: string[];
}

export async function generateBrandImage(
  req: GenerateBrandImageRequest
): Promise<GenerateBrandImageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add a billing-enabled Gemini API key in Settings > Secrets to generate custom images.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const cleanPrompt = req.prompt.trim().slice(0, 1200);
  if (!cleanPrompt) {
    throw new Error('Image prompt is required.');
  }

  const aspectRatio = ALLOWED_RATIOS.has(req.aspectRatio || '') ? req.aspectRatio! : '9:16';

  const inputBlocks: Array<
    | { type: 'image'; data: string; mime_type: string }
    | { type: 'text'; text: string }
  > = [];

  const referencesUsed: string[] = [];
  const requestedRefs = Array.isArray(req.referenceAssetPaths)
    ? req.referenceAssetPaths.slice(0, 3)
    : [];

  const publicAssetsDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');

  for (const refPath of requestedRefs) {
    if (typeof refPath !== 'string' || !ALLOWED_ASSET_PATHS.has(refPath)) continue;
    const baseName = path.basename(refPath);
    const fullPath = path.resolve(publicAssetsDir, baseName);
    if (!fullPath.startsWith(publicAssetsDir + path.sep)) continue;
    try {
      const buf = await fs.readFile(fullPath);
      inputBlocks.push({
        type: 'image',
        data: buf.toString('base64'),
        mime_type: getMimeFromFilename(baseName),
      });
      referencesUsed.push(refPath);
    } catch {
      // Skip unreadable optional reference
    }
  }

  const enhancedPrompt =
    referencesUsed.length > 0
      ? `Maintain exact visual identity, face, outfit, logo, and black-and-gold Chuskify aesthetic from the attached reference image(s). Create a crisp, professional, studio-grade illustration/design: ${cleanPrompt}`
      : `Create a crisp, professional, studio-grade image with cohesive black obsidian and metallic gold Chuskify visual polish (no messy watermarks): ${cleanPrompt}`;

  inputBlocks.push({ type: 'text', text: enhancedPrompt });

  const interaction = await ai.interactions.create({
    model: IMAGE_MODEL,
    input: inputBlocks.length === 1 ? enhancedPrompt : inputBlocks,
    response_format: {
      type: 'image',
      aspect_ratio: aspectRatio as '1:1' | '9:16' | '16:9' | '4:5' | '21:9',
    },
    store: false,
  });

  const img = interaction.output_image;
  if (!img?.data) {
    throw new Error(
      'Image model returned no image data. Please verify your Gemini API key has image generation enabled in Settings > Secrets.'
    );
  }

  const mimeType = img.mime_type || 'image/png';
  return {
    imageUrl: `data:${mimeType};base64,${img.data}`,
    mimeType,
    model: IMAGE_MODEL,
    prompt: cleanPrompt,
    referencesUsed,
  };
}

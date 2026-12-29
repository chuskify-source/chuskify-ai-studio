import mongoose, { Schema, type Model } from 'mongoose';
import type { StudioDatabase } from '../../src/types/studio';
import { createSeedDatabase } from '../seedData';
import { jsonFileStorageRepository } from './storageRepository';
import type { StorageRepository } from './types';

interface StudioDoc {
  key: string;
  data: StudioDatabase;
  updatedAt: Date;
}

const StudioStateSchema = new Schema<StudioDoc>(
  {
    key: { type: String, required: true, unique: true, default: 'chuskify_workspace' },
    data: { type: Schema.Types.Mixed, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'chuskify_studio_state', minimize: false }
);

const StudioStateModel: Model<StudioDoc> =
  (mongoose.models.StudioState as Model<StudioDoc>) ||
  mongoose.model<StudioDoc>('StudioState', StudioStateSchema);

let connectPromise: Promise<boolean> | null = null;
let lastConnected = false;

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI;
  return Boolean(uri && uri.trim().length > 10 && !uri.includes('YOUR_MONGODB_URI'));
}

export function isMongoConnected(): boolean {
  return lastConnected && mongoose.connection.readyState === 1;
}

async function ensureMongoConnection(): Promise<boolean> {
  if (!isMongoConfigured()) return false;
  if (mongoose.connection.readyState === 1) {
    lastConnected = true;
    return true;
  }
  if (!connectPromise) {
    const uri = process.env.MONGODB_URI!.trim();
    connectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        bufferCommands: false,
      })
      .then(() => {
        lastConnected = true;
        console.log('Mongoose connected to MongoDB successfully.');
        return true;
      })
      .catch((err) => {
        lastConnected = false;
        connectPromise = null;
        console.warn('MongoDB connection unavailable — falling back to local JSON storage:', err?.message || err);
        return false;
      });
  }
  return connectPromise;
}

function hydrateDatabase(parsed: Partial<StudioDatabase> | undefined): StudioDatabase {
  const seed = createSeedDatabase();
  if (!parsed) return seed;
  return {
    projects: Array.isArray(parsed.projects) ? parsed.projects : seed.projects,
    ideas: Array.isArray(parsed.ideas) ? parsed.ideas : seed.ideas,
    characters: Array.isArray(parsed.characters) ? parsed.characters : seed.characters,
    exports: Array.isArray(parsed.exports) ? parsed.exports : seed.exports,
    jobs: Array.isArray(parsed.jobs) ? parsed.jobs : seed.jobs,
    settings: parsed.settings ? { ...seed.settings, ...parsed.settings } : seed.settings,
    activeProjectId:
      parsed.activeProjectId !== undefined ? parsed.activeProjectId : seed.activeProjectId,
    series: Array.isArray(parsed.series) ? parsed.series : seed.series,
    socialCalendar: Array.isArray(parsed.socialCalendar)
      ? parsed.socialCalendar
      : seed.socialCalendar,
    socialMetrics: Array.isArray(parsed.socialMetrics)
      ? parsed.socialMetrics
      : seed.socialMetrics,
    socialAnalysis: parsed.socialAnalysis ?? seed.socialAnalysis,
    autoMode: parsed.autoMode ? { ...seed.autoMode, ...parsed.autoMode } : seed.autoMode,
  };
}

/**
 * Primary Mongoose/MongoDB repository with safe fallback to local JSON file storage
 * when MONGODB_URI is not configured or temporarily unreachable.
 */
export const studioStorageRepository: StorageRepository = {
  async load(): Promise<StudioDatabase> {
    const ready = await ensureMongoConnection();
    if (!ready) return jsonFileStorageRepository.load();
    try {
      const doc = await StudioStateModel.findOne({ key: 'chuskify_workspace' }).lean();
      if (!doc?.data) {
        const seed = await jsonFileStorageRepository.load();
        await StudioStateModel.findOneAndUpdate(
          { key: 'chuskify_workspace' },
          { $set: { data: seed, updatedAt: new Date() } },
          { upsert: true, new: true }
        );
        return seed;
      }
      return hydrateDatabase(doc.data as Partial<StudioDatabase>);
    } catch (err) {
      console.warn('Mongoose load failed, using JSON fallback:', err);
      return jsonFileStorageRepository.load();
    }
  },

  async save(db: StudioDatabase): Promise<void> {
    const ready = await ensureMongoConnection();
    if (!ready) return jsonFileStorageRepository.save(db);
    try {
      await StudioStateModel.findOneAndUpdate(
        { key: 'chuskify_workspace' },
        { $set: { data: db, updatedAt: new Date() } },
        { upsert: true, new: true }
      );
      // Mirror snapshot to JSON for instant local recovery
      await jsonFileStorageRepository.save(db).catch(() => {});
    } catch (err) {
      console.warn('Mongoose save failed, saving to JSON fallback:', err);
      await jsonFileStorageRepository.save(db);
    }
  },

  async reset(): Promise<StudioDatabase> {
    const seed = createSeedDatabase();
    await this.save(seed);
    return seed;
  },
};

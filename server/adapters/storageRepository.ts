import fs from 'fs/promises';
import path from 'path';
import type { StudioDatabase } from '../../src/types/studio';
import { createSeedDatabase } from '../seedData';
import type { StorageRepository } from './types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'studio-db.json');

export const jsonFileStorageRepository: StorageRepository = {
  async load(): Promise<StudioDatabase> {
    try {
      const raw = await fs.readFile(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StudioDatabase>;
      const seed = createSeedDatabase();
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
    } catch {
      const seed = createSeedDatabase();
      await this.save(seed);
      return seed;
    }
  },

  async save(db: StudioDatabase): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = path.resolve(DATA_DIR, `studio-db.${Date.now()}.tmp`);
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
    await fs.rename(tmpFile, DB_FILE);
  },

  async reset(): Promise<StudioDatabase> {
    const seed = createSeedDatabase();
    await this.save(seed);
    return seed;
  },
};

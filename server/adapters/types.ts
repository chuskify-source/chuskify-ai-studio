import type {
  AdapterConnectionInfo,
  CharacterProfile,
  CoverAndCaption,
  IdeaItem,
  ProjectLanguage,
  ProposedChange,
  ReelProject,
  SceneItem,
  ScriptSection,
  StudioDatabase,
  StudioSettings,
} from '../../src/types/studio';

export interface IdeaGenerationRequest {
  count: number;
  category: IdeaItem['category'];
  topic?: string;
  objective?: string;
  audience?: string;
  language?: ProjectLanguage;
  style?: string;
  tone?: string;
  settings: StudioSettings;
  existingProjectsSummary: string;
}

export interface ScriptGenerationRequest {
  projectName: string;
  topic: string;
  objective: string;
  targetAudience: string;
  language: ProjectLanguage;
  duration: number;
  style: string;
  tone: string;
  characterStyle: string;
  settings: StudioSettings;
  characters: CharacterProfile[];
}

export interface ScriptRefineRequest {
  action:
    | 'regenerate'
    | 'improve_hook'
    | 'make_funnier'
    | 'more_engaging'
    | 'shorten'
    | 'expand'
    | 'change_language';
  targetLanguage?: ProjectLanguage;
  project: ReelProject;
  settings: StudioSettings;
}

export interface ChatDirectorRequest {
  instruction: string;
  project: ReelProject;
  selectedSceneId?: string | null;
  characters: CharacterProfile[];
}

export interface ChatDirectorResponse {
  reply: string;
  proposedChange?: Omit<ProposedChange, 'id' | 'status'>;
}

export interface AITextAdapter {
  id: string;
  isConfigured(): boolean;
  testConnection(): Promise<{ ok: boolean; model: string; message: string }>;
  generateIdeas(req: IdeaGenerationRequest): Promise<Array<Omit<IdeaItem, 'id' | 'createdAt' | 'saved'>>>;
  generateScript(req: ScriptGenerationRequest): Promise<ScriptSection>;
  refineScript(req: ScriptRefineRequest): Promise<ScriptSection>;
  generateStoryboard(project: ReelProject, characters: CharacterProfile[]): Promise<Array<Omit<SceneItem, 'id'>>>;
  processChatInstruction(req: ChatDirectorRequest): Promise<ChatDirectorResponse>;
  generateCoverAndCaption(project: ReelProject): Promise<CoverAndCaption>;
  generateCharacterConcept(prompt: string, style: string): Promise<Omit<CharacterProfile, 'id' | 'createdAt'>>;
}

export interface AdapterStatusProvider {
  getStatuses(): AdapterConnectionInfo[];
}

export interface StorageRepository {
  load(): Promise<StudioDatabase>;
  save(db: StudioDatabase): Promise<void>;
  reset(): Promise<StudioDatabase>;
}

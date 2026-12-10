export type ProjectPhase =
  | 'Ideazione'
  | 'Ricerca & Fonti'
  | 'Stesura'
  | 'Revisione'
  | 'Pubblicato';

export type ChapterStatus = 'da_iniziare' | 'in_corso' | 'completato';
export type RoadmapStatus = 'completata' | 'in_corso' | 'prossima';
export type MaterialKind = 'pdf' | 'working-paper' | 'slides' | 'external';

export interface ProjectChapter {
  code: string;
  title: string;
  summary: string;
  status: ChapterStatus;
}

export interface ProjectRoadmapStep {
  phase: string;
  title: string;
  period?: string;
  status: RoadmapStatus;
}

export interface ProjectSpec {
  label: string;
  value: string;
}

export interface ProjectMaterial {
  title: string;
  kind: MaterialKind;
  url: string;
  note?: string;
}

export interface LocalizedProjectContent {
  slug: string;
  emblem: string;
  category: string;
  title: string;
  format: string;
  targetRelease: string;
  institution: string;
  domainLabel: string;
  summary: string;
  longDescription: string;
  researchQuestions: string[];
  highlights: string[];
  chapters: ProjectChapter[];
  roadmap: ProjectRoadmapStep[];
  specs: ProjectSpec[];
  materials: ProjectMaterial[];
}

export interface UnifiedProject {
  id: string;
  mode: 'it' | 'en' | 'both';
  phase: ProjectPhase;
  progress: number;
  featured: boolean;
  draft: boolean;
  relatedArticleKeys: string[];
  it: LocalizedProjectContent;
  en: LocalizedProjectContent;
}

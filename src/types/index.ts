export type NodeStatus = 'not_started' | 'in_progress' | 'done' | 'skipped';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type WorkspaceId =
  | 'roadmap'
  | 'tracker'
  | 'studio'
  | 'projects'
  | 'arena'
  | 'editor';

export type ThemeMode = 'light' | 'dark';

export type RankTitle = 'Minarai' | 'Deshi' | 'Shokunin' | 'Tatsujin';

export interface RankInfo {
  title: RankTitle;
  kanji: string;
  english: string;
  minPercent: number;
  nextRank: RankTitle | null;
  nextThreshold: number | null;
}

export interface RoadmapNode {
  id: string;
  title: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  summary: string;
  coreConcept: string;
  whyItMatters: string;
  productionMentalModel: string;
  codeSnippet: string;
  codeLanguage: string;
  keyTakeaways: string[];
}

export interface RoadmapStage {
  id: string;
  number: number;
  title: string;
  kanji: string;
  description: string;
  nodes: RoadmapNode[];
}

export interface Roadmap {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  isBuiltIn?: boolean;
  createdAt: string;
  stages: RoadmapStage[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GeneratedQuiz {
  title: string;
  questions: QuizQuestion[];
}

export interface CourseLesson {
  id: string;
  title: string;
  content: string;
  codeExample: string;
}

export interface CourseModule {
  id: string;
  title: string;
  estimatedMinutes: number;
  learningObjective: string;
  lessons: CourseLesson[];
  checkpointQuestion: string;
  checkpointRubric: string;
}

export interface GeneratedCourse {
  id: string;
  title: string;
  level: string;
  overview: string;
  estimatedHours: number;
  createdAt: string;
  modules: CourseModule[];
  completedLessonIds: string[];
}

export interface GeneratedGuide {
  id: string;
  topic: string;
  content: string;
  createdAt: string;
}

export interface ProjectMilestone {
  id: string;
  label: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: Difficulty;
  estimatedHours: number;
  tagline: string;
  overview: string;
  requirements: string[];
  milestones: ProjectMilestone[];
  techStack: string[];
  relatedStageIds: string[];
}

export interface InterviewTurn {
  question: string;
  answer: string;
}

export interface InterviewScorecard {
  overallScore: number;
  verdict: string;
  technicalDepth: number;
  systemDesign: number;
  productionTradeoffs: number;
  executiveSummary: string;
  strengths: string[];
  improvements: string[];
  topicsToReview: string[];
}

export interface StudyLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  type: 'node_done' | 'quiz_passed' | 'pomodoro' | 'project_milestone' | 'course_lesson';
  label: string;
}

export interface AppPersistedState {
  version: number;
  theme: ThemeMode;
  learnerName: string;
  activeRoadmapId: string;
  roadmaps: Roadmap[];
  nodeStatuses: Record<string, NodeStatus>;
  nodeNotes: Record<string, string>;
  nodeDeepDives: Record<string, string>;
  nodeChats: Record<string, ChatMessage[]>;
  coachChat: ChatMessage[];
  activityByDate: Record<string, number>; // YYYY-MM-DD -> count
  studyLog: StudyLogEntry[];
  quizzesPassed: number;
  pomodoroSessions: number;
  courses: GeneratedCourse[];
  guides: GeneratedGuide[];
  projectMilestonesDone: Record<string, string[]>; // projectId -> milestoneIds[]
  projectSubmissions: Record<string, string>;
  projectReviews: Record<string, string>;
}

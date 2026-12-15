import type {
  GeneratedQuiz,
  InterviewScorecard,
  InterviewTurn,
  Roadmap,
} from '../types';

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = 'API_ERROR', status = 500) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${res.status}`,
      data?.code || 'API_ERROR',
      res.status
    );
  }
  return data as T;
}

export async function checkApiHealth(): Promise<{
  ok: boolean;
  aiConfigured: boolean;
  model: string;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { ok: false, aiConfigured: false, model: 'gemini-2.5-flash' };
  }
  return res.json();
}

export async function generateDeepDiveGuide(params: {
  topic: string;
  stageTitle?: string;
  summary?: string;
  depth?: string;
}): Promise<string> {
  const data = await postJson<{ content: string }>('/api/gemini/deep-dive', params);
  return data.content;
}

export async function sendSenseiChat(params: {
  mode: 'node_tutor' | 'career_coach';
  nodeContext?: {
    title: string;
    stageTitle: string;
    summary: string;
    difficulty: string;
  };
  progressSummary?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  message: string;
}): Promise<string> {
  const data = await postJson<{ reply: string }>('/api/gemini/chat', params);
  return data.reply;
}

export async function generateTopicQuiz(params: {
  topic: string;
  context?: string;
  questionCount?: number;
  difficulty?: string;
}): Promise<GeneratedQuiz> {
  return postJson<GeneratedQuiz>('/api/gemini/quiz', params);
}

export async function generateCourse(params: {
  topic: string;
  level: string;
}): Promise<{
  title: string;
  level: string;
  overview: string;
  estimatedHours: number;
  modules: Array<{
    id: string;
    title: string;
    estimatedMinutes: number;
    learningObjective: string;
    lessons: Array<{
      id: string;
      title: string;
      content: string;
      codeExample: string;
    }>;
    checkpointQuestion: string;
    checkpointRubric: string;
  }>;
}> {
  return postJson('/api/gemini/course', params);
}

export async function reviewProjectArchitecture(params: {
  projectTitle: string;
  projectRequirements: string[];
  submission: string;
}): Promise<string> {
  const data = await postJson<{ review: string }>('/api/gemini/project-review', params);
  return data.review;
}

export async function generateInterviewQuestion(params: {
  level: string;
  topicFocus: string;
  questionNumber: number;
  previousTurns: InterviewTurn[];
}): Promise<string> {
  const data = await postJson<{ question: string }>(
    '/api/gemini/interview/question',
    params
  );
  return data.question;
}

export async function evaluateMockInterview(params: {
  level: string;
  topicFocus: string;
  turns: InterviewTurn[];
}): Promise<InterviewScorecard> {
  return postJson<InterviewScorecard>('/api/gemini/interview/evaluate', params);
}

export async function generateCustomRoadmap(params: {
  topic: string;
  goal?: string;
}): Promise<Omit<Roadmap, 'id' | 'createdAt' | 'isBuiltIn'>> {
  return postJson('/api/gemini/roadmap', params);
}

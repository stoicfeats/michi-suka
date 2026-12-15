import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-2.5-flash';
const PORT = Number(process.env.PORT || 3000);

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isRetryable =
        message.includes('503') ||
        message.includes('500') ||
        message.includes('UNAVAILABLE') ||
        message.includes('ECONNRESET');
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function sendGeminiError(res: Response, err: unknown) {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return res.status(403).json({
      code: 'INVALID_API_KEY',
      error:
        'Your Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return res.status(429).json({
      code: 'QUOTA_EXCEEDED',
      error:
        'Gemini API quota limit reached. Please wait a moment or check your billing settings in Settings > Secrets.',
    });
  }
  return res.status(500).json({
    code: 'API_ERROR',
    error: raw || 'An unexpected error occurred while contacting Gemini.',
  });
}

function requireClient(res: Response): GoogleGenAI | null {
  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'MISSING_API_KEY',
      error:
        'GEMINI_API_KEY is not configured in the server environment. Add it in Settings > Secrets to activate AI Sensei features.',
    });
    return null;
  }
  return ai;
}

const app = express();
app.use(express.json({ limit: '2mb' }));

// Health check (only reports boolean configuration status)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(getConfiguredApiKey()),
    model: MODEL_NAME,
  });
});

// 1. Deep-Dive Technical Guide Generator
app.post('/api/gemini/deep-dive', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { topic, stageTitle, summary, depth } = req.body as {
    topic?: string;
    stageTitle?: string;
    summary?: string;
    depth?: string;
  };

  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ code: 'INVALID_INPUT', error: 'Topic is required.' });
  }

  try {
    const prompt = `Write a comprehensive, senior-level production engineering deep-dive guide on: "${topic.trim()}".
${stageTitle ? `Curriculum Stage: ${stageTitle}` : ''}
${summary ? `Context: ${summary}` : ''}
${depth ? `Target Depth: ${depth}` : ''}

Structure the guide cleanly in Markdown with these exact sections:
## 1. Architectural Intuition & Mental Model
## 2. Production Trade-offs & Design Decisions
## 3. Common Failure Modes & Edge Cases
## 4. Reference Implementation Pattern
(Include a realistic TypeScript or Python code block with concise comments)
## 5. Production Checklist & Best Practices

Tone: Clear, authoritative, practical Japanese-dojo engineering mentor. No fluff, concrete metrics and failure modes.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are MICHI Sensei, a principal AI Systems Engineer who teaches with precision, clarity, and real production depth.',
        },
      })
    );

    res.json({ content: response.text ?? '' });
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 2. Contextual AI Sensei Chat & Personal Career Coach
app.post('/api/gemini/chat', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { mode, nodeContext, progressSummary, history, message } = req.body as {
    mode?: 'node_tutor' | 'career_coach';
    nodeContext?: {
      title: string;
      stageTitle: string;
      summary: string;
      difficulty: string;
    };
    progressSummary?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    message?: string;
  };

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ code: 'INVALID_INPUT', error: 'Message is required.' });
  }

  try {
    const systemInstruction =
      mode === 'career_coach'
        ? `You are MICHI Sensei, a personal AI Engineer Career Coach & Study Strategist.
Here is the learner's live curriculum progress from their dojo tracker:
${progressSummary || 'No progress recorded yet.'}

Give concrete, prioritized, actionable advice referencing their exact completed and remaining stages. When building weekly study plans, include specific topic order, hours, and measurable milestones. Use concise Markdown.`
        : `You are MICHI Sensei, an AI Engineer mentor tutoring the learner on a specific topic.
Current Topic: ${nodeContext?.title ?? 'AI Engineering'}
Stage: ${nodeContext?.stageTitle ?? 'Core Curriculum'}
Difficulty: ${nodeContext?.difficulty ?? 'Intermediate'}
Summary: ${nodeContext?.summary ?? ''}
Learner's Overall Progress: ${progressSummary ?? 'In progress'}

Answer clearly using analogies, crisp production code snippets where helpful, and real engineering trade-offs. Keep responses focused and readable in Markdown.`;

    const recentHistory = (history ?? []).slice(-10);
    const formattedConversation = recentHistory
      .map((m) => `${m.role === 'user' ? 'Learner' : 'Sensei'}: ${m.content}`)
      .join('\n\n');

    const fullPrompt = formattedConversation
      ? `Previous conversation:\n${formattedConversation}\n\nLearner: ${message.trim()}\n\nSensei:`
      : message.trim();

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: fullPrompt,
        config: {
          systemInstruction,
        },
      })
    );

    res.json({ reply: response.text ?? '' });
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 3. Structured JSON Quiz Generator (Node or Stage)
app.post('/api/gemini/quiz', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { topic, context, questionCount = 4, difficulty = 'Intermediate' } = req.body as {
    topic?: string;
    context?: string;
    questionCount?: number;
    difficulty?: string;
  };

  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ code: 'INVALID_INPUT', error: 'Quiz topic is required.' });
  }

  const count = Math.min(Math.max(Number(questionCount) || 4, 3), 6);

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate exactly ${count} challenging, practical multiple-choice engineering questions for the AI Engineer topic: "${topic.trim()}".
Difficulty level: ${difficulty}.
${context ? `Scope / Subtopics: ${context}` : ''}
Each question must test real production understanding (not trivia), have exactly 4 distinct options, one correct index (0-3), and a crisp technical explanation of why the correct answer wins and why distractors fail.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Short quiz title' },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['title', 'questions'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 4. Structured AI Course Generator
app.post('/api/gemini/course', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { topic, level = 'Intermediate' } = req.body as {
    topic?: string;
    level?: string;
  };

  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ code: 'INVALID_INPUT', error: 'Course topic is required.' });
  }

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Design a complete, high-craft technical micro-course on "${topic.trim()}" tailored for a ${level} AI Engineer.
Create 4 progressive modules. Each module must contain:
- title, estimatedMinutes, learningObjective
- 2 focused lessons (each with title, explanation in crisp Markdown, and a realistic codeExample)
- 1 hands-on checkpoint question with an expectedAnswer rubric.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              level: { type: Type.STRING },
              overview: { type: Type.STRING },
              estimatedHours: { type: Type.NUMBER },
              modules: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    learningObjective: { type: Type.STRING },
                    lessons: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          content: { type: Type.STRING },
                          codeExample: { type: Type.STRING },
                        },
                        required: ['id', 'title', 'content', 'codeExample'],
                      },
                    },
                    checkpointQuestion: { type: Type.STRING },
                    checkpointRubric: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'title',
                    'estimatedMinutes',
                    'learningObjective',
                    'lessons',
                    'checkpointQuestion',
                    'checkpointRubric',
                  ],
                },
              },
            },
            required: ['title', 'level', 'overview', 'estimatedHours', 'modules'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 5. Project Architecture Review
app.post('/api/gemini/project-review', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { projectTitle, projectRequirements, submission } = req.body as {
    projectTitle?: string;
    projectRequirements?: string[];
    submission?: string;
  };

  if (!submission || typeof submission !== 'string' || !submission.trim()) {
    return res
      .status(400)
      .json({ code: 'INVALID_INPUT', error: 'Please paste your architecture design or code to review.' });
  }

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Review this AI Engineer project architecture/code submission for "${projectTitle ?? 'AI Engineering Project'}".
Project Requirements:
${(projectRequirements ?? []).map((r, i) => `${i + 1}. ${r}`).join('\n')}

Learner Submission:
${submission.trim()}

Provide a rigorous, constructive staff-engineer review in Markdown:
## Architecture Strengths
## Gaps & Production Risks (Latency, Cost, Security, Evals)
## Concrete Improvements (with brief code/architecture suggestions)
## Production Readiness Verdict`,
        config: {
          systemInstruction:
            'You are MICHI Sensei, a principal AI Systems Architect conducting a thorough, supportive design review.',
        },
      })
    );

    res.json({ review: response.text ?? '' });
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 6. Mock Interview — Generate Next Question
app.post('/api/gemini/interview/question', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { level, topicFocus, questionNumber, previousTurns } = req.body as {
    level?: string;
    topicFocus?: string;
    questionNumber?: number;
    previousTurns?: Array<{ question: string; answer: string }>;
  };

  const qNum = Number(questionNumber) || 1;
  const turnsText = (previousTurns ?? [])
    .map((t, idx) => `Q${idx + 1}: ${t.question}\nCandidate Answer: ${t.answer}`)
    .join('\n\n');

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `You are conducting a realistic 4-question AI Engineer technical & system design interview.
Role Level: ${level || 'Mid-Level AI Engineer'}
Topic Focus: ${topicFocus || 'End-to-End AI Engineering'}
Current Question Number: ${qNum} of 4.
${turnsText ? `Previous Interview Exchanges:\n${turnsText}\n` : ''}

Generate ONLY Question ${qNum}.
- Q1 should establish core engineering fundamentals & mental models.
- Q2 should probe a realistic production architecture or retrieval/agent design trade-off.
- Q3 should introduce a concrete production failure mode, latency/cost bottleneck, or security incident (if Q2 was answered, build naturally on it).
- Q4 should test evaluation strategy, observability, and scaling decisions.

Output only the direct, concise interviewer question (2-4 sentences, no preamble or numbering prefix).`,
      })
    );

    res.json({ question: (response.text ?? '').trim() });
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 7. Mock Interview — Structured Rubric Evaluation Scorecard
app.post('/api/gemini/interview/evaluate', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { level, topicFocus, turns } = req.body as {
    level?: string;
    topicFocus?: string;
    turns?: Array<{ question: string; answer: string }>;
  };

  if (!Array.isArray(turns) || turns.length === 0) {
    return res.status(400).json({ code: 'INVALID_INPUT', error: 'Interview transcript is required.' });
  }

  const transcript = turns
    .map((t, idx) => `Question ${idx + 1}: ${t.question}\nCandidate Answer: ${t.answer}`)
    .join('\n\n');

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Evaluate this completed AI Engineer mock interview fairly and rigorously.
Target Role Level: ${level || 'Mid-Level AI Engineer'}
Topic Focus: ${topicFocus || 'Full Stack AI Engineering'}

Transcript:
${transcript}

Score each dimension from 0 to 100 based strictly on the depth, accuracy, and production rigor of the candidate's actual answers. Provide concrete, honest feedback and specific AI Engineer topics to study next.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.INTEGER },
              verdict: { type: Type.STRING },
              technicalDepth: { type: Type.INTEGER },
              systemDesign: { type: Type.INTEGER },
              productionTradeoffs: { type: Type.INTEGER },
              executiveSummary: { type: Type.STRING },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              topicsToReview: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'overallScore',
              'verdict',
              'technicalDepth',
              'systemDesign',
              'productionTradeoffs',
              'executiveSummary',
              'strengths',
              'improvements',
              'topicsToReview',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    sendGeminiError(res, err);
  }
});

// 8. Custom AI Roadmap Generator (Structured JSON)
app.post('/api/gemini/roadmap', async (req: Request, res: Response) => {
  const ai = requireClient(res);
  if (!ai) return;

  const { topic, goal } = req.body as { topic?: string; goal?: string };

  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ code: 'INVALID_INPUT', error: 'Roadmap topic is required.' });
  }

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Create a structured, production-grade engineering learning roadmap for: "${topic.trim()}".
${goal ? `Learner Goal: ${goal}` : ''}

Generate 5 connected stages, each containing 3 to 4 clickable skill nodes.
Every node must have:
- id (url-safe slug)
- title
- difficulty ("Beginner" | "Intermediate" | "Advanced")
- estimatedMinutes (integer between 20 and 90)
- summary (1-2 crisp sentences)
- coreConcept (concise technical explanation)
- whyItMatters (production relevance)
- productionMentalModel (how senior engineers think about it)
- codeSnippet (short realistic code or architecture snippet)
- codeLanguage (e.g. "typescript", "python", "yaml", "sql")
- keyTakeaways (array of 3 concise bullet strings)`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              description: { type: Type.STRING },
              stages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    number: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    kanji: { type: Type.STRING },
                    description: { type: Type.STRING },
                    nodes: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          difficulty: { type: Type.STRING },
                          estimatedMinutes: { type: Type.INTEGER },
                          summary: { type: Type.STRING },
                          coreConcept: { type: Type.STRING },
                          whyItMatters: { type: Type.STRING },
                          productionMentalModel: { type: Type.STRING },
                          codeSnippet: { type: Type.STRING },
                          codeLanguage: { type: Type.STRING },
                          keyTakeaways: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                        },
                        required: [
                          'id',
                          'title',
                          'difficulty',
                          'estimatedMinutes',
                          'summary',
                          'coreConcept',
                          'whyItMatters',
                          'productionMentalModel',
                          'codeSnippet',
                          'codeLanguage',
                          'keyTakeaways',
                        ],
                      },
                    },
                  },
                  required: ['id', 'number', 'title', 'kanji', 'description', 'nodes'],
                },
              },
            },
            required: ['title', 'subtitle', 'description', 'stages'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    sendGeminiError(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MICHI AI Engineer Dojo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

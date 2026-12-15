import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  FileText,
  GraduationCap,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  generateCourse,
  generateDeepDiveGuide,
  sendSenseiChat,
} from '../services/geminiService';
import type { GeneratedCourse } from '../types';
import { ApiErrorBanner, ZenLoadingSkeleton } from './ApiErrorBanner';
import { HankoStamp } from './HankoStamp';
import { MarkdownRenderer } from './MarkdownRenderer';

type StudioTab = 'courses' | 'guides' | 'coach';

const QUICK_GUIDES = [
  'LLM as a Judge',
  'AI Observability',
  'Context Engineering',
];

const COACH_PROMPTS = [
  'Analyze my skill gaps and tell me what to study next',
  'Build a focused 7-day study schedule from my current progress',
  'Which hands-on project fits my current stage best?',
];

export const LearningStudio: React.FC = () => {
  const {
    state,
    progressSummaryForCoach,
    addCourse,
    toggleCourseLessonDone,
    deleteCourse,
    addGuide,
    deleteGuide,
    appendCoachMessage,
    clearCoachChat,
  } = useApp();

  const [tab, setTab] = useState<StudioTab>('courses');

  // Course Generator state
  const [courseTopic, setCourseTopic] = useState('');
  const [courseLevel, setCourseLevel] = useState<'Beginner' | 'Intermediate' | 'Senior'>(
    'Intermediate'
  );
  const [courseLoading, setCourseLoading] = useState(false);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(
    state.courses[0]?.id ?? null
  );
  const [revealedCheckpoints, setRevealedCheckpoints] = useState<Record<string, boolean>>({});

  // Guide Generator state
  const [guideTopic, setGuideTopic] = useState('');
  const [guideLoading, setGuideLoading] = useState(false);
  const [guideError, setGuideError] = useState<string | null>(null);
  const [activeGuideId, setActiveGuideId] = useState<string | null>(
    state.guides[0]?.id ?? null
  );

  // Career Coach state
  const [coachInput, setCoachInput] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const selectedCourse: GeneratedCourse | undefined =
    state.courses.find((c) => c.id === activeCourseId) ?? state.courses[0];

  const selectedGuide =
    state.guides.find((g) => g.id === activeGuideId) ?? state.guides[0];

  const handleGenerateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTopic.trim() || courseLoading) return;
    setCourseLoading(true);
    setCourseError(null);
    try {
      const data = await generateCourse({ topic: courseTopic.trim(), level: courseLevel });
      const newCourse: GeneratedCourse = {
        id: `course-${Date.now()}`,
        title: data.title,
        level: data.level,
        overview: data.overview,
        estimatedHours: data.estimatedHours,
        createdAt: new Date().toISOString(),
        modules: data.modules,
        completedLessonIds: [],
      };
      addCourse(newCourse);
      setActiveCourseId(newCourse.id);
      setCourseTopic('');
    } catch (err) {
      setCourseError(err instanceof Error ? err.message : 'Failed to generate AI course.');
    } finally {
      setCourseLoading(false);
    }
  };

  const handleGenerateGuide = async (topicOverride?: string) => {
    const target = (topicOverride ?? guideTopic).trim();
    if (!target || guideLoading) return;
    setGuideLoading(true);
    setGuideError(null);
    try {
      const content = await generateDeepDiveGuide({
        topic: target,
        depth: 'Production Senior Engineering Guide',
      });
      const guide = {
        id: `guide-${Date.now()}`,
        topic: target,
        content,
        createdAt: new Date().toISOString(),
      };
      addGuide(guide);
      setActiveGuideId(guide.id);
      if (!topicOverride) setGuideTopic('');
    } catch (err) {
      setGuideError(err instanceof Error ? err.message : 'Failed to generate technical guide.');
    } finally {
      setGuideLoading(false);
    }
  };

  const handleSendCoach = async (promptOverride?: string) => {
    const text = (promptOverride ?? coachInput).trim();
    if (!text || coachLoading) return;
    setCoachInput('');
    setCoachError(null);

    const userMsg = {
      id: `cu-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    };
    appendCoachMessage(userMsg);
    setCoachLoading(true);

    try {
      const reply = await sendSenseiChat({
        mode: 'career_coach',
        progressSummary: progressSummaryForCoach,
        history: [...state.coachChat, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        })),
        message: text,
      });
      appendCoachMessage({
        id: `ca-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Coach could not respond right now.');
    } finally {
      setCoachLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
        <div className="flex items-center gap-3">
          <HankoStamp kanji="学" size="md" variant="outline" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
              AI Learning Studio
            </h1>
            <p className="text-xs sm:text-sm text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
              Generate structured micro-courses, deep-dive technical guides, and study plans tailored to your progress.
            </p>
          </div>
        </div>

        {/* Studio Mode Switcher */}
        <div
          role="tablist"
          aria-label="Learning Studio modes"
          className="inline-flex rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-1 self-start sm:self-auto"
        >
          {(
            [
              { id: 'courses', label: 'AI Courses' },
              { id: 'guides', label: 'Deep-Dive Guides' },
              { id: 'coach', label: 'Personal AI Coach' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                  : 'text-[#6B6A66] dark:text-[#9A9891] hover:text-[#1A1A1D] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: AI COURSE GENERATOR */}
      {tab === 'courses' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateCourse}
            className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5"
          >
            <h2 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Generate a Structured AI Course
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
              Gemini builds a 4-module syllabus with lessons, production code examples, and hands-on checkpoints saved to your library.
            </p>
            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={courseTopic}
                onChange={(e) => setCourseTopic(e.target.value)}
                placeholder='e.g. "Production RAG with Hybrid Search" or "Agent Sandboxing"'
                aria-label="Course topic"
                className="flex-1 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2.5 text-sm text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
              />
              <select
                value={courseLevel}
                onChange={(e) =>
                  setCourseLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Senior')
                }
                aria-label="Course level"
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] focus:border-[#D93829] focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Senior">Senior</option>
              </select>
              <button
                type="submit"
                disabled={courseLoading || !courseTopic.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D93829] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{courseLoading ? 'Designing Course...' : 'Generate Course'}</span>
              </button>
            </div>
          </form>

          <ApiErrorBanner error={courseError} onDismiss={() => setCourseError(null)} />
          {courseLoading && (
            <ZenLoadingSkeleton label="Building structured 4-module AI course syllabus..." lines={6} />
          )}

          {state.courses.length === 0 && !courseLoading ? (
            <div className="rounded-xl border border-dashed border-[#D8D2C6] dark:border-[#2F2F37] bg-white/60 dark:bg-[#19191D]/60 p-10 text-center">
              <GraduationCap className="mx-auto h-7 w-7 text-[#D93829]/70" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                Your Course Library is Ready
              </p>
              <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                Enter any AI engineering topic above to create an interactive course with checkpoints.
              </p>
            </div>
          ) : (
            selectedCourse && (
              <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
                {/* Course Library Rail */}
                <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#6B6A66] dark:text-[#9A9891] px-1">
                    Saved Courses ({state.courses.length})
                  </p>
                  {state.courses.map((c) => {
                    const totalLessons = c.modules.reduce((a, m) => a + m.lessons.length, 0);
                    const pct =
                      totalLessons > 0
                        ? Math.round((c.completedLessonIds.length / totalLessons) * 100)
                        : 0;
                    const active = c.id === selectedCourse.id;
                    return (
                      <div
                        key={c.id}
                        className={`flex items-start justify-between gap-2 rounded-lg p-2.5 transition-colors ${
                          active
                            ? 'bg-[#F7F4EF] dark:bg-[#24242C]'
                            : 'hover:bg-[#FAF8F4] dark:hover:bg-[#1F1F26]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveCourseId(c.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                            {c.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6B6A66] dark:text-[#9A9891] font-mono-tabular">
                            {c.level} · {pct}% complete
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCourse(c.id)}
                          aria-label={`Delete course ${c.title}`}
                          className="text-[#8C8A84] hover:text-[#D93829] p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Course Interactive Reader */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
                    <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                      {selectedCourse.level} ·{' '}
                      <span className="font-mono-tabular">{selectedCourse.estimatedHours}h</span>{' '}
                      estimated · {selectedCourse.modules.length} modules
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                      {selectedCourse.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#52514E] dark:text-[#AEABA3]">
                      {selectedCourse.overview}
                    </p>
                  </div>

                  {selectedCourse.modules.map((mod, mIdx) => {
                    const cpKey = `${selectedCourse.id}-${mod.id}`;
                    const cpOpen = Boolean(revealedCheckpoints[cpKey]);
                    return (
                      <article
                        key={mod.id}
                        className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[11px] font-mono-tabular text-[#D93829] font-semibold">
                              Module 0{mIdx + 1} · {mod.estimatedMinutes}m
                            </p>
                            <h3 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                              {mod.title}
                            </h3>
                            <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                              Objective: {mod.learningObjective}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4 border-t border-[#EFECE5] dark:border-[#26262D] pt-4">
                          {mod.lessons.map((lesson) => {
                            const done = selectedCourse.completedLessonIds.includes(lesson.id);
                            return (
                              <div key={lesson.id} className="space-y-2">
                                <div className="flex items-start justify-between gap-3">
                                  <h4 className="text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                                    {lesson.title}
                                  </h4>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleCourseLessonDone(
                                        selectedCourse.id,
                                        lesson.id,
                                        lesson.title
                                      )
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                      done
                                        ? 'border-[#3E6B48] bg-[#3E6B48]/10 text-[#3E6B48] dark:text-[#7BB888]'
                                        : 'border-[#E5E0D8] dark:border-[#2A2A30] text-[#6B6A66] dark:text-[#9A9891] hover:border-[#3E6B48]'
                                    }`}
                                  >
                                    {done ? (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    ) : (
                                      <Circle className="h-3.5 w-3.5" />
                                    )}
                                    <span>{done ? 'Completed' : 'Mark Done'}</span>
                                  </button>
                                </div>
                                <MarkdownRenderer content={lesson.content} />
                                {lesson.codeExample && (
                                  <MarkdownRenderer
                                    content={`\`\`\`typescript\n${lesson.codeExample}\n\`\`\``}
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Checkpoint */}
                        <div className="rounded-lg bg-[#F7F4EF] dark:bg-[#222228] p-4">
                          <p className="text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                            Module Checkpoint: {mod.checkpointQuestion}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedCheckpoints((prev) => ({
                                ...prev,
                                [cpKey]: !prev[cpKey],
                              }))
                            }
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#D93829] hover:underline"
                          >
                            {cpOpen ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5" />
                                <span>Hide Reference Answer</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" />
                                <span>Reveal Reference Rubric</span>
                              </>
                            )}
                          </button>
                          {cpOpen && (
                            <p className="mt-2 text-xs leading-relaxed text-[#454440] dark:text-[#C5C3BB]">
                              {mod.checkpointRubric}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* MODE 2: DEEP-DIVE GUIDE GENERATOR */}
      {tab === 'guides' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                One-Click Deep-Dive Technical Guides
              </h2>
              <p className="mt-0.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                Generate long-form production guides covering trade-offs, failure modes, and reference code.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#6B6A66] dark:text-[#9A9891]">Quick start:</span>
              {QUICK_GUIDES.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={guideLoading}
                  onClick={() => handleGenerateGuide(topic)}
                  className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#222228] px-3 py-1.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 hover:text-[#D93829] disabled:opacity-50 transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleGenerateGuide();
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={guideTopic}
                onChange={(e) => setGuideTopic(e.target.value)}
                placeholder='Custom topic, e.g. "KV-Cache Prefix Caching in vLLM"'
                aria-label="Guide topic"
                className="flex-1 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2.5 text-sm text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
              />
              <button
                type="submit"
                disabled={guideLoading || !guideTopic.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D93829] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{guideLoading ? 'Writing Guide...' : 'Generate Guide'}</span>
              </button>
            </form>
          </div>

          <ApiErrorBanner error={guideError} onDismiss={() => setGuideError(null)} />
          {guideLoading && (
            <ZenLoadingSkeleton label="Authoring deep-dive engineering guide..." lines={6} />
          )}

          {state.guides.length === 0 && !guideLoading ? (
            <div className="rounded-xl border border-dashed border-[#D8D2C6] dark:border-[#2F2F37] bg-white/60 dark:bg-[#19191D]/60 p-10 text-center">
              <FileText className="mx-auto h-7 w-7 text-[#D93829]/70" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                No Saved Guides Yet
              </p>
              <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                Click one of the quick-start topics above or enter any architecture concept.
              </p>
            </div>
          ) : (
            selectedGuide && (
              <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
                <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#6B6A66] dark:text-[#9A9891] px-1">
                    Saved Guides ({state.guides.length})
                  </p>
                  {state.guides.map((g) => (
                    <div
                      key={g.id}
                      className={`flex items-center justify-between gap-2 rounded-lg p-2.5 ${
                        g.id === selectedGuide.id
                          ? 'bg-[#F7F4EF] dark:bg-[#24242C]'
                          : 'hover:bg-[#FAF8F4] dark:hover:bg-[#1F1F26]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveGuideId(g.id)}
                        className="truncate text-left text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC] flex-1"
                      >
                        {g.topic}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGuide(g.id)}
                        aria-label={`Delete guide ${g.topic}`}
                        className="text-[#8C8A84] hover:text-[#D93829] p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <article className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
                  <h2 className="text-xl font-bold text-[#1A1A1D] dark:text-[#F3F1EC] pb-3 border-b border-[#EFECE5] dark:border-[#26262D]">
                    {selectedGuide.topic}
                  </h2>
                  <MarkdownRenderer content={selectedGuide.content} className="mt-4" />
                </article>
              </div>
            )
          )}
        </div>
      )}

      {/* MODE 3: PERSONAL AI CAREER COACH */}
      {tab === 'coach' && (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-start">
          {/* Live Context Snapshot */}
          <aside className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <HankoStamp kanji="師" size="xs" variant="filled" />
              <h2 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                Live Progress Context
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[#6B6A66] dark:text-[#9A9891]">
              Your AI Career Coach reads your exact completed stages, weakest skills, streak, and quizzes from local storage on every turn.
            </p>
            <pre className="whitespace-pre-wrap rounded-lg bg-[#F7F4EF] dark:bg-[#141417] p-3 text-[11px] font-mono leading-relaxed text-[#3E3D3A] dark:text-[#BEBCB4] max-h-72 overflow-y-auto">
              {progressSummaryForCoach}
            </pre>
            {state.coachChat.length > 0 && (
              <button
                type="button"
                onClick={clearCoachChat}
                className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] px-3 py-2 text-xs font-medium text-[#6B6A66] hover:text-[#D93829] hover:border-[#D93829]/50 transition-colors"
              >
                Reset Coach Thread
              </button>
            )}
          </aside>

          {/* Coach Conversation */}
          <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 flex flex-col gap-4 min-h-[480px] justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {COACH_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={coachLoading}
                    onClick={() => handleSendCoach(p)}
                    className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#222228] px-3 py-1.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 hover:text-[#D93829] transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <ApiErrorBanner error={coachError} onDismiss={() => setCoachError(null)} />

              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {state.coachChat.length === 0 ? (
                  <div className="rounded-lg bg-[#FAF8F4] dark:bg-[#141417] p-6 text-center">
                    <p className="text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                      Ask your Personal AI Career Coach
                    </p>
                    <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                      Get weekly study plans, skill-gap diagnostics, and portfolio strategy grounded in your roadmap telemetry.
                    </p>
                  </div>
                ) : (
                  state.coachChat.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-4 ${
                        m.role === 'user'
                          ? 'ml-10 border-[#D93829]/30 bg-[#FFFDFB] dark:bg-[#221A1A]'
                          : 'mr-6 border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417]'
                      }`}
                    >
                      <p className="mb-1 text-[11px] font-semibold text-[#6B6A66] dark:text-[#9A9891]">
                        {m.role === 'user' ? 'You' : 'Career Coach (師)'}
                      </p>
                      <MarkdownRenderer content={m.content} />
                    </div>
                  ))
                )}
                {coachLoading && <ZenLoadingSkeleton label="Analyzing your progress..." lines={4} />}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendCoach();
              }}
              className="flex items-center gap-2 border-t border-[#EFECE5] dark:border-[#26262D] pt-4"
            >
              <input
                type="text"
                value={coachInput}
                onChange={(e) => setCoachInput(e.target.value)}
                placeholder="Ask for a weekly study plan, interview prep advice, or gap review..."
                aria-label="Ask AI Career Coach"
                className="flex-1 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2.5 text-sm text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
              />
              <button
                type="submit"
                disabled={coachLoading || !coachInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D93829] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

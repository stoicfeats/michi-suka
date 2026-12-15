import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  MessageSquare,
  NotebookPen,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  generateDeepDiveGuide,
  generateTopicQuiz,
  sendSenseiChat,
} from '../services/geminiService';
import type { GeneratedQuiz, NodeStatus } from '../types';
import { ApiErrorBanner, ZenLoadingSkeleton } from './ApiErrorBanner';
import { HankoStamp } from './HankoStamp';
import { MarkdownRenderer } from './MarkdownRenderer';

type DrawerTab = 'lesson' | 'sensei' | 'quiz' | 'notes';

const QUICK_PROMPTS = [
  'Explain with an analogy',
  'Show production code pattern',
  'What are common failure modes?',
];

export const NodeDrawer: React.FC = () => {
  const {
    state,
    activeRoadmap,
    selectedNodeId,
    closeNodeDrawer,
    setNodeStatus,
    setNodeNote,
    saveNodeDeepDive,
    appendNodeChatMessage,
    clearNodeChat,
    recordQuizPassed,
    progressSummaryForCoach,
  } = useApp();

  const [activeTab, setActiveTab] = useState<DrawerTab>('lesson');

  // Lesson Deep-Dive state
  const [deepDiveLoading, setDeepDiveLoading] = useState(false);
  const [deepDiveError, setDeepDiveError] = useState<string | null>(null);

  // Sensei chat state
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Quiz state
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Notes preview toggle
  const [notesPreview, setNotesPreview] = useState(false);

  const found = useMemo(() => {
    if (!selectedNodeId) return null;
    for (const stage of activeRoadmap.stages) {
      const node = stage.nodes.find((n) => n.id === selectedNodeId);
      if (node) return { stage, node };
    }
    return null;
  }, [activeRoadmap, selectedNodeId]);

  // Reset transient tab state when switching nodes
  useEffect(() => {
    setActiveTab('lesson');
    setDeepDiveError(null);
    setChatError(null);
    setQuiz(null);
    setQuizError(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setNotesPreview(false);
  }, [selectedNodeId]);

  // Close on Escape
  useEffect(() => {
    if (!selectedNodeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNodeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNodeId, closeNodeDrawer]);

  useEffect(() => {
    if (activeTab === 'sensei') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.nodeChats, selectedNodeId, activeTab]);

  if (!found) return null;

  const { stage, node } = found;
  const status: NodeStatus = state.nodeStatuses[node.id] ?? 'not_started';
  const savedDeepDive = state.nodeDeepDives[node.id];
  const nodeChatHistory = state.nodeChats[node.id] ?? [];
  const nodeNote = state.nodeNotes[node.id] ?? '';

  const handleGenerateDeepDive = async () => {
    setDeepDiveLoading(true);
    setDeepDiveError(null);
    try {
      const content = await generateDeepDiveGuide({
        topic: node.title,
        stageTitle: stage.title,
        summary: node.summary,
        depth: node.difficulty,
      });
      saveNodeDeepDive(node.id, content);
    } catch (err) {
      setDeepDiveError(err instanceof Error ? err.message : 'Failed to generate deep-dive guide.');
    } finally {
      setDeepDiveLoading(false);
    }
  };

  const handleSendChat = async (promptOverride?: string) => {
    const text = (promptOverride ?? chatInput).trim();
    if (!text || chatLoading) return;

    setChatInput('');
    setChatError(null);

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    };
    appendNodeChatMessage(node.id, userMsg);
    setChatLoading(true);

    try {
      const reply = await sendSenseiChat({
        mode: 'node_tutor',
        nodeContext: {
          title: node.title,
          stageTitle: stage.title,
          summary: node.summary,
          difficulty: node.difficulty,
        },
        progressSummary: progressSummaryForCoach,
        history: [...nodeChatHistory, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        })),
        message: text,
      });

      appendNodeChatMessage(node.id, {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'AI Sensei could not reply right now.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleStartQuiz = async () => {
    setQuizLoading(true);
    setQuizError(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    try {
      const data = await generateTopicQuiz({
        topic: node.title,
        context: `${stage.title}: ${node.coreConcept}`,
        questionCount: 4,
        difficulty: node.difficulty,
      });
      setQuiz(data);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Could not generate quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!quiz) return;
    setQuizSubmitted(true);
    const correct = quiz.questions.filter(
      (q) => selectedAnswers[q.id] === q.correctIndex
    ).length;
    const pct = Math.round((correct / Math.max(quiz.questions.length, 1)) * 100);
    if (pct >= 70) {
      recordQuizPassed(node.title);
    }
  };

  const quizCorrectCount = quiz
    ? quiz.questions.filter((q) => selectedAnswers[q.id] === q.correctIndex).length
    : 0;
  const quizPercent = quiz
    ? Math.round((quizCorrectCount / Math.max(quiz.questions.length, 1)) * 100)
    : 0;

  const statusOptions: Array<{ id: NodeStatus; label: string }> = [
    { id: 'not_started', label: 'Not Started' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'done', label: 'Done (済)' },
    { id: 'skipped', label: 'Skipped' },
  ];

  const tabs: Array<{ id: DrawerTab; label: string; kanji: string }> = [
    { id: 'lesson', label: 'Lesson', kanji: '学' },
    { id: 'sensei', label: 'AI Sensei', kanji: '師' },
    { id: 'quiz', label: 'Quiz', kanji: '試' },
    { id: 'notes', label: 'My Notes', kanji: '記' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-node-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={closeNodeDrawer}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 flex h-full w-full max-w-[720px] flex-col border-l border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] shadow-2xl">
        {/* Drawer Header */}
        <div className="border-b border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                Stage {String(stage.number).padStart(2, '0')} · {stage.title} · {node.difficulty} ·{' '}
                <span className="font-mono-tabular">{node.estimatedMinutes}m</span>
              </p>
              <div className="mt-1 flex items-center gap-2.5">
                <h2
                  id="drawer-node-title"
                  className="text-lg font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]"
                >
                  {node.title}
                </h2>
                {status === 'done' && (
                  <HankoStamp kanji="済" size="xs" variant="outline" className="-rotate-6" />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={closeNodeDrawer}
              className="rounded-lg p-1.5 text-[#6B6A66] hover:bg-[#F7F4EF] hover:text-[#1A1A1D] dark:text-[#9A9891] dark:hover:bg-[#232329] dark:hover:text-white transition-colors"
              aria-label="Close learning drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Status Selector */}
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Node completion status">
            {statusOptions.map((opt) => {
              const active = status === opt.id;
              const activeStyle =
                opt.id === 'done'
                  ? 'bg-[#3E6B48] text-white border-[#3E6B48]'
                  : opt.id === 'in_progress'
                  ? 'bg-[#C8963E] text-white border-[#C8963E]'
                  : opt.id === 'skipped'
                  ? 'bg-[#8C8A84] text-white border-[#8C8A84]'
                  : 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113] border-transparent';

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNodeStatus(node.id, opt.id, node.title)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? activeStyle
                      : 'border-[#E5E0D8] dark:border-[#2A2A30] bg-transparent text-[#6B6A66] dark:text-[#9A9891] hover:border-[#D93829]/50 hover:text-[#1A1A1D] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* 4-Tab Bar */}
          <div role="tablist" className="mt-4 flex items-center gap-1 border-t border-[#ECE7DF] dark:border-[#25252C] pt-3">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#F7F4EF] dark:bg-[#23232A] text-[#D93829]'
                      : 'text-[#6B6A66] dark:text-[#9A9891] hover:text-[#1A1A1D] dark:hover:text-white'
                  }`}
                >
                  <span className="font-jp">{tab.kanji}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* TAB 1: LESSON */}
          {activeTab === 'lesson' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 space-y-4">
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-[#D93829]">
                    Core Concept
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#2C2B29] dark:text-[#DCDBD5]">
                    {node.coreConcept}
                  </p>
                </div>

                <div className="border-t border-[#EFECE5] dark:border-[#26262D] pt-4">
                  <h3 className="text-xs font-semibold tracking-wide text-[#1A1A1D] dark:text-[#F3F1EC]">
                    Why It Matters
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A4945] dark:text-[#B8B6AE]">
                    {node.whyItMatters}
                  </p>
                </div>

                <div className="border-t border-[#EFECE5] dark:border-[#26262D] pt-4">
                  <h3 className="text-xs font-semibold tracking-wide text-[#3E6B48] dark:text-[#7BB888]">
                    Production Mental Model
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A4945] dark:text-[#B8B6AE]">
                    {node.productionMentalModel}
                  </p>
                </div>
              </section>

              {/* Starter Code / Architecture Snippet */}
              {node.codeSnippet && (
                <section>
                  <h3 className="text-xs font-semibold text-[#6B6A66] dark:text-[#9A9891] mb-1">
                    Reference Code Pattern
                  </h3>
                  <MarkdownRenderer
                    content={`\`\`\`${node.codeLanguage || 'typescript'}\n${node.codeSnippet}\n\`\`\``}
                  />
                </section>
              )}

              {/* Key Takeaways */}
              {node.keyTakeaways.length > 0 && (
                <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
                  <h3 className="text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                    Key Production Takeaways
                  </h3>
                  <ul className="mt-2.5 space-y-2 list-disc pl-5 marker:text-[#D93829]">
                    {node.keyTakeaways.map((item, idx) => (
                      <li
                        key={idx}
                        className="text-sm leading-relaxed text-[#3D3C38] dark:text-[#CFCBC3]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Gemini Deep-Dive Guide Expansion */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                      Deep-Dive Engineering Guide
                    </h3>
                    <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                      Expand with real-world trade-offs, failure modes, and senior patterns via Gemini.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateDeepDive}
                    disabled={deepDiveLoading}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D93829] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {deepDiveLoading
                        ? 'Generating...'
                        : savedDeepDive
                        ? 'Regenerate Deep-Dive'
                        : 'Generate Deep-Dive Guide'}
                    </span>
                  </button>
                </div>

                <ApiErrorBanner error={deepDiveError} onDismiss={() => setDeepDiveError(null)} />

                {deepDiveLoading && (
                  <ZenLoadingSkeleton label="Drafting production deep-dive guide..." lines={6} />
                )}

                {savedDeepDive && !deepDiveLoading && (
                  <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
                    <MarkdownRenderer content={savedDeepDive} />
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: AI SENSEI */}
          {activeTab === 'sensei' && (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HankoStamp kanji="師" size="xs" variant="filled" />
                    <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                      Contextual tutor loaded with <strong className="text-[#1A1A1D] dark:text-[#F3F1EC]">{node.title}</strong> and your live progress.
                    </p>
                  </div>
                  {nodeChatHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={() => clearNodeChat(node.id)}
                      className="inline-flex items-center gap-1 text-xs text-[#6B6A66] hover:text-[#D93829] transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                {/* Quick Prompts */}
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={chatLoading}
                      onClick={() => handleSendChat(q)}
                      className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-1.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 hover:text-[#D93829] disabled:opacity-50 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <ApiErrorBanner error={chatError} onDismiss={() => setChatError(null)} />

                {/* Message Thread */}
                <div className="space-y-3">
                  {nodeChatHistory.length === 0 ? (
                    <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 text-center">
                      <MessageSquare
                        className="mx-auto h-6 w-6 text-[#D93829]/70"
                        aria-hidden="true"
                      />
                      <p className="mt-2 text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                        Ask MICHI Sensei anything about {node.title}
                      </p>
                      <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                        Tap one of the quick-prompts above or type your own engineering question below.
                      </p>
                    </div>
                  ) : (
                    nodeChatHistory.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl border p-4 ${
                          msg.role === 'user'
                            ? 'ml-8 border-[#D93829]/30 bg-[#FFFDFB] dark:bg-[#221A1A]'
                            : 'mr-4 border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D]'
                        }`}
                      >
                        <p className="mb-1 text-[11px] font-semibold text-[#6B6A66] dark:text-[#9A9891]">
                          {msg.role === 'user' ? 'You' : 'MICHI Sensei (師)'}
                        </p>
                        <MarkdownRenderer content={msg.content} />
                      </div>
                    ))
                  )}

                  {chatLoading && <ZenLoadingSkeleton label="MICHI Sensei is composing..." lines={3} />}
                  <div ref={chatEndRef} />
                </div>
              </div>

              {/* Sticky Input Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChat();
                }}
                className="sticky bottom-0 flex items-center gap-2 border-t border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] pt-3"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Ask Sensei about ${node.title}...`}
                  aria-label="Message AI Sensei"
                  className="flex-1 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3.5 py-2.5 text-sm text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D93829] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: QUIZ */}
          {activeTab === 'quiz' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
                <div>
                  <h3 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                    Mastery Verification Quiz
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                    4 structured production-scenario MCQs generated via Gemini. Score 70%+ to stamp Done (済).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  disabled={quizLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D93829] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${quizLoading ? 'animate-spin' : ''}`} />
                  <span>{quiz ? 'New Quiz' : 'Generate Quiz'}</span>
                </button>
              </div>

              <ApiErrorBanner error={quizError} onDismiss={() => setQuizError(null)} />
              {quizLoading && <ZenLoadingSkeleton label="Generating structured MCQ quiz..." lines={5} />}

              {quiz && !quizLoading && (
                <div className="space-y-4">
                  {quiz.questions.map((q, qIdx) => {
                    const picked = selectedAnswers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5"
                      >
                        <p className="text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                          <span className="font-mono-tabular text-[#D93829] mr-1.5">
                            0{qIdx + 1}.
                          </span>
                          {q.question}
                        </p>

                        <div className="mt-3 space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const isPicked = picked === optIdx;
                            const isCorrect = q.correctIndex === optIdx;

                            let optionClasses =
                              'border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#1E1E24] text-[#1A1A1D] dark:text-[#E7E5DE] hover:border-[#D93829]/50';
                            if (quizSubmitted) {
                              if (isCorrect) {
                                optionClasses =
                                  'border-[#3E6B48] bg-[#3E6B48]/10 text-[#284A30] dark:text-[#98CFA2]';
                              } else if (isPicked && !isCorrect) {
                                optionClasses =
                                  'border-[#D93829] bg-[#D93829]/10 text-[#9E2419] dark:text-[#F4A29A]';
                              }
                            } else if (isPicked) {
                              optionClasses =
                                'border-[#D93829] bg-[#D93829]/8 text-[#1A1A1D] dark:text-white';
                            }

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() =>
                                  setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                }
                                className={`flex w-full items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors ${optionClasses}`}
                              >
                                <span className="font-mono-tabular font-semibold shrink-0">
                                  {String.fromCharCode(65 + optIdx)}.
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>

                        {quizSubmitted && (
                          <div className="mt-3 rounded-lg bg-[#F7F4EF] dark:bg-[#222228] p-3 text-xs leading-relaxed text-[#454440] dark:text-[#C5C3BB]">
                            <strong className="text-[#1A1A1D] dark:text-[#F3F1EC]">
                              Explanation:{' '}
                            </strong>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!quizSubmitted ? (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      disabled={Object.keys(selectedAnswers).length < quiz.questions.length}
                      className="w-full rounded-lg bg-[#1A1A1D] dark:bg-[#F3F1EC] px-4 py-3 text-xs font-semibold text-white dark:text-[#111113] hover:opacity-90 disabled:opacity-45 transition-opacity"
                    >
                      Grade Quiz ({Object.keys(selectedAnswers).length}/{quiz.questions.length}{' '}
                      answered)
                    </button>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
                      <div>
                        <p className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                          Score: <span className="font-mono-tabular">{quizPercent}%</span> (
                          {quizCorrectCount}/{quiz.questions.length} correct)
                        </p>
                        <p className="mt-0.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                          {quizPercent >= 70
                            ? 'Passed! You have demonstrated production grasp of this concept.'
                            : 'Review the explanations above and retry to reach 70%+.'}
                        </p>
                      </div>

                      {quizPercent >= 70 && status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => setNodeStatus(node.id, 'done', node.title)}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#3E6B48] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#32593B] transition-colors whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Stamp as Done (済)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MY NOTES */}
          {activeTab === 'notes' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <NotebookPen className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                    Personal Study Scratchpad
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#6B6A66] dark:text-[#9A9891]">
                    Auto-saved locally
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotesPreview((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-2.5 py-1 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC]"
                  >
                    {notesPreview ? (
                      <>
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {notesPreview ? (
                <div className="min-h-[340px] rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
                  {nodeNote.trim() ? (
                    <MarkdownRenderer content={nodeNote} />
                  ) : (
                    <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                      No notes written for this node yet.
                    </p>
                  )}
                </div>
              ) : (
                <textarea
                  value={nodeNote}
                  onChange={(e) => setNodeNote(node.id, e.target.value)}
                  rows={16}
                  aria-label={`Personal study notes for ${node.title}`}
                  placeholder={`Write your Markdown notes, architecture sketches, and key takeaways for ${node.title}...\n\nExample:\n## Key Takeaway\n- Always measure TTFT separately from decode throughput.\n- Cache static system prompts at the prefix.`}
                  className="w-full rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-4 font-mono text-[13px] leading-relaxed text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

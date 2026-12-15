import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  Swords,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  evaluateMockInterview,
  generateInterviewQuestion,
  generateTopicQuiz,
} from '../services/geminiService';
import type { GeneratedQuiz, InterviewScorecard, InterviewTurn } from '../types';
import { ApiErrorBanner, ZenLoadingSkeleton } from './ApiErrorBanner';
import { HankoStamp } from './HankoStamp';

type ArenaMode = 'quizzer' | 'interview';

export const InterviewArena: React.FC = () => {
  const { activeRoadmap, recordQuizPassed } = useApp();
  const [mode, setMode] = useState<ArenaMode>('quizzer');

  // Topic Quizzer state
  const [selectedStageId, setSelectedStageId] = useState(
    activeRoadmap.stages[0]?.id ?? ''
  );
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Mock Interview state
  const [roleLevel, setRoleLevel] = useState<'Mid-Level AI Engineer' | 'Senior AI Engineer'>(
    'Mid-Level AI Engineer'
  );
  const [topicFocus, setTopicFocus] = useState('Full-Stack AI Engineering');
  const [interviewStatus, setInterviewStatus] = useState<'idle' | 'active' | 'evaluating' | 'scored'>('idle');
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [answerDraft, setAnswerDraft] = useState('');
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [scorecard, setScorecard] = useState<InterviewScorecard | null>(null);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);

  // Quiz timer
  useEffect(() => {
    if (!quiz || quizSubmitted) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [quiz, quizSubmitted]);

  const activeStage =
    activeRoadmap.stages.find((s) => s.id === selectedStageId) ?? activeRoadmap.stages[0];

  const handleStartStageQuiz = async () => {
    if (!activeStage) return;
    setQuizLoading(true);
    setQuizError(null);
    setQuiz(null);
    setAnswers({});
    setQuizSubmitted(false);
    setElapsedSec(0);
    try {
      const data = await generateTopicQuiz({
        topic: `Stage ${activeStage.number}: ${activeStage.title}`,
        context: activeStage.nodes.map((n) => n.title).join(', '),
        questionCount: 5,
        difficulty: 'Intermediate to Advanced',
      });
      setQuiz(data);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Could not generate timed quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!quiz || !activeStage) return;
    setQuizSubmitted(true);
    const correct = quiz.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const pct = Math.round((correct / Math.max(quiz.questions.length, 1)) * 100);
    if (pct >= 70) {
      recordQuizPassed(`Stage ${activeStage.number}: ${activeStage.title}`);
    }
  };

  // Mock Interview Handlers
  const handleStartInterview = async () => {
    setInterviewLoading(true);
    setInterviewError(null);
    setTurns([]);
    setScorecard(null);
    setAnswerDraft('');
    try {
      const q1 = await generateInterviewQuestion({
        level: roleLevel,
        topicFocus,
        questionNumber: 1,
        previousTurns: [],
      });
      setCurrentQuestion(q1);
      setInterviewStatus('active');
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : 'Failed to start mock interview.');
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleSubmitInterviewAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerDraft.trim() || interviewLoading) return;

    const updatedTurns: InterviewTurn[] = [
      ...turns,
      { question: currentQuestion, answer: answerDraft.trim() },
    ];
    setTurns(updatedTurns);
    setAnswerDraft('');
    setInterviewError(null);

    if (updatedTurns.length >= 4) {
      setInterviewStatus('evaluating');
      setInterviewLoading(true);
      try {
        const result = await evaluateMockInterview({
          level: roleLevel,
          topicFocus,
          turns: updatedTurns,
        });
        setScorecard(result);
        setInterviewStatus('scored');
        if (result.overallScore >= 70) {
          recordQuizPassed(`Mock Interview (${roleLevel})`);
        }
      } catch (err) {
        setInterviewError(err instanceof Error ? err.message : 'Failed to grade interview.');
        setInterviewStatus('active');
      } finally {
        setInterviewLoading(false);
      }
      return;
    }

    setInterviewLoading(true);
    try {
      const nextQ = await generateInterviewQuestion({
        level: roleLevel,
        topicFocus,
        questionNumber: updatedTurns.length + 1,
        previousTurns: updatedTurns,
      });
      setCurrentQuestion(nextQ);
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : 'Failed to generate next question.');
    } finally {
      setInterviewLoading(false);
    }
  };

  const quizCorrect = quiz
    ? quiz.questions.filter((q) => answers[q.id] === q.correctIndex).length
    : 0;
  const quizPct = quiz
    ? Math.round((quizCorrect / Math.max(quiz.questions.length, 1)) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
        <div className="flex items-center gap-3">
          <HankoStamp kanji="試" size="md" variant="outline" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
              Quiz & Mock Interview Arena
            </h1>
            <p className="text-xs sm:text-sm text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
              Timed 5-question stage drills and realistic 4-question AI Engineer technical interviews with rubric scorecards.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Arena mode"
          className="inline-flex rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-1 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'quizzer'}
            onClick={() => setMode('quizzer')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'quizzer'
                ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                : 'text-[#6B6A66] dark:text-[#9A9891]'
            }`}
          >
            Topic Quizzer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'interview'}
            onClick={() => setMode('interview')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'interview'
                ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                : 'text-[#6B6A66] dark:text-[#9A9891]'
            }`}
          >
            AI Mock Interview
          </button>
        </div>
      </div>

      {/* MODE 1: TOPIC QUIZZER */}
      {mode === 'quizzer' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 flex flex-col sm:flex-row sm:items-end gap-4 justify-between">
            <label className="flex-1 flex flex-col gap-1.5 text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              <span>Select Roadmap Stage</span>
              <select
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(e.target.value)}
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2.5 text-sm font-medium text-[#1A1A1D] dark:text-[#F3F1EC] focus:border-[#D93829] focus:outline-none"
              >
                {activeRoadmap.stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    Stage {String(s.number).padStart(2, '0')} — {s.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-3">
              {quiz && (
                <div className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#6B6A66] dark:text-[#9A9891]">
                  <Clock className="h-3.5 w-3.5 text-[#D93829]" />
                  <span>
                    {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                    {String(elapsedSec % 60).padStart(2, '0')}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={handleStartStageQuiz}
                disabled={quizLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D93829] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${quizLoading ? 'animate-spin' : ''}`} />
                <span>{quiz ? 'New 5-Question Quiz' : 'Start 5-Question Quiz'}</span>
              </button>
            </div>
          </div>

          <ApiErrorBanner error={quizError} onDismiss={() => setQuizError(null)} />
          {quizLoading && (
            <ZenLoadingSkeleton label="Preparing 5 production-level stage questions..." lines={6} />
          )}

          {quiz && !quizLoading && (
            <div className="space-y-4">
              {quiz.questions.map((q, idx) => {
                const picked = answers[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5"
                  >
                    <p className="text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                      <span className="font-mono-tabular text-[#D93829] mr-2">0{idx + 1}.</span>
                      {q.question}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = picked === optIdx;
                        const isCorrect = q.correctIndex === optIdx;
                        let style =
                          'border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] text-[#1A1A1D] dark:text-[#E7E5DE] hover:border-[#D93829]/50';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style =
                              'border-[#3E6B48] bg-[#3E6B48]/10 text-[#284A30] dark:text-[#98CFA2]';
                          } else if (isPicked && !isCorrect) {
                            style =
                              'border-[#D93829] bg-[#D93829]/10 text-[#9E2419] dark:text-[#F4A29A]';
                          }
                        } else if (isPicked) {
                          style = 'border-[#D93829] bg-[#D93829]/8 text-[#1A1A1D] dark:text-white';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: optIdx }))}
                            className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors ${style}`}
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
                      <p className="mt-3 rounded-lg bg-[#F7F4EF] dark:bg-[#222228] p-3 text-xs leading-relaxed text-[#454440] dark:text-[#C5C3BB]">
                        <strong className="text-[#1A1A1D] dark:text-[#F3F1EC]">Explanation: </strong>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              {!quizSubmitted ? (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(answers).length < quiz.questions.length}
                  className="w-full rounded-lg bg-[#1A1A1D] dark:bg-[#F3F1EC] py-3 text-xs font-semibold text-white dark:text-[#111113] disabled:opacity-45 transition-opacity"
                >
                  Submit Timed Quiz ({Object.keys(answers).length}/{quiz.questions.length} answered)
                </button>
              ) : (
                <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                      Final Score: <span className="font-mono-tabular">{quizPct}%</span> (
                      {quizCorrect}/{quiz.questions.length}) in{' '}
                      <span className="font-mono-tabular">{elapsedSec}s</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                      {quizPct >= 70
                        ? 'Passed and logged to your Progress Hub.'
                        : 'Review the explanations and run another round to pass 70%.'}
                    </p>
                  </div>
                  {quizPct >= 70 && <HankoStamp kanji="済" size="sm" variant="outline" />}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: AI MOCK INTERVIEWER */}
      {mode === 'interview' && (
        <div className="space-y-5">
          {/* Config Bar */}
          <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-4 items-end">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              <span>Role Level</span>
              <select
                value={roleLevel}
                disabled={interviewStatus === 'active'}
                onChange={(e) =>
                  setRoleLevel(
                    e.target.value as 'Mid-Level AI Engineer' | 'Senior AI Engineer'
                  )
                }
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3 py-2.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC]"
              >
                <option value="Mid-Level AI Engineer">Mid-Level AI Engineer</option>
                <option value="Senior AI Engineer">Senior AI Engineer</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              <span>Topic Focus</span>
              <select
                value={topicFocus}
                disabled={interviewStatus === 'active'}
                onChange={(e) => setTopicFocus(e.target.value)}
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3 py-2.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC]"
              >
                <option value="Full-Stack AI Engineering">Full-Stack AI Engineering</option>
                {activeRoadmap.stages.map((s) => (
                  <option key={s.id} value={s.title}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleStartInterview}
              disabled={interviewLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D93829] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>
                {interviewStatus === 'idle' ? 'Begin 4-Question Interview' : 'Restart Interview'}
              </span>
            </button>
          </div>

          <ApiErrorBanner error={interviewError} onDismiss={() => setInterviewError(null)} />

          {interviewLoading && (
            <ZenLoadingSkeleton
              label={
                interviewStatus === 'evaluating'
                  ? 'Scoring Technical Depth, System Design, and Production Trade-offs...'
                  : 'Interviewer is formulating the next question...'
              }
              lines={4}
            />
          )}

          {/* Previous Completed Turns */}
          {turns.length > 0 && (
            <div className="space-y-3">
              {turns.map((turn, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 space-y-2.5"
                >
                  <p className="text-xs font-mono-tabular font-semibold text-[#D93829]">
                    Question 0{idx + 1} of 04
                  </p>
                  <p className="text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                    {turn.question}
                  </p>
                  <div className="rounded-lg bg-[#FAF8F4] dark:bg-[#141417] p-3 text-xs leading-relaxed text-[#3E3D3A] dark:text-[#CECBC3]">
                    <strong className="text-[#1A1A1D] dark:text-[#F3F1EC]">Your Answer: </strong>
                    {turn.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Active Question Prompt & Answer Composer */}
          {interviewStatus === 'active' && !interviewLoading && (
            <form
              onSubmit={handleSubmitInterviewAnswer}
              className="rounded-xl border border-[#D93829]/45 bg-white dark:bg-[#19191D] p-6 space-y-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono-tabular font-semibold text-[#D93829]">
                  Question 0{turns.length + 1} of 04
                </span>
                <span className="text-[#6B6A66] dark:text-[#9A9891]">
                  {roleLevel} · {topicFocus}
                </span>
              </div>
              <p className="text-base font-bold leading-snug text-[#1A1A1D] dark:text-[#F3F1EC]">
                {currentQuestion}
              </p>
              <textarea
                rows={5}
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                aria-label="Your interview answer"
                placeholder="Explain your architecture, trade-offs, latency/cost choices, and edge-case mitigations clearly..."
                className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] p-3.5 text-sm leading-relaxed text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!answerDraft.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1A1A1D] dark:bg-[#F3F1EC] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#111113] disabled:opacity-45 transition-opacity"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {turns.length === 3 ? 'Submit Final Answer & Get Scorecard' : 'Submit Answer'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* Final Structured Rubric Scorecard */}
          {interviewStatus === 'scored' && scorecard && (
            <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EFECE5] dark:border-[#26262D]">
                <div>
                  <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                    Interview Scorecard · {roleLevel} · {topicFocus}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                    {scorecard.verdict}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4945] dark:text-[#B8B6AE]">
                    {scorecard.executiveSummary}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-4xl font-bold font-mono-tabular text-[#D93829]">
                    {scorecard.overallScore}
                  </span>
                  <span className="block text-xs text-[#6B6A66] dark:text-[#9A9891]">/ 100</span>
                </div>
              </div>

              {/* 3 Rubric Dimensions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Technical Depth', score: scorecard.technicalDepth },
                  { label: 'System Design', score: scorecard.systemDesign },
                  { label: 'Production Trade-offs', score: scorecard.productionTradeoffs },
                ].map((dim) => (
                  <div
                    key={dim.label}
                    className="rounded-lg bg-[#FAF8F4] dark:bg-[#141417] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#6B6A66] dark:text-[#9A9891]">
                        {dim.label}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                        {dim.score}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#E5E0D8] dark:bg-[#2A2A30] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#3E6B48]"
                        style={{ width: `${Math.min(Math.max(dim.score, 0), 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Strengths, Improvements, Topics to Review */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                <div>
                  <h3 className="font-bold text-[#3E6B48] dark:text-[#7BB888] mb-2">Strengths</h3>
                  <ul className="space-y-1.5 list-disc pl-4 text-[#3D3C38] dark:text-[#CFCBC3]">
                    {scorecard.strengths.map((s, i) => (
                      <li key={i} className="leading-relaxed">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold text-[#C8963E] mb-2">Areas to Strengthen</h3>
                  <ul className="space-y-1.5 list-disc pl-4 text-[#3D3C38] dark:text-[#CFCBC3]">
                    {scorecard.improvements.map((s, i) => (
                      <li key={i} className="leading-relaxed">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold text-[#D93829] mb-2">Specific Topics to Review</h3>
                  <ul className="space-y-1.5 text-[#3D3C38] dark:text-[#CFCBC3]">
                    {scorecard.topicsToReview.map((t, i) => (
                      <li key={i} className="flex items-start gap-1.5 leading-relaxed">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#D93829]" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

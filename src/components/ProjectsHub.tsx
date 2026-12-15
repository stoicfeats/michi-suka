import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Sparkles,
  Square,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INITIAL_PROJECTS } from '../data/aiEngineerRoadmap';
import { reviewProjectArchitecture } from '../services/geminiService';
import type { Difficulty } from '../types';
import { ApiErrorBanner, ZenLoadingSkeleton } from './ApiErrorBanner';
import { HankoStamp } from './HankoStamp';
import { MarkdownRenderer } from './MarkdownRenderer';

export const ProjectsHub: React.FC = () => {
  const {
    state,
    toggleProjectMilestone,
    setProjectSubmission,
    setProjectReview,
  } = useApp();

  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    if (difficultyFilter === 'All') return INITIAL_PROJECTS;
    return INITIAL_PROJECTS.filter((p) => p.difficulty === difficultyFilter);
  }, [difficultyFilter]);

  const activeProject = useMemo(
    () => INITIAL_PROJECTS.find((p) => p.id === selectedProjectId) ?? null,
    [selectedProjectId]
  );

  const handleRequestReview = async () => {
    if (!activeProject || reviewLoading) return;
    const submission = (state.projectSubmissions[activeProject.id] ?? '').trim();
    if (!submission) {
      setReviewError('Paste your architecture notes, schema, or code snippet before requesting a review.');
      return;
    }

    setReviewLoading(true);
    setReviewError(null);
    try {
      const review = await reviewProjectArchitecture({
        projectTitle: activeProject.title,
        projectRequirements: activeProject.requirements,
        submission,
      });
      setProjectReview(activeProject.id, review);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Architecture review failed.');
    } finally {
      setReviewLoading(false);
    }
  };

  if (activeProject) {
    const doneIds = state.projectMilestonesDone[activeProject.id] ?? [];
    const pct = Math.round((doneIds.length / Math.max(activeProject.milestones.length, 1)) * 100);
    const submission = state.projectSubmissions[activeProject.id] ?? '';
    const savedReview = state.projectReviews[activeProject.id];

    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8 pb-20 space-y-6">
        <button
          type="button"
          onClick={() => {
            setSelectedProjectId(null);
            setReviewError(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6A66] dark:text-[#9A9891] hover:text-[#D93829] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to All Projects</span>
        </button>

        {/* Project Workspace Header */}
        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                {activeProject.difficulty} ·{' '}
                <span className="font-mono-tabular">{activeProject.estimatedHours}h</span> build ·{' '}
                {activeProject.techStack.join(' · ')}
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
                {activeProject.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#4A4945] dark:text-[#B8B6AE]">
                {activeProject.overview}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono-tabular text-2xl font-bold text-[#3E6B48] dark:text-[#7BB888]">
                {pct}%
              </span>
              <span className="block text-xs text-[#6B6A66] dark:text-[#9A9891]">
                {doneIds.length}/{activeProject.milestones.length} milestones
              </span>
            </div>
          </div>
        </div>

        {/* Two-column Workspace: Requirements + Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
            <h2 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Engineering Requirements
            </h2>
            <ul className="mt-3 space-y-2.5 list-disc pl-5 marker:text-[#D93829]">
              {activeProject.requirements.map((req, idx) => (
                <li
                  key={idx}
                  className="text-sm leading-relaxed text-[#3D3C38] dark:text-[#CFCBC3]"
                >
                  {req}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
            <h2 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Architecture Milestones Checklist
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
              Checking off milestones saves locally and logs progress to your heatmap.
            </p>
            <div className="mt-4 space-y-2">
              {activeProject.milestones.map((ms) => {
                const checked = doneIds.includes(ms.id);
                return (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() =>
                      toggleProjectMilestone(
                        activeProject.id,
                        ms.id,
                        `${activeProject.title}: ${ms.label}`
                      )
                    }
                    className={`flex w-full items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors ${
                      checked
                        ? 'border-[#3E6B48]/45 bg-[#3E6B48]/8 text-[#284A30] dark:text-[#A4D8AE]'
                        : 'border-[#E5E0D8] dark:border-[#2A2A30] text-[#1A1A1D] dark:text-[#E5E3DC] hover:border-[#D93829]/50'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 mt-0.5 text-[#3E6B48] dark:text-[#7BB888]" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 mt-0.5 text-[#8C8A84]" />
                    )}
                    <span className={checked ? 'line-through opacity-80' : ''}>{ms.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* AI Sensei Architecture Review Panel */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HankoStamp kanji="師" size="xs" variant="filled" />
              <div>
                <h2 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                  Ask AI Sensei to Review My Architecture
                </h2>
                <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                  Paste your system design, chunking plan, JSON schema, or code for a staff-engineer critique.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestReview}
              disabled={reviewLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D93829] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{reviewLoading ? 'Reviewing...' : 'Review My Architecture'}</span>
            </button>
          </div>

          <textarea
            rows={7}
            value={submission}
            onChange={(e) => setProjectSubmission(activeProject.id, e.target.value)}
            aria-label="Project architecture or code submission"
            placeholder="Describe your pipeline architecture, latency budget, error handling, eval strategy, or paste code here..."
            className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] p-3.5 font-mono text-xs leading-relaxed text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
          />

          <ApiErrorBanner error={reviewError} onDismiss={() => setReviewError(null)} />
          {reviewLoading && (
            <ZenLoadingSkeleton label="Sensei is inspecting latency, safety, and failure modes..." lines={5} />
          )}

          {savedReview && !reviewLoading && (
            <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] p-5">
              <MarkdownRenderer content={savedReview} />
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
        <div className="flex items-center gap-3">
          <HankoStamp kanji="作" size="md" variant="outline" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
              Hands-On Build Dojo
            </h1>
            <p className="text-xs sm:text-sm text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
              6 production-grade AI Engineer projects with milestone checklists and AI architecture reviews.
            </p>
          </div>
        </div>

        {/* Difficulty Filter */}
        <div
          role="group"
          aria-label="Filter projects by difficulty"
          className="inline-flex rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-1 self-start sm:self-auto"
        >
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setDifficultyFilter(level)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                difficultyFilter === level
                  ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                  : 'text-[#6B6A66] dark:text-[#9A9891] hover:text-[#1A1A1D] dark:hover:text-white'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredProjects.map((project) => {
          const doneCount = (state.projectMilestonesDone[project.id] ?? []).length;
          const totalCount = project.milestones.length;
          const pct = Math.round((doneCount / Math.max(totalCount, 1)) * 100);

          return (
            <button
              key={project.id}
              type="button"
              onClick={() => setSelectedProjectId(project.id)}
              className="group flex flex-col justify-between rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 text-left hover:border-[#D93829]/60 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                  <span>
                    {project.difficulty} ·{' '}
                    <span className="font-mono-tabular">{project.estimatedHours}h</span>
                  </span>
                  {pct === 100 && <HankoStamp kanji="済" size="xs" variant="outline" />}
                </div>
                <h2 className="mt-2 text-base font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC] group-hover:text-[#D93829] transition-colors">
                  {project.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6B6A66] dark:text-[#9A9891]">
                  {project.tagline}
                </p>
                <p className="mt-3 text-[11.5px] text-[#52514E] dark:text-[#A09D95]">
                  {project.techStack.join(' · ')}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#EFECE5] dark:border-[#26262D] w-full">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#1A1A1D] dark:text-[#F3F1EC]">
                    Open Project Workspace
                  </span>
                  <span className="font-mono-tabular text-[#6B6A66] dark:text-[#9A9891]">
                    {doneCount}/{totalCount} milestones
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE5] dark:bg-[#25252C]">
                  <div
                    className="h-full rounded-full bg-[#3E6B48] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

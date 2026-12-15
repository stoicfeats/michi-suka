import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  EyeOff,
  FileText,
  RotateCw,
  Search,
  Slash,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NodeStatus, RoadmapNode } from '../types';
import { HankoStamp } from './HankoStamp';

type FilterMode = 'all' | 'remaining' | 'in_progress' | 'done';

const STATUS_META: Record<
  NodeStatus,
  { label: string; colorClass: string; borderClass: string; lineColor: string }
> = {
  not_started: {
    label: 'Not Started',
    colorClass: 'text-[#6B6A66] dark:text-[#9A9891]',
    borderClass: 'border-[#E5E0D8] dark:border-[#2A2A30]',
    lineColor: '#CFC8BC',
  },
  in_progress: {
    label: 'In Progress',
    colorClass: 'text-[#A87928] dark:text-[#E0B15A]',
    borderClass: 'border-[#C8963E]/65 dark:border-[#C8963E]/55',
    lineColor: '#C8963E',
  },
  done: {
    label: 'Done',
    colorClass: 'text-[#3E6B48] dark:text-[#7BB888]',
    borderClass: 'border-[#3E6B48]/55 dark:border-[#3E6B48]/60',
    lineColor: '#3E6B48',
  },
  skipped: {
    label: 'Skipped',
    colorClass: 'text-[#8C8A84] dark:text-[#7E7C76]',
    borderClass: 'border-[#DCD7CE] dark:border-[#2B2B31]',
    lineColor: '#8C8A84',
  },
};

function StatusGlyph({ status }: { status: NodeStatus }) {
  if (status === 'done') {
    return <CheckCircle2 className="h-3.5 w-3.5 text-[#3E6B48] dark:text-[#7BB888]" aria-hidden="true" />;
  }
  if (status === 'in_progress') {
    return <Clock className="h-3.5 w-3.5 text-[#C8963E]" aria-hidden="true" />;
  }
  if (status === 'skipped') {
    return <Slash className="h-3.5 w-3.5 text-[#8C8A84]" aria-hidden="true" />;
  }
  return <Circle className="h-3.5 w-3.5 text-[#B5AFA5] dark:text-[#55545C]" aria-hidden="true" />;
}

interface NodeCardProps {
  node: RoadmapNode;
  status: NodeStatus;
  hasNotes: boolean;
  focusDimmed: boolean;
  isJustStamped: boolean;
  onOpen: () => void;
  onCycleStatus: () => void;
}

const NodeCard: React.FC<NodeCardProps> = ({
  node,
  status,
  hasNotes,
  focusDimmed,
  isJustStamped,
  onOpen,
  onCycleStatus,
}) => {
  const meta = STATUS_META[status];

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        onCycleStatus();
      }}
      className={`group relative rounded-xl border bg-white dark:bg-[#19191D] transition-all duration-200 ${
        meta.borderClass
      } ${
        focusDimmed
          ? 'opacity-40 hover:opacity-85'
          : status === 'skipped'
          ? 'opacity-65 hover:opacity-100'
          : 'hover:border-[#D93829]/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2 p-4">
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D93829] rounded"
        >
          <div className="flex items-center gap-2">
            <StatusGlyph status={status} />
            <h3
              className={`text-[14.5px] font-semibold leading-snug tracking-tight ${
                status === 'skipped'
                  ? 'line-through text-[#8C8A84] dark:text-[#7E7C76]'
                  : 'text-[#1A1A1D] dark:text-[#F3F1EC] group-hover:text-[#D93829] transition-colors'
              }`}
            >
              {node.title}
            </h3>
          </div>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B6A66] dark:text-[#9A9891]">
            {node.summary}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-[#6B6A66] dark:text-[#9A9891]">
            <span>{node.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{node.estimatedMinutes}m</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${meta.colorClass}`}>{meta.label}</span>
            {hasNotes && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#1A1A1D] dark:text-[#D4D1C9]">
                  <FileText className="h-3 w-3" aria-hidden="true" />
                  Notes
                </span>
              </>
            )}
          </div>
        </button>

        {/* Right column: Hanko Done Stamp + Quick Status Cycle Control */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          {status === 'done' && (
            <HankoStamp
              kanji="済"
              size="xs"
              variant="outline"
              animated={isJustStamped}
              className="-rotate-6"
            />
          )}

          <button
            type="button"
            onClick={onCycleStatus}
            aria-label={`Cycle status for ${node.title}`}
            title="Click or right-click card to cycle status"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5E0D8] dark:border-[#2E2E36] bg-[#FAF8F4] dark:bg-[#222228] px-2 text-[11px] font-medium text-[#6B6A66] dark:text-[#9A9891] hover:border-[#D93829]/60 hover:text-[#D93829] transition-colors whitespace-nowrap"
          >
            <RotateCw className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Status</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const RoadmapCanvas: React.FC = () => {
  const {
    state,
    activeRoadmap,
    setActiveRoadmapId,
    stats,
    openNodeDrawer,
    cycleNodeStatus,
    lastStampedNodeId,
    setActiveWorkspace,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [focusMode, setFocusMode] = useState(false);

  const filteredStages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return activeRoadmap.stages
      .map((stage) => {
        const matchedNodes = stage.nodes.filter((node) => {
          const status = state.nodeStatuses[node.id] ?? 'not_started';
          if (filterMode === 'remaining' && (status === 'done' || status === 'skipped')) {
            return false;
          }
          if (filterMode === 'in_progress' && status !== 'in_progress') {
            return false;
          }
          if (filterMode === 'done' && status !== 'done') {
            return false;
          }
          if (q) {
            const hay = `${stage.title} ${node.title} ${node.summary} ${node.difficulty}`.toLowerCase();
            return hay.includes(q);
          }
          return true;
        });

        return { stage, nodes: matchedNodes };
      })
      .filter((entry) => entry.nodes.length > 0);
  }, [activeRoadmap, state.nodeStatuses, searchQuery, filterMode]);

  const filterButtons: Array<{ id: FilterMode; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'remaining', label: 'Remaining' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'done', label: 'Done' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 pb-20">
      {/* Editorial Header + Roadmap Switcher */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between pb-6 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <HankoStamp kanji="道" size="md" variant="outline" />
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC] [text-wrap:balance]">
                {activeRoadmap.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
                {activeRoadmap.subtitle}
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#52514E] dark:text-[#AEABA3]">
            {activeRoadmap.description}
          </p>
        </div>

        {/* Roadmap Switcher & Legend */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          {state.roadmaps.length > 1 ? (
            <label className="flex flex-col gap-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
              <span className="font-medium">Active Curriculum</span>
              <select
                value={activeRoadmap.id}
                onChange={(e) => setActiveRoadmapId(e.target.value)}
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] focus:border-[#D93829] focus:outline-none"
              >
                {state.roadmaps.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setActiveWorkspace('editor')}
              className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3.5 py-2 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 hover:text-[#D93829] transition-colors whitespace-nowrap"
            >
              + Custom / AI Roadmap
            </button>
          )}
        </div>
      </div>

      {/* Filter & Focus Toolbar */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6A66] dark:text-[#9A9891]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, stages, or topics..."
              aria-label="Search roadmap skills"
              className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] pl-9 pr-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
            />
          </div>

          {/* Segmented Filter Control */}
          <div
            role="group"
            aria-label="Filter skills by status"
            className="inline-flex items-center rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-1"
          >
            {filterButtons.map((btn) => {
              const active = filterMode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setFilterMode(btn.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                      : 'text-[#6B6A66] dark:text-[#9A9891] hover:text-[#1A1A1D] dark:hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Focus Mode Toggle + Interaction Hint */}
        <div className="flex items-center justify-between md:justify-end gap-4">
          <span className="hidden 2xl:inline text-xs text-[#6B6A66] dark:text-[#9A9891]">
            Left-click to study · Right-click to stamp status
          </span>
          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            aria-pressed={focusMode}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              focusMode
                ? 'border-[#D93829] bg-[#D93829]/10 text-[#D93829]'
                : 'border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/50'
            }`}
          >
            {focusMode ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Focus Mode</span>
          </button>
        </div>
      </div>

      {/* Quiet Summary Strip */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
        <span>
          Mastered:{' '}
          <strong className="font-mono-tabular text-[#3E6B48] dark:text-[#7BB888]">
            {stats.done}
          </strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          In Progress:{' '}
          <strong className="font-mono-tabular text-[#C8963E]">{stats.inProgress}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Remaining:{' '}
          <strong className="font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]">
            {stats.remaining}
          </strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Est. Study Left:{' '}
          <strong className="font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]">
            {Math.ceil(stats.estimatedMinutesRemaining / 60)}h
          </strong>
        </span>
      </div>

      {/* Empty Search / Filter State */}
      {filteredStages.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-10 text-center">
          <p className="text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
            No curriculum nodes match this filter
          </p>
          <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
            Clear your search or switch back to All to view the full AI Engineer spine.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterMode('all');
            }}
            className="mt-4 rounded-lg bg-[#D93829] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BF2F22] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* Interactive Vertical Spine + Branching Bezier Graph */
        <div className="mt-10 space-y-12" data-testid="roadmap-spine">
          {filteredStages.map(({ stage, nodes }, stageIdx) => {
            const stageTotal = stage.nodes.length;
            const stageDone = stage.nodes.filter(
              (n) => (state.nodeStatuses[n.id] ?? 'not_started') === 'done'
            ).length;
            const stageComplete = stageTotal > 0 && stageDone === stageTotal;

            // Pair child nodes into rows (left, right) for symmetric bezier branching on desktop
            const rows: Array<[RoadmapNode, RoadmapNode | null]> = [];
            for (let i = 0; i < nodes.length; i += 2) {
              rows.push([nodes[i], nodes[i + 1] ?? null]);
            }

            return (
              <section
                key={stage.id}
                aria-label={`Stage ${stage.number}: ${stage.title}`}
                className="relative"
              >
                {/* Vertical connector between stages on desktop */}
                {stageIdx < filteredStages.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute left-1/2 -bottom-12 h-12 w-px -translate-x-1/2 bg-[#D9D3C7] dark:bg-[#2F2F37]"
                  />
                )}

                {/* Stage Spine Header Card */}
                <div className="relative z-10 mx-auto max-w-xl rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-5 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <HankoStamp
                        kanji={stage.kanji || '道'}
                        size="sm"
                        variant={stageComplete ? 'filled' : 'outline'}
                      />
                      <div>
                        <p className="text-[11px] font-mono-tabular font-medium text-[#6B6A66] dark:text-[#9A9891]">
                          Stage {String(stage.number).padStart(2, '0')}
                        </p>
                        <h2 className="text-base font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
                          {stage.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[#6B6A66] dark:text-[#9A9891]">
                          {stage.description}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="font-mono-tabular text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                        {stageDone}/{stageTotal}
                      </span>
                      <span className="block text-[10.5px] text-[#6B6A66] dark:text-[#9A9891]">
                        {stageComplete ? 'Mastered' : 'done'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Branching Child Nodes with Smooth SVG Bezier Curves */}
                <div className="relative mt-4 space-y-4">
                  {rows.map(([leftNode, rightNode], rowIdx) => {
                    const leftStatus = state.nodeStatuses[leftNode.id] ?? 'not_started';
                    const rightStatus = rightNode
                      ? state.nodeStatuses[rightNode.id] ?? 'not_started'
                      : null;

                    const leftColor = STATUS_META[leftStatus].lineColor;
                    const rightColor = rightStatus
                      ? STATUS_META[rightStatus].lineColor
                      : '#CFC8BC';

                    const isLastRow = rowIdx === rows.length - 1;

                    return (
                      <div
                        key={leftNode.id}
                        className="grid grid-cols-1 md:grid-cols-[1fr_88px_1fr] items-stretch gap-3 md:gap-0"
                      >
                        {/* Left Branch Card */}
                        <div className="flex flex-col justify-center">
                          <NodeCard
                            node={leftNode}
                            status={leftStatus}
                            hasNotes={Boolean(state.nodeNotes[leftNode.id]?.trim())}
                            focusDimmed={focusMode && leftStatus === 'done'}
                            isJustStamped={lastStampedNodeId === leftNode.id}
                            onOpen={() => openNodeDrawer(leftNode.id)}
                            onCycleStatus={() => cycleNodeStatus(leftNode.id, leftNode.title)}
                          />
                        </div>

                        {/* Center Spine + Smooth SVG Cubic Bezier Connectors */}
                        <div
                          className="hidden md:flex items-center justify-center relative"
                          aria-hidden="true"
                        >
                          <svg
                            viewBox="0 0 88 120"
                            preserveAspectRatio="none"
                            className="h-full w-full overflow-visible"
                          >
                            {/* Central Spine Line */}
                            <line
                              x1="44"
                              y1={-18}
                              x2="44"
                              y2={
                                isLastRow
                                  ? stageIdx < filteredStages.length - 1
                                    ? 122
                                    : 26
                                  : 124
                              }
                              stroke="currentColor"
                              className="text-[#D9D3C7] dark:text-[#2F2F37]"
                              strokeWidth="1.75"
                            />
                            {/* Smooth Bezier Branch Left */}
                            <path
                              d="M 44 26 C 44 58, 22 60, 0 60"
                              fill="none"
                              stroke={leftColor}
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle cx="44" cy="26" r="3" fill={leftColor} />
                            <circle cx="1.5" cy="60" r="2.75" fill={leftColor} />

                            {/* Smooth Bezier Branch Right (if pair exists) */}
                            {rightNode && (
                              <>
                                <path
                                  d="M 44 26 C 44 58, 66 60, 88 60"
                                  fill="none"
                                  stroke={rightColor}
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                />
                                <circle cx="86.5" cy="60" r="2.75" fill={rightColor} />
                              </>
                            )}
                          </svg>
                        </div>

                        {/* Right Branch Card */}
                        <div className="flex flex-col justify-center">
                          {rightNode ? (
                            <NodeCard
                              node={rightNode}
                              status={rightStatus!}
                              hasNotes={Boolean(state.nodeNotes[rightNode.id]?.trim())}
                              focusDimmed={focusMode && rightStatus === 'done'}
                              isJustStamped={lastStampedNodeId === rightNode.id}
                              onOpen={() => openNodeDrawer(rightNode.id)}
                              onCycleStatus={() =>
                                cycleNodeStatus(rightNode.id, rightNode.title)
                              }
                            />
                          ) : (
                            <div className="hidden md:block" aria-hidden="true" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

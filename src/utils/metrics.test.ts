import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHeatmapDays,
  computeRank,
  computeRoadmapStats,
  computeStageBreakdowns,
  computeStudyStreak,
  findRecommendedNextStage,
  getNextNodeStatus,
  validateImportedState,
} from './metrics';
import type { NodeStatus, Roadmap } from '../types';

const sampleRoadmap: Roadmap = {
  id: 'test-roadmap',
  title: 'Test Roadmap',
  subtitle: 'Subtitle',
  description: 'Desc',
  createdAt: '2026-01-01T00:00:00.000Z',
  stages: [
    {
      id: 'stage-1',
      number: 1,
      title: 'Foundations',
      kanji: '基',
      description: 'Stage 1',
      nodes: [
        {
          id: 'n1',
          title: 'Node 1',
          difficulty: 'Beginner',
          estimatedMinutes: 30,
          summary: '',
          coreConcept: '',
          whyItMatters: '',
          productionMentalModel: '',
          codeSnippet: '',
          codeLanguage: 'ts',
          keyTakeaways: [],
        },
        {
          id: 'n2',
          title: 'Node 2',
          difficulty: 'Beginner',
          estimatedMinutes: 40,
          summary: '',
          coreConcept: '',
          whyItMatters: '',
          productionMentalModel: '',
          codeSnippet: '',
          codeLanguage: 'ts',
          keyTakeaways: [],
        },
      ],
    },
    {
      id: 'stage-2',
      number: 2,
      title: 'Systems',
      kanji: '礎',
      description: 'Stage 2',
      nodes: [
        {
          id: 'n3',
          title: 'Node 3',
          difficulty: 'Intermediate',
          estimatedMinutes: 60,
          summary: '',
          coreConcept: '',
          whyItMatters: '',
          productionMentalModel: '',
          codeSnippet: '',
          codeLanguage: 'ts',
          keyTakeaways: [],
        },
        {
          id: 'n4',
          title: 'Node 4',
          difficulty: 'Advanced',
          estimatedMinutes: 50,
          summary: '',
          coreConcept: '',
          whyItMatters: '',
          productionMentalModel: '',
          codeSnippet: '',
          codeLanguage: 'ts',
          keyTakeaways: [],
        },
      ],
    },
  ],
};

test('getNextNodeStatus cycles through all 4 states cleanly', () => {
  assert.equal(getNextNodeStatus(undefined), 'in_progress');
  assert.equal(getNextNodeStatus('not_started'), 'in_progress');
  assert.equal(getNextNodeStatus('in_progress'), 'done');
  assert.equal(getNextNodeStatus('done'), 'skipped');
  assert.equal(getNextNodeStatus('skipped'), 'not_started');
});

test('computeRoadmapStats computes done, skipped, remaining, and effective percent', () => {
  const statuses: Record<string, NodeStatus> = {
    n1: 'done',
    n2: 'skipped',
    n3: 'in_progress',
    n4: 'not_started',
  };
  const stats = computeRoadmapStats(sampleRoadmap, statuses);
  assert.equal(stats.total, 4);
  assert.equal(stats.done, 1);
  assert.equal(stats.skipped, 1);
  assert.equal(stats.inProgress, 1);
  assert.equal(stats.remaining, 2);
  assert.equal(stats.effectiveTotal, 3);
  assert.equal(stats.percent, 33);
  // n3 is in_progress (30m remaining) + n4 not_started (50m) = 80m
  assert.equal(stats.estimatedMinutesRemaining, 80);
});

test('computeRank transitions at exact thresholds', () => {
  assert.equal(computeRank(0).title, 'Minarai');
  assert.equal(computeRank(24).title, 'Minarai');
  assert.equal(computeRank(25).title, 'Deshi');
  assert.equal(computeRank(59).title, 'Deshi');
  assert.equal(computeRank(60).title, 'Shokunin');
  assert.equal(computeRank(89).title, 'Shokunin');
  assert.equal(computeRank(90).title, 'Tatsujin');
  assert.equal(computeRank(100).nextRank, null);
});

test('findRecommendedNextStage detects weakest incomplete stage', () => {
  const statuses: Record<string, NodeStatus> = {
    n1: 'done',
    n2: 'done',
    n3: 'in_progress',
  };
  const breakdowns = computeStageBreakdowns(sampleRoadmap, statuses);
  const next = findRecommendedNextStage(breakdowns);
  assert.ok(next);
  assert.equal(next.stage.id, 'stage-2');
  assert.equal(next.percent, 0);
});

test('computeStudyStreak handles consecutive days, yesterday grace, and breaks', () => {
  const refDate = new Date(2026, 4, 15); // 2026-05-15
  assert.equal(
    computeStudyStreak(
      {
        '2026-05-15': 2,
        '2026-05-14': 1,
        '2026-05-13': 3,
        '2026-05-11': 5,
      },
      refDate
    ),
    3
  );

  // Grace if studied yesterday but not yet today
  assert.equal(
    computeStudyStreak(
      {
        '2026-05-14': 2,
        '2026-05-13': 1,
      },
      refDate
    ),
    2
  );

  // Broken if last activity was 2 days ago
  assert.equal(computeStudyStreak({ '2026-05-13': 4 }, refDate), 0);
});

test('buildHeatmapDays returns exact 90 cells with intensity levels 0-4', () => {
  const refDate = new Date(2026, 4, 15);
  const cells = buildHeatmapDays(
    {
      '2026-05-15': 7,
      '2026-05-14': 4,
      '2026-05-13': 2,
      '2026-05-12': 1,
    },
    90,
    refDate
  );
  assert.equal(cells.length, 90);
  assert.equal(cells[89].level, 4);
  assert.equal(cells[88].level, 3);
  assert.equal(cells[87].level, 2);
  assert.equal(cells[86].level, 1);
  assert.equal(cells[85].level, 0);
});

test('validateImportedState accepts valid backups and rejects malformed inputs', () => {
  assert.equal(validateImportedState(null).ok, false);
  assert.equal(validateImportedState([]).ok, false);
  assert.equal(validateImportedState({ unrelated: true }).ok, false);
  assert.equal(validateImportedState({ nodeStatuses: 'bad' }).ok, false);

  const valid = validateImportedState({
    nodeStatuses: { n1: 'done' },
    activityByDate: { '2026-05-15': 1 },
  });
  assert.equal(valid.ok, true);
});

import type {
  AppPersistedState,
  NodeStatus,
  RankInfo,
  Roadmap,
  RoadmapStage,
} from '../types';

export const STATUS_CYCLE: NodeStatus[] = [
  'not_started',
  'in_progress',
  'done',
  'skipped',
];

export function getNextNodeStatus(current: NodeStatus | undefined): NodeStatus {
  const safeCurrent = current ?? 'not_started';
  const idx = STATUS_CYCLE.indexOf(safeCurrent);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(now = new Date()): string {
  return formatDateKey(now);
}

export interface RoadmapStats {
  total: number;
  done: number;
  inProgress: number;
  skipped: number;
  remaining: number;
  effectiveTotal: number;
  percent: number;
  estimatedMinutesRemaining: number;
}

export function computeRoadmapStats(
  roadmap: Roadmap,
  nodeStatuses: Record<string, NodeStatus>
): RoadmapStats {
  let total = 0;
  let done = 0;
  let inProgress = 0;
  let skipped = 0;
  let estimatedMinutesRemaining = 0;

  for (const stage of roadmap.stages) {
    for (const node of stage.nodes) {
      total += 1;
      const status = nodeStatuses[node.id] ?? 'not_started';
      if (status === 'done') {
        done += 1;
      } else if (status === 'in_progress') {
        inProgress += 1;
        estimatedMinutesRemaining += Math.round(node.estimatedMinutes * 0.5);
      } else if (status === 'skipped') {
        skipped += 1;
      } else {
        estimatedMinutesRemaining += node.estimatedMinutes;
      }
    }
  }

  const effectiveTotal = Math.max(total - skipped, 0);
  const remaining = Math.max(total - done - skipped, 0);
  const percent =
    effectiveTotal === 0
      ? total > 0 && skipped === total
        ? 100
        : 0
      : Math.round((done / effectiveTotal) * 100);

  return {
    total,
    done,
    inProgress,
    skipped,
    remaining,
    effectiveTotal,
    percent,
    estimatedMinutesRemaining,
  };
}

export interface StageProgress {
  stage: RoadmapStage;
  total: number;
  done: number;
  inProgress: number;
  skipped: number;
  percent: number;
}

export function computeStageBreakdowns(
  roadmap: Roadmap,
  nodeStatuses: Record<string, NodeStatus>
): StageProgress[] {
  return roadmap.stages.map((stage) => {
    const total = stage.nodes.length;
    let done = 0;
    let inProgress = 0;
    let skipped = 0;
    for (const node of stage.nodes) {
      const s = nodeStatuses[node.id] ?? 'not_started';
      if (s === 'done') done += 1;
      else if (s === 'in_progress') inProgress += 1;
      else if (s === 'skipped') skipped += 1;
    }
    const effective = Math.max(total - skipped, 0);
    const percent =
      effective === 0
        ? total > 0 && skipped === total
          ? 100
          : 0
        : Math.round((done / effective) * 100);
    return { stage, total, done, inProgress, skipped, percent };
  });
}

export function findRecommendedNextStage(
  breakdowns: StageProgress[]
): StageProgress | null {
  const incomplete = breakdowns.filter((b) => b.percent < 100 && b.total > 0);
  if (incomplete.length === 0) return null;

  // Prefer the lowest completion percentage; break ties by earliest curriculum stage order
  return incomplete.reduce((weakest, curr) => {
    if (curr.percent < weakest.percent) return curr;
    if (curr.percent === weakest.percent && curr.stage.number < weakest.stage.number) {
      return curr;
    }
    return weakest;
  }, incomplete[0]);
}

export function computeRank(percent: number): RankInfo {
  if (percent >= 90) {
    return {
      title: 'Tatsujin',
      kanji: '達人',
      english: 'Master Architect',
      minPercent: 90,
      nextRank: null,
      nextThreshold: null,
    };
  }
  if (percent >= 60) {
    return {
      title: 'Shokunin',
      kanji: '職人',
      english: 'Craftsperson',
      minPercent: 60,
      nextRank: 'Tatsujin',
      nextThreshold: 90,
    };
  }
  if (percent >= 25) {
    return {
      title: 'Deshi',
      kanji: '弟子',
      english: 'Practitioner',
      minPercent: 25,
      nextRank: 'Shokunin',
      nextThreshold: 60,
    };
  }
  return {
    title: 'Minarai',
    kanji: '見習',
    english: 'Apprentice',
    minPercent: 0,
    nextRank: 'Deshi',
    nextThreshold: 25,
  };
}

export function computeStudyStreak(
  activityByDate: Record<string, number>,
  todayDate = new Date()
): number {
  const today = new Date(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate()
  );

  const todayKey = formatDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = formatDateKey(yesterday);

  let cursor: Date;
  if ((activityByDate[todayKey] ?? 0) > 0) {
    cursor = new Date(today);
  } else if ((activityByDate[yesterdayKey] ?? 0) > 0) {
    cursor = new Date(yesterday);
  } else {
    return 0;
  }

  let streak = 0;
  while (true) {
    const key = formatDateKey(cursor);
    if ((activityByDate[key] ?? 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export interface HeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export function buildHeatmapDays(
  activityByDate: Record<string, number>,
  days = 90,
  todayDate = new Date()
): HeatmapCell[] {
  const result: HeatmapCell[] = [];
  const end = new Date(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate()
  );

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const key = formatDateKey(d);
    const count = activityByDate[key] ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count >= 6) level = 4;
    else if (count >= 4) level = 3;
    else if (count >= 2) level = 2;
    else if (count >= 1) level = 1;

    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });

    result.push({ date: key, count, level, label });
  }
  return result;
}

export function buildProgressSummaryForCoach(
  roadmap: Roadmap,
  nodeStatuses: Record<string, NodeStatus>,
  streak: number,
  quizzesPassed: number
): string {
  const stats = computeRoadmapStats(roadmap, nodeStatuses);
  const rank = computeRank(stats.percent);
  const breakdowns = computeStageBreakdowns(roadmap, nodeStatuses);
  const weakest = findRecommendedNextStage(breakdowns);

  const stageLines = breakdowns
    .map(
      (b) =>
        `- Stage ${b.stage.number} (${b.stage.title}): ${b.done}/${b.total} done (${b.percent}%), ${b.inProgress} in progress`
    )
    .join('\n');

  return `Active Roadmap: ${roadmap.title}
Overall Completion: ${stats.percent}% (${stats.done}/${stats.total} nodes done, ${stats.inProgress} in progress, ${stats.skipped} skipped)
Current Rank: ${rank.title} (${rank.kanji})
Current Study Streak: ${streak} days | Quizzes Passed: ${quizzesPassed}
Weakest Stage (Recommended Next Focus): ${weakest ? `Stage ${weakest.stage.number}: ${weakest.stage.title} (${weakest.percent}%)` : 'All stages complete!'}

Stage Breakdown:
${stageLines}`;
}

export function validateImportedState(
  raw: unknown
): { ok: true; state: Partial<AppPersistedState> } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Backup file must contain a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const hasKnownKey =
    'nodeStatuses' in obj ||
    'roadmaps' in obj ||
    'activityByDate' in obj ||
    'nodeNotes' in obj;

  if (!hasKnownKey) {
    return {
      ok: false,
      error: 'This JSON file does not appear to be a MICHI Dojo progress backup.',
    };
  }

  if (obj.nodeStatuses && (typeof obj.nodeStatuses !== 'object' || Array.isArray(obj.nodeStatuses))) {
    return { ok: false, error: 'Invalid nodeStatuses field in backup.' };
  }
  if (obj.roadmaps && !Array.isArray(obj.roadmaps)) {
    return { ok: false, error: 'Invalid roadmaps array in backup.' };
  }

  return { ok: true, state: obj as Partial<AppPersistedState> };
}

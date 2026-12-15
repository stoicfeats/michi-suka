import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildHeatmapDays, findRecommendedNextStage } from '../utils/metrics';
import { HankoStamp } from './HankoStamp';

const HEATMAP_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#ECE8E0] dark:bg-[#232329]',
  1: 'bg-[#C2D9C6] dark:bg-[#1F3A26]',
  2: 'bg-[#86B38F] dark:bg-[#2D5537]',
  3: 'bg-[#568961] dark:bg-[#3B7349]',
  4: 'bg-[#3E6B48] dark:bg-[#589C68]',
};

export const TrackerDashboard: React.FC = () => {
  const {
    state,
    activeRoadmap,
    stats,
    stageBreakdowns,
    rank,
    streak,
    setActiveWorkspace,
    openNodeDrawer,
    recordPomodoroCompleted,
  } = useApp();

  // Pomodoro Dojo Timer (25m focus / 5m break)
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (timerMode === 'focus') {
            recordPomodoroCompleted(25);
            setSessionNotice('25m Dojo focus session logged to your activity heatmap.');
          } else {
            setSessionNotice('Break complete. Ready for your next deep focus block.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerMode, recordPomodoroCompleted]);

  const switchTimerMode = (mode: 'focus' | 'break') => {
    setTimerRunning(false);
    setTimerMode(mode);
    setSecondsLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
    setSessionNotice(null);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft(timerMode === 'focus' ? 25 * 60 : 5 * 60);
    setSessionNotice(null);
  };

  const formattedClock = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  const heatmapCells = useMemo(
    () => buildHeatmapDays(state.activityByDate, 90),
    [state.activityByDate]
  );

  const totalActions90d = useMemo(
    () => heatmapCells.reduce((acc, c) => acc + c.count, 0),
    [heatmapCells]
  );

  const recommendedStage = useMemo(
    () => findRecommendedNextStage(stageBreakdowns),
    [stageBreakdowns]
  );

  const handleJumpToRecommended = () => {
    if (!recommendedStage) return;
    const firstRemaining =
      recommendedStage.stage.nodes.find(
        (n) => (state.nodeStatuses[n.id] ?? 'not_started') !== 'done'
      ) ?? recommendedStage.stage.nodes[0];
    setActiveWorkspace('roadmap');
    if (firstRemaining) {
      openNodeDrawer(firstRemaining.id);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 pb-20 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
        <div className="flex items-center gap-3">
          <HankoStamp kanji="進" size="md" variant="outline" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
              Progress Hub & Analytics
            </h1>
            <p className="text-xs sm:text-sm text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
              {activeRoadmap.title} · Daily mastery discipline, stage telemetry, and focus sessions
            </p>
          </div>
        </div>
        <div className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
          Rank:{' '}
          <strong className="text-[#1A1A1D] dark:text-[#F3F1EC]">
            {rank.title} ({rank.kanji})
          </strong>
          {rank.nextRank && rank.nextThreshold !== null && (
            <span>
              {' '}
              · Next: {rank.nextRank} at{' '}
              <span className="font-mono-tabular">{rank.nextThreshold}%</span>
            </span>
          )}
        </div>
      </div>

      {/* Mastery Overview Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
          <p className="text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
            Overall Mastery
          </p>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]">
            {stats.percent}%
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#ECE8E0] dark:bg-[#26262C] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3E6B48] transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#6B6A66] dark:text-[#9A9891] font-mono-tabular">
            {stats.done} done · {stats.inProgress} active · {stats.remaining} left
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              Study Streak
            </p>
            <Flame className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]">
            {streak}{' '}
            <span className="text-base font-medium text-[#6B6A66] dark:text-[#9A9891]">
              {streak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-3 text-xs text-[#6B6A66] dark:text-[#9A9891]">
            <span className="font-mono-tabular font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
              {totalActions90d}
            </span>{' '}
            logged study {totalActions90d === 1 ? 'action' : 'actions'} in the last 90 days
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              Quizzes Passed
            </p>
            <Award className="h-4 w-4 text-[#3E6B48] dark:text-[#7BB888]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]">
            {state.quizzesPassed}
          </p>
          <p className="mt-3 text-xs text-[#6B6A66] dark:text-[#9A9891]">
            Scored 70%+ across node & stage assessments
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              Dojo Focus Sessions
            </p>
            <Timer className="h-4 w-4 text-[#C8963E]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]">
            {state.pomodoroSessions}
          </p>
          <p className="mt-3 text-xs text-[#6B6A66] dark:text-[#9A9891]">
            ~<span className="font-mono-tabular">{Math.ceil(stats.estimatedMinutesRemaining / 60)}h</span>{' '}
            estimated curriculum study remaining
          </p>
        </div>
      </div>

      {/* Heatmap + Pomodoro Dojo */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-6 items-stretch">
        {/* 90-Day Activity Heatmap */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                  90-Day Study Rhythm
                </h2>
                <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                  Updates automatically when you stamp nodes Done (済), pass quizzes, or finish focus blocks.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#6B6A66] dark:text-[#9A9891]">
                <span>Less</span>
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={`h-3 w-3 rounded-[3px] ${HEATMAP_LEVEL_CLASSES[lvl]}`}
                    aria-hidden="true"
                  />
                ))}
                <span>More</span>
              </div>
            </div>

            <div
              className="mt-5 grid grid-cols-15 sm:grid-cols-18 gap-1.5"
              aria-label="90-day daily activity heatmap"
            >
              {heatmapCells.map((cell) => (
                <div
                  key={cell.date}
                  title={`${cell.label} (${cell.date}): ${cell.count} study ${
                    cell.count === 1 ? 'action' : 'actions'
                  }`}
                  className={`aspect-square rounded-[3px] transition-transform hover:scale-110 ${HEATMAP_LEVEL_CLASSES[cell.level]}`}
                />
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#EFECE5] dark:border-[#26262D] flex items-center justify-between text-xs text-[#6B6A66] dark:text-[#9A9891]">
            <span>{heatmapCells[0]?.label}</span>
            <span>Matcha Jade Intensity Scale</span>
            <span>Today ({heatmapCells[heatmapCells.length - 1]?.label})</span>
          </div>
        </section>

        {/* Pomodoro Dojo Focus Timer */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                Pomodoro Dojo
              </h2>
              <div className="inline-flex rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => switchTimerMode('focus')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    timerMode === 'focus'
                      ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                      : 'text-[#6B6A66] dark:text-[#9A9891]'
                  }`}
                >
                  25m Focus
                </button>
                <button
                  type="button"
                  onClick={() => switchTimerMode('break')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    timerMode === 'break'
                      ? 'bg-[#1A1A1D] text-white dark:bg-[#F3F1EC] dark:text-[#111113]'
                      : 'text-[#6B6A66] dark:text-[#9A9891]'
                  }`}
                >
                  5m Rest
                </button>
              </div>
            </div>

            <div className="my-6 text-center">
              <p
                className="text-5xl font-bold tracking-tight font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]"
                aria-live="off"
              >
                {formattedClock}
              </p>
              <p className="mt-1.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                {timerMode === 'focus'
                  ? 'Single-topic deep study without distractions'
                  : 'Step back and let new mental models settle'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSessionNotice(null);
                  setTimerRunning((r) => !r);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D93829] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] transition-colors"
              >
                {timerRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Focus</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="inline-flex items-center justify-center rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] px-3 py-2.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60"
                aria-label="Reset focus timer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                recordPomodoroCompleted(25);
                setSessionNotice('Logged 25m focus session to your daily study heatmap.');
              }}
              className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] px-3 py-2 text-xs font-medium text-[#6B6A66] dark:text-[#9A9891] hover:border-[#3E6B48] hover:text-[#3E6B48] dark:hover:text-[#7BB888] transition-colors"
            >
              Log Completed 25m Session Now
            </button>

            {sessionNotice && (
              <p className="text-xs text-[#3E6B48] dark:text-[#7BB888]">{sessionNotice}</p>
            )}
          </div>
        </section>
      </div>

      {/* Stage-by-Stage Breakdown + Skill-Gap Detector & Study Log */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
        {/* Stage Breakdown */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                Stage-by-Stage Mastery
              </h2>
              <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
                Completion across all {stageBreakdowns.length} stages of {activeRoadmap.title}
              </p>
            </div>
            {recommendedStage && (
              <button
                type="button"
                onClick={handleJumpToRecommended}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1A1D] dark:bg-[#F3F1EC] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#111113] hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <span>Study Weakest Stage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-4">
            {stageBreakdowns.map((item) => {
              const isWeakest = recommendedStage?.stage.id === item.stage.id;
              return (
                <div key={item.stage.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-[#6B6A66] dark:text-[#9A9891]">
                        {String(item.stage.number).padStart(2, '0')}
                      </span>
                      <span className="truncate font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                        {item.stage.title}
                      </span>
                      {isWeakest && (
                        <span className="text-[11px] font-medium text-[#D93829] whitespace-nowrap">
                          · Recommended Next Focus
                        </span>
                      )}
                    </div>
                    <span className="font-mono-tabular text-[#6B6A66] dark:text-[#9A9891] shrink-0">
                      {item.done}/{item.total} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE5] dark:bg-[#25252C]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isWeakest ? 'bg-[#D93829]' : 'bg-[#3E6B48]'
                      }`}
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Study Log */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6">
          <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
            Recent Study Log
          </h2>
          <p className="text-xs text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
            Chronological record of stamped skills, quizzes, and focus blocks.
          </p>

          {state.studyLog.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[#DFD9CE] dark:border-[#2E2E36] p-6 text-center">
              <CheckCircle2 className="mx-auto h-5 w-5 text-[#8C8A84]" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC]">
                No study sessions recorded yet
              </p>
              <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                Mark any roadmap node Done (済) or complete a Pomodoro session to start your streak.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#EFECE5] dark:divide-[#26262D]">
              {state.studyLog.slice(0, 12).map((entry) => (
                <li key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
                  <p className="text-xs leading-snug text-[#1A1A1D] dark:text-[#E5E3DC]">
                    {entry.label}
                  </p>
                  <span className="font-mono-tabular text-[11px] text-[#6B6A66] dark:text-[#9A9891] shrink-0">
                    {entry.date}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AI_ENGINEER_ROADMAP } from '../data/aiEngineerRoadmap';
import { checkApiHealth } from '../services/geminiService';
import type {
  AppPersistedState,
  ChatMessage,
  GeneratedCourse,
  GeneratedGuide,
  NodeStatus,
  Roadmap,
  RoadmapNode,
  RoadmapStage,
  StudyLogEntry,
  ThemeMode,
  WorkspaceId,
} from '../types';
import {
  buildProgressSummaryForCoach,
  computeRank,
  computeRoadmapStats,
  computeStageBreakdowns,
  computeStudyStreak,
  getNextNodeStatus,
  getTodayKey,
  validateImportedState,
} from '../utils/metrics';

const STORAGE_KEY = 'michi_ai_dojo_state_v1';

function createInitialState(): AppPersistedState {
  return {
    version: 1,
    theme: 'light',
    learnerName: 'AI Engineer Apprentice',
    activeRoadmapId: AI_ENGINEER_ROADMAP.id,
    roadmaps: [AI_ENGINEER_ROADMAP],
    nodeStatuses: {},
    nodeNotes: {},
    nodeDeepDives: {},
    nodeChats: {},
    coachChat: [],
    activityByDate: {},
    studyLog: [],
    quizzesPassed: 0,
    pomodoroSessions: 0,
    courses: [],
    guides: [],
    projectMilestonesDone: {},
    projectSubmissions: {},
    projectReviews: {},
  };
}

function loadStateFromStorage(): AppPersistedState {
  const base = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
    const roadmaps =
      Array.isArray(parsed.roadmaps) && parsed.roadmaps.length > 0
        ? parsed.roadmaps
        : base.roadmaps;
    const activeRoadmapId =
      parsed.activeRoadmapId && roadmaps.some((r) => r.id === parsed.activeRoadmapId)
        ? parsed.activeRoadmapId
        : roadmaps[0].id;

    return {
      ...base,
      ...parsed,
      roadmaps,
      activeRoadmapId,
    };
  } catch {
    return base;
  }
}

interface AppContextValue {
  state: AppPersistedState;
  activeWorkspace: WorkspaceId;
  setActiveWorkspace: (w: WorkspaceId) => void;
  selectedNodeId: string | null;
  openNodeDrawer: (nodeId: string) => void;
  closeNodeDrawer: () => void;
  activeRoadmap: Roadmap;
  stats: ReturnType<typeof computeRoadmapStats>;
  stageBreakdowns: ReturnType<typeof computeStageBreakdowns>;
  rank: ReturnType<typeof computeRank>;
  streak: number;
  progressSummaryForCoach: string;
  aiConfigured: boolean | null;
  lastStampedNodeId: string | null;
  certificateOpen: boolean;
  setCertificateOpen: (open: boolean) => void;

  // Actions
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setLearnerName: (name: string) => void;
  setActiveRoadmapId: (id: string) => void;
  setNodeStatus: (nodeId: string, status: NodeStatus, nodeTitle?: string) => void;
  cycleNodeStatus: (nodeId: string, nodeTitle?: string) => void;
  setNodeNote: (nodeId: string, note: string) => void;
  saveNodeDeepDive: (nodeId: string, markdown: string) => void;
  appendNodeChatMessage: (nodeId: string, message: ChatMessage) => void;
  clearNodeChat: (nodeId: string) => void;
  appendCoachMessage: (message: ChatMessage) => void;
  clearCoachChat: () => void;
  recordQuizPassed: (label: string) => void;
  recordPomodoroCompleted: (minutes: number) => void;
  addCourse: (course: GeneratedCourse) => void;
  toggleCourseLessonDone: (courseId: string, lessonId: string, label: string) => void;
  deleteCourse: (courseId: string) => void;
  addGuide: (guide: GeneratedGuide) => void;
  deleteGuide: (guideId: string) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string, label: string) => void;
  setProjectSubmission: (projectId: string, text: string) => void;
  setProjectReview: (projectId: string, review: string) => void;
  addCustomRoadmap: (roadmap: Roadmap) => void;
  updateRoadmapStageOrNode: (roadmapId: string, updater: (r: Roadmap) => Roadmap) => void;
  addNodeToStage: (roadmapId: string, stageId: string, node: RoadmapNode) => void;
  addStageToRoadmap: (roadmapId: string, stage: RoadmapStage) => void;
  deleteNodeFromRoadmap: (roadmapId: string, stageId: string, nodeId: string) => void;
  exportProgressJson: () => string;
  importProgressJson: (jsonText: string) => { ok: true } | { ok: false; error: string };
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppPersistedState>(() => loadStateFromStorage());
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('roadmap');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [lastStampedNodeId, setLastStampedNodeId] = useState<string | null>(null);
  const [certificateOpen, setCertificateOpen] = useState(false);

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Check Gemini API health once on mount
  useEffect(() => {
    let active = true;
    checkApiHealth()
      .then((res) => {
        if (active) setAiConfigured(res.aiConfigured);
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeRoadmap = useMemo(() => {
    return (
      state.roadmaps.find((r) => r.id === state.activeRoadmapId) ?? state.roadmaps[0]
    );
  }, [state.roadmaps, state.activeRoadmapId]);

  const stats = useMemo(
    () => computeRoadmapStats(activeRoadmap, state.nodeStatuses),
    [activeRoadmap, state.nodeStatuses]
  );

  const stageBreakdowns = useMemo(
    () => computeStageBreakdowns(activeRoadmap, state.nodeStatuses),
    [activeRoadmap, state.nodeStatuses]
  );

  const rank = useMemo(() => computeRank(stats.percent), [stats.percent]);

  const streak = useMemo(
    () => computeStudyStreak(state.activityByDate),
    [state.activityByDate]
  );

  const progressSummaryForCoach = useMemo(
    () =>
      buildProgressSummaryForCoach(
        activeRoadmap,
        state.nodeStatuses,
        streak,
        state.quizzesPassed
      ),
    [activeRoadmap, state.nodeStatuses, streak, state.quizzesPassed]
  );

  const logActivity = (
    prev: AppPersistedState,
    type: StudyLogEntry['type'],
    label: string
  ): Pick<AppPersistedState, 'activityByDate' | 'studyLog'> => {
    const today = getTodayKey();
    const nextActivity = {
      ...prev.activityByDate,
      [today]: (prev.activityByDate[today] ?? 0) + 1,
    };
    const entry: StudyLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: today,
      timestamp: new Date().toISOString(),
      type,
      label,
    };
    return {
      activityByDate: nextActivity,
      studyLog: [entry, ...prev.studyLog].slice(0, 80),
    };
  };

  const setTheme = (mode: ThemeMode) => {
    setState((prev) => ({ ...prev, theme: mode }));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const setLearnerName = (name: string) => {
    setState((prev) => ({ ...prev, learnerName: name }));
  };

  const setActiveRoadmapId = (id: string) => {
    setSelectedNodeId(null);
    setState((prev) => ({ ...prev, activeRoadmapId: id }));
  };

  const setNodeStatus = (nodeId: string, status: NodeStatus, nodeTitle?: string) => {
    if (status === 'done') {
      setLastStampedNodeId(nodeId);
      window.setTimeout(() => {
        setLastStampedNodeId((curr) => (curr === nodeId ? null : curr));
      }, 650);
    }

    setState((prev) => {
      const prevStatus = prev.nodeStatuses[nodeId] ?? 'not_started';
      const nextStatuses = { ...prev.nodeStatuses, [nodeId]: status };
      if (status === 'done' && prevStatus !== 'done') {
        const logged = logActivity(
          prev,
          'node_done',
          `Mastered: ${nodeTitle || nodeId}`
        );
        return {
          ...prev,
          nodeStatuses: nextStatuses,
          ...logged,
        };
      }
      return {
        ...prev,
        nodeStatuses: nextStatuses,
      };
    });
  };

  const cycleNodeStatus = (nodeId: string, nodeTitle?: string) => {
    const current = state.nodeStatuses[nodeId] ?? 'not_started';
    const next = getNextNodeStatus(current);
    setNodeStatus(nodeId, next, nodeTitle);
  };

  const setNodeNote = (nodeId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      nodeNotes: { ...prev.nodeNotes, [nodeId]: note },
    }));
  };

  const saveNodeDeepDive = (nodeId: string, markdown: string) => {
    setState((prev) => ({
      ...prev,
      nodeDeepDives: { ...prev.nodeDeepDives, [nodeId]: markdown },
    }));
  };

  const appendNodeChatMessage = (nodeId: string, message: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      nodeChats: {
        ...prev.nodeChats,
        [nodeId]: [...(prev.nodeChats[nodeId] ?? []), message],
      },
    }));
  };

  const clearNodeChat = (nodeId: string) => {
    setState((prev) => ({
      ...prev,
      nodeChats: { ...prev.nodeChats, [nodeId]: [] },
    }));
  };

  const appendCoachMessage = (message: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      coachChat: [...prev.coachChat, message],
    }));
  };

  const clearCoachChat = () => {
    setState((prev) => ({ ...prev, coachChat: [] }));
  };

  const recordQuizPassed = (label: string) => {
    setState((prev) => {
      const logged = logActivity(prev, 'quiz_passed', `Passed Quiz: ${label}`);
      return {
        ...prev,
        quizzesPassed: prev.quizzesPassed + 1,
        ...logged,
      };
    });
  };

  const recordPomodoroCompleted = (minutes: number) => {
    setState((prev) => {
      const logged = logActivity(
        prev,
        'pomodoro',
        `Completed ${minutes}m Dojo Focus Session`
      );
      return {
        ...prev,
        pomodoroSessions: prev.pomodoroSessions + 1,
        ...logged,
      };
    });
  };

  const addCourse = (course: GeneratedCourse) => {
    setState((prev) => ({
      ...prev,
      courses: [course, ...prev.courses],
    }));
  };

  const toggleCourseLessonDone = (
    courseId: string,
    lessonId: string,
    label: string
  ) => {
    setState((prev) => {
      let newlyCompleted = false;
      const nextCourses = prev.courses.map((c) => {
        if (c.id !== courseId) return c;
        const exists = c.completedLessonIds.includes(lessonId);
        if (!exists) newlyCompleted = true;
        return {
          ...c,
          completedLessonIds: exists
            ? c.completedLessonIds.filter((id) => id !== lessonId)
            : [...c.completedLessonIds, lessonId],
        };
      });

      if (newlyCompleted) {
        const logged = logActivity(prev, 'course_lesson', `Course Lesson: ${label}`);
        return { ...prev, courses: nextCourses, ...logged };
      }
      return { ...prev, courses: nextCourses };
    });
  };

  const deleteCourse = (courseId: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
    }));
  };

  const addGuide = (guide: GeneratedGuide) => {
    setState((prev) => ({
      ...prev,
      guides: [guide, ...prev.guides],
    }));
  };

  const deleteGuide = (guideId: string) => {
    setState((prev) => ({
      ...prev,
      guides: prev.guides.filter((g) => g.id !== guideId),
    }));
  };

  const toggleProjectMilestone = (
    projectId: string,
    milestoneId: string,
    label: string
  ) => {
    setState((prev) => {
      const existing = prev.projectMilestonesDone[projectId] ?? [];
      const isDone = existing.includes(milestoneId);
      const nextList = isDone
        ? existing.filter((id) => id !== milestoneId)
        : [...existing, milestoneId];

      const baseNext = {
        ...prev,
        projectMilestonesDone: {
          ...prev.projectMilestonesDone,
          [projectId]: nextList,
        },
      };

      if (!isDone) {
        const logged = logActivity(prev, 'project_milestone', `Build Milestone: ${label}`);
        return { ...baseNext, ...logged };
      }
      return baseNext;
    });
  };

  const setProjectSubmission = (projectId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      projectSubmissions: { ...prev.projectSubmissions, [projectId]: text },
    }));
  };

  const setProjectReview = (projectId: string, review: string) => {
    setState((prev) => ({
      ...prev,
      projectReviews: { ...prev.projectReviews, [projectId]: review },
    }));
  };

  const addCustomRoadmap = (roadmap: Roadmap) => {
    setState((prev) => ({
      ...prev,
      roadmaps: [...prev.roadmaps, roadmap],
      activeRoadmapId: roadmap.id,
    }));
  };

  const updateRoadmapStageOrNode = (
    roadmapId: string,
    updater: (r: Roadmap) => Roadmap
  ) => {
    setState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) => (r.id === roadmapId ? updater(r) : r)),
    }));
  };

  const addNodeToStage = (roadmapId: string, stageId: string, node: RoadmapNode) => {
    updateRoadmapStageOrNode(roadmapId, (r) => ({
      ...r,
      stages: r.stages.map((s) =>
        s.id === stageId ? { ...s, nodes: [...s.nodes, node] } : s
      ),
    }));
  };

  const addStageToRoadmap = (roadmapId: string, stage: RoadmapStage) => {
    updateRoadmapStageOrNode(roadmapId, (r) => ({
      ...r,
      stages: [...r.stages, stage],
    }));
  };

  const deleteNodeFromRoadmap = (
    roadmapId: string,
    stageId: string,
    nodeId: string
  ) => {
    updateRoadmapStageOrNode(roadmapId, (r) => ({
      ...r,
      stages: r.stages.map((s) =>
        s.id === stageId
          ? { ...s, nodes: s.nodes.filter((n) => n.id !== nodeId) }
          : s
      ),
    }));
  };

  const exportProgressJson = () => {
    return JSON.stringify(state, null, 2);
  };

  const importProgressJson = (
    jsonText: string
  ): { ok: true } | { ok: false; error: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const validation = validateImportedState(parsed);
      if (validation.ok === false) {
        return { ok: false, error: validation.error };
      }
      const base = createInitialState();
      setState((prev) => {
        const mergedRoadmaps =
          Array.isArray(validation.state.roadmaps) && validation.state.roadmaps.length > 0
            ? validation.state.roadmaps
            : prev.roadmaps;
        return {
          ...base,
          ...prev,
          ...validation.state,
          roadmaps: mergedRoadmaps,
        };
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid JSON syntax. Please select a valid backup file.' };
    }
  };

  return (
    <AppContext.Provider
      value={{
        state,
        activeWorkspace,
        setActiveWorkspace,
        selectedNodeId,
        openNodeDrawer: (id) => setSelectedNodeId(id),
        closeNodeDrawer: () => setSelectedNodeId(null),
        activeRoadmap,
        stats,
        stageBreakdowns,
        rank,
        streak,
        progressSummaryForCoach,
        aiConfigured,
        lastStampedNodeId,
        certificateOpen,
        setCertificateOpen,
        toggleTheme,
        setTheme,
        setLearnerName,
        setActiveRoadmapId,
        setNodeStatus,
        cycleNodeStatus,
        setNodeNote,
        saveNodeDeepDive,
        appendNodeChatMessage,
        clearNodeChat,
        appendCoachMessage,
        clearCoachChat,
        recordQuizPassed,
        recordPomodoroCompleted,
        addCourse,
        toggleCourseLessonDone,
        deleteCourse,
        addGuide,
        deleteGuide,
        toggleProjectMilestone,
        setProjectSubmission,
        setProjectReview,
        addCustomRoadmap,
        updateRoadmapStageOrNode,
        addNodeToStage,
        addStageToRoadmap,
        deleteNodeFromRoadmap,
        exportProgressJson,
        importProgressJson,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

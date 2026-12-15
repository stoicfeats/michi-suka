import React, { useState } from 'react';
import {
  Award,
  Check,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateCustomRoadmap } from '../services/geminiService';
import type { Difficulty, Roadmap, RoadmapNode } from '../types';
import { ApiErrorBanner, ZenLoadingSkeleton } from './ApiErrorBanner';
import { HankoStamp } from './HankoStamp';

const QUICK_ROADMAP_IDEAS = ['MLOps Engineer', 'Data Engineering', 'Distributed System Design'];

export const RoadmapEditor: React.FC = () => {
  const {
    state,
    activeRoadmap,
    stats,
    setActiveRoadmapId,
    setActiveWorkspace,
    addCustomRoadmap,
    addStageToRoadmap,
    addNodeToStage,
    deleteNodeFromRoadmap,
    updateRoadmapStageOrNode,
    setLearnerName,
    setCertificateOpen,
  } = useApp();

  // AI Roadmap Generator state
  const [genTopic, setGenTopic] = useState('');
  const [genGoal, setGenGoal] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Add Stage form
  const [newStageTitle, setNewStageTitle] = useState('');
  const [newStageKanji, setNewStageKanji] = useState('新');
  const [newStageDesc, setNewStageDesc] = useState('');

  // Add Node form
  const [targetStageId, setTargetStageId] = useState(activeRoadmap.stages[0]?.id ?? '');
  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [newNodeDifficulty, setNewNodeDifficulty] = useState<Difficulty>('Intermediate');
  const [newNodeMinutes, setNewNodeMinutes] = useState(35);
  const [newNodeSummary, setNewNodeSummary] = useState('');
  const [editorNotice, setEditorNotice] = useState<string | null>(null);

  // Inline Node Edit
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');

  const effectiveTargetStageId = activeRoadmap.stages.some((s) => s.id === targetStageId)
    ? targetStageId
    : activeRoadmap.stages[0]?.id ?? '';

  const handleGenerateRoadmap = async (topicOverride?: string) => {
    const topic = (topicOverride ?? genTopic).trim();
    if (!topic || genLoading) return;
    setGenLoading(true);
    setGenError(null);
    try {
      const data = await generateCustomRoadmap({ topic, goal: genGoal.trim() || undefined });
      const slug = topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const created: Roadmap = {
        id: `custom-${slug}-${Date.now()}`,
        title: data.title || topic,
        subtitle: data.subtitle || 'Custom AI-Generated Curriculum',
        description: data.description || `Structured learning path for ${topic}.`,
        isBuiltIn: false,
        createdAt: new Date().toISOString(),
        stages: (data.stages ?? []).map((s, sIdx) => ({
          ...s,
          id: `${slug}-s${sIdx + 1}-${Date.now()}`,
          number: sIdx + 1,
          kanji: (s.kanji || '道').slice(0, 1),
          nodes: (s.nodes ?? []).map((n, nIdx) => ({
            ...n,
            id: `${slug}-s${sIdx + 1}-n${nIdx + 1}-${Date.now()}`,
            difficulty:
              n.difficulty === 'Beginner' ||
              n.difficulty === 'Intermediate' ||
              n.difficulty === 'Advanced'
                ? n.difficulty
                : 'Intermediate',
          })),
        })),
      };
      addCustomRoadmap(created);
      setGenTopic('');
      setGenGoal('');
      setEditorNotice(`Created "${created.title}" and switched active roadmap.`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate AI roadmap.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleAddStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageTitle.trim()) return;
    const nextNum = activeRoadmap.stages.length + 1;
    const stageId = `custom-stage-${Date.now()}`;
    addStageToRoadmap(activeRoadmap.id, {
      id: stageId,
      number: nextNum,
      title: newStageTitle.trim(),
      kanji: (newStageKanji.trim() || '道').slice(0, 1),
      description: newStageDesc.trim() || 'Custom stage added in Studio.',
      nodes: [],
    });
    setTargetStageId(stageId);
    setNewStageTitle('');
    setNewStageDesc('');
    setEditorNotice(`Added Stage ${nextNum}: ${newStageTitle.trim()}.`);
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTargetStageId || !newNodeTitle.trim()) return;
    const node: RoadmapNode = {
      id: `custom-node-${Date.now()}`,
      title: newNodeTitle.trim(),
      difficulty: newNodeDifficulty,
      estimatedMinutes: Math.max(10, Number(newNodeMinutes) || 30),
      summary: newNodeSummary.trim() || 'Custom learning node added in Studio.',
      coreConcept:
        newNodeSummary.trim() ||
        'Use the Generate Deep-Dive Guide button or AI Sensei tab to expand this custom topic.',
      whyItMatters: 'Tailored to your custom learning objective and system architecture goals.',
      productionMentalModel:
        'Connect this concept back to measurable latency, reliability, and evaluation metrics.',
      codeSnippet: `// Starter note for ${newNodeTitle.trim()}\nexport const topic = ${JSON.stringify(
        newNodeTitle.trim()
      )};`,
      codeLanguage: 'typescript',
      keyTakeaways: [
        'Use AI Sensei inside the drawer to explore trade-offs.',
        'Generate a mastery quiz to validate retention.',
      ],
    };
    addNodeToStage(activeRoadmap.id, effectiveTargetStageId, node);
    setNewNodeTitle('');
    setNewNodeSummary('');
    setEditorNotice(`Added node "${node.title}" to your roadmap.`);
  };

  const startEditNode = (node: RoadmapNode) => {
    setEditingNodeId(node.id);
    setEditTitle(node.title);
    setEditSummary(node.summary);
  };

  const saveEditNode = (stageId: string, nodeId: string) => {
    if (!editTitle.trim()) return;
    updateRoadmapStageOrNode(activeRoadmap.id, (r) => ({
      ...r,
      stages: r.stages.map((s) =>
        s.id === stageId
          ? {
              ...s,
              nodes: s.nodes.map((n) =>
                n.id === nodeId
                  ? { ...n, title: editTitle.trim(), summary: editSummary.trim() || n.summary }
                  : n
              ),
            }
          : s
      ),
    }));
    setEditingNodeId(null);
    setEditorNotice('Updated node details.');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 pb-20 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
        <div className="flex items-center gap-3">
          <HankoStamp kanji="印" size="md" variant="outline" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC]">
              Roadmap Studio & Menkyo Kaiden
            </h1>
            <p className="text-xs sm:text-sm text-[#6B6A66] dark:text-[#9A9891] mt-0.5">
              Customize stages and nodes, generate entirely new AI roadmaps, and print your Mastery Certificate.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCertificateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D93829] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Award className="h-4 w-4" />
          <span>Open Certificate of Mastery</span>
        </button>
      </div>

      {editorNotice && (
        <div className="flex items-center justify-between rounded-lg border border-[#3E6B48]/40 bg-[#3E6B48]/10 px-4 py-2.5 text-xs text-[#2B4E33] dark:text-[#9CD4A7]">
          <span>{editorNotice}</span>
          <button
            type="button"
            onClick={() => setActiveWorkspace('roadmap')}
            className="font-semibold underline underline-offset-2"
          >
            View on Canvas
          </button>
        </div>
      )}

      {/* Row 1: AI Roadmap Generator + Menkyo Kaiden Card */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-6 items-stretch">
        {/* Generate New AI Roadmap */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Generate New AI Roadmap
            </h2>
            <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
              Create a full 5-stage interactive curriculum (with starter study notes & code patterns) via Gemini Structured JSON.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#6B6A66] dark:text-[#9A9891]">Ideas:</span>
              {QUICK_ROADMAP_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  disabled={genLoading}
                  onClick={() => setGenTopic(idea)}
                  className="rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#222228] px-2.5 py-1 text-xs text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60"
                >
                  {idea}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
                placeholder='Topic, e.g. "MLOps & GPU Infrastructure" or "Data Engineering"'
                aria-label="New AI roadmap topic"
                className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2.5 text-sm text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
              />
              <input
                type="text"
                value={genGoal}
                onChange={(e) => setGenGoal(e.target.value)}
                placeholder="Optional goal (e.g. Preparing for Senior Staff interviews in 8 weeks)"
                aria-label="Optional roadmap goal"
                className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3.5 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC] placeholder:text-[#8C8A84] focus:border-[#D93829] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            <ApiErrorBanner error={genError} onDismiss={() => setGenError(null)} />
            {genLoading && (
              <ZenLoadingSkeleton label="Synthesizing structured multi-stage roadmap..." lines={4} />
            )}
            <button
              type="button"
              onClick={() => handleGenerateRoadmap()}
              disabled={genLoading || !genTopic.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D93829] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] disabled:opacity-50 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{genLoading ? 'Generating Roadmap...' : 'Generate New AI Roadmap'}</span>
            </button>
          </div>
        </section>

        {/* Menkyo Kaiden Certificate Panel */}
        <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                Menkyo Kaiden (免許皆伝)
              </h2>
              <HankoStamp kanji="免" size="sm" variant="outline" />
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6B6A66] dark:text-[#9A9891]">
              Traditional Japanese certificate of complete mastery. Unlocked officially at 100% roadmap completion—with Preview Mode available anytime.
            </p>

            <label className="mt-4 block text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
              <span>Name on Certificate</span>
              <input
                type="text"
                value={state.learnerName}
                onChange={(e) => setLearnerName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3 py-2 text-sm font-medium text-[#1A1A1D] dark:text-[#F3F1EC] focus:border-[#D93829] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EFECE5] dark:border-[#26262D]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B6A66] dark:text-[#9A9891]">{activeRoadmap.title}</span>
              <span className="font-mono-tabular font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                {stats.percent}% complete
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCertificateOpen(true)}
              className="w-full rounded-lg bg-[#1A1A1D] dark:bg-[#F3F1EC] px-4 py-2.5 text-xs font-semibold text-white dark:text-[#111113] hover:opacity-90 transition-opacity"
            >
              {stats.percent >= 100
                ? 'View & Print Certificate'
                : 'Preview Certificate (Preview Mode)'}
            </button>
          </div>
        </section>
      </div>

      {/* Row 2: Manual Roadmap Editor */}
      <section className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE5] dark:border-[#26262D]">
          <div>
            <h2 className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Curriculum Editor
            </h2>
            <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
              Add custom stages, insert skill nodes, or edit node descriptions in real time.
            </p>
          </div>

          <select
            value={activeRoadmap.id}
            onChange={(e) => setActiveRoadmapId(e.target.value)}
            aria-label="Select roadmap to edit"
            className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#141417] px-3 py-2 text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]"
          >
            {state.roadmaps.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.stages.length} stages)
              </option>
            ))}
          </select>
        </div>

        {/* Add Node & Add Stage Forms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleAddNode} className="space-y-3 rounded-lg bg-[#FAF8F4] dark:bg-[#141417] p-4">
            <h3 className="text-xs font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Add Custom Skill Node
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={effectiveTargetStageId}
                onChange={(e) => setTargetStageId(e.target.value)}
                aria-label="Target stage for new node"
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
              >
                {activeRoadmap.stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    Stage {s.number}: {s.title}
                  </option>
                ))}
              </select>
              <select
                value={newNodeDifficulty}
                onChange={(e) => setNewNodeDifficulty(e.target.value as Difficulty)}
                aria-label="New node difficulty"
                className="rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="flex gap-2.5">
              <input
                type="text"
                value={newNodeTitle}
                onChange={(e) => setNewNodeTitle(e.target.value)}
                placeholder="Skill node title (e.g. Speculative Decoding)"
                aria-label="New node title"
                className="flex-1 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
              />
              <input
                type="number"
                min={10}
                max={240}
                value={newNodeMinutes}
                onChange={(e) => setNewNodeMinutes(Number(e.target.value))}
                aria-label="Estimated minutes"
                className="w-20 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-2.5 py-2 text-xs font-mono-tabular text-[#1A1A1D] dark:text-[#F3F1EC]"
              />
            </div>
            <input
              type="text"
              value={newNodeSummary}
              onChange={(e) => setNewNodeSummary(e.target.value)}
              placeholder="Short 1-sentence description..."
              aria-label="New node summary"
              className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
            />
            <button
              type="submit"
              disabled={!newNodeTitle.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1A1D] dark:bg-[#F3F1EC] px-4 py-2 text-xs font-semibold text-white dark:text-[#111113] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Node</span>
            </button>
          </form>

          <form onSubmit={handleAddStage} className="space-y-3 rounded-lg bg-[#FAF8F4] dark:bg-[#141417] p-4">
            <h3 className="text-xs font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Append New Stage
            </h3>
            <div className="flex gap-2.5">
              <input
                type="text"
                value={newStageTitle}
                onChange={(e) => setNewStageTitle(e.target.value)}
                placeholder="Stage title (e.g. Inference Infrastructure & Scaling)"
                aria-label="New stage title"
                className="flex-1 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
              />
              <input
                type="text"
                maxLength={1}
                value={newStageKanji}
                onChange={(e) => setNewStageKanji(e.target.value)}
                aria-label="Stage Kanji stamp"
                title="Single Kanji character for Hanko stamp"
                className="w-14 text-center font-jp rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-2 py-2 text-sm text-[#D93829] font-bold"
              />
            </div>
            <input
              type="text"
              value={newStageDesc}
              onChange={(e) => setNewStageDesc(e.target.value)}
              placeholder="Brief stage description..."
              aria-label="New stage description"
              className="w-full rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
            />
            <button
              type="submit"
              disabled={!newStageTitle.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1A1A1D] dark:border-[#F3F1EC] px-4 py-2 text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Stage</span>
            </button>
          </form>
        </div>

        {/* Editable Stage / Node Directory */}
        <div className="space-y-4">
          {activeRoadmap.stages.map((stage) => (
            <div
              key={stage.id}
              className="rounded-lg border border-[#EFECE5] dark:border-[#26262D] p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <HankoStamp kanji={stage.kanji || '道'} size="xs" variant="outline" />
                <h3 className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
                  Stage {String(stage.number).padStart(2, '0')} — {stage.title}
                </h3>
                <span className="text-xs font-mono-tabular text-[#6B6A66] dark:text-[#9A9891]">
                  ({stage.nodes.length})
                </span>
              </div>

              <div className="divide-y divide-[#EFECE5] dark:divide-[#24242B]">
                {stage.nodes.map((node) => {
                  const isEditing = editingNodeId === node.id;
                  return (
                    <div
                      key={node.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      {isEditing ? (
                        <div className="flex-1 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="rounded border border-[#D93829] bg-white dark:bg-[#141417] px-2.5 py-1.5 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
                          />
                          <input
                            type="text"
                            value={editSummary}
                            onChange={(e) => setEditSummary(e.target.value)}
                            className="flex-1 rounded border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#141417] px-2.5 py-1.5 text-xs text-[#1A1A1D] dark:text-[#F3F1EC]"
                          />
                          <button
                            type="button"
                            onClick={() => saveEditNode(stage.id, node.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#3E6B48] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Save</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                              {node.title}
                            </p>
                            <p className="truncate text-[11.5px] text-[#6B6A66] dark:text-[#9A9891]">
                              {node.summary}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditNode(node)}
                              aria-label={`Edit ${node.title}`}
                              className="inline-flex items-center gap-1 rounded border border-[#E5E0D8] dark:border-[#2A2A30] px-2.5 py-1 text-[11px] font-medium text-[#6B6A66] hover:text-[#1A1A1D] dark:hover:text-white"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                deleteNodeFromRoadmap(activeRoadmap.id, stage.id, node.id)
                              }
                              aria-label={`Delete ${node.title}`}
                              className="inline-flex items-center rounded border border-[#E5E0D8] dark:border-[#2A2A30] p-1 text-[#8C8A84] hover:border-[#D93829] hover:text-[#D93829]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

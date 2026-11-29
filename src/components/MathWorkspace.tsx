import React, { useState, useEffect, useMemo } from 'react';
import {
  Calculator,
  BookOpen,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Sparkles,
  RefreshCw,
  FileText,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  PracticeQuestion,
  SyncedSubjectBundle,
  UserLearnerProfile,
  cleanTopicName,
  getCanonicalTopicsForBundle,
  getTopicContextText,
  isSlideOrPdfAttachment,
  mergeStudyNotesWithSlides,
  resolveTopicToCanonical,
} from '../data/scaHubData';
import {
  ChapterQuizEmptyCard,
  ClassroomChapterBar,
  ClassroomNotSyncedCard,
} from './ClassroomChapterBar';
import KahootBlitzGame from './KahootBlitzGame';

interface MathWorkspaceProps {
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  onOpenSync: () => void;
}

type MathSubTab = 'notes' | 'practice' | 'kahoot' | 'classroom';

export default function MathWorkspace({ syncedBundle, learnerProfile, onOpenSync }: MathWorkspaceProps) {
  const [subTab, setSubTab] = useState<MathSubTab>('notes');
  const [selectedChapter, setSelectedChapter] = useState<string>('All');
  const [kahootTarget, setKahootTarget] = useState<{ label?: string; trigger: number }>({ trigger: 0 });

  const [generatedProblemsByTopic, setGeneratedProblemsByTopic] = useState<Record<string, PracticeQuestion[]>>({});
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState<string>('');
  const [answerMode, setAnswerMode] = useState<'choice' | 'type'>(
    learnerProfile?.preferredQuizMode === 'type' ? 'type' : 'choice'
  );
  const [checked, setChecked] = useState<boolean>(false);
  const [isCorrect, setIsCorrect] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [showSteps, setShowSteps] = useState<boolean>(false);
  const [score, setScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });

  const [genDifficulty, setGenDifficulty] = useState<'core' | 'challenge' | 'mixed'>('mixed');
  const [generating, setGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  const canonicalTopics = useMemo(
    () => getCanonicalTopicsForBundle(syncedBundle),
    [syncedBundle]
  );

  const notes = useMemo(
    () => mergeStudyNotesWithSlides(syncedBundle),
    [syncedBundle]
  );

  const baseProblems: PracticeQuestion[] = useMemo(() => {
    const synced = syncedBundle?.studyGuide?.practiceQuestions || [];
    return synced.map((p) => ({
      ...p,
      topic: resolveTopicToCanonical(p.topic, canonicalTopics, p.question),
    }));
  }, [syncedBundle, canonicalTopics]);

  const allProblems: PracticeQuestion[] = useMemo(() => {
    const extra = Object.values(generatedProblemsByTopic).flat();
    return [...baseProblems, ...extra];
  }, [baseProblems, generatedProblemsByTopic]);

  useEffect(() => {
    setSelectedChapter('All');
    setGeneratedProblemsByTopic({});
    setCurrentIdx(0);
    resetProblemState();
    setGenError(null);
  }, [syncedBundle?.courseId, syncedBundle?.syncedAt]);

  useEffect(() => {
    setCurrentIdx(0);
    resetProblemState();
    setGenError(null);
  }, [selectedChapter]);

  const visibleNotes = useMemo(() => {
    if (selectedChapter === 'All') return notes;
    return notes.filter((n) => n.topic === selectedChapter);
  }, [notes, selectedChapter]);

  const chapterProblems = useMemo(() => {
    if (selectedChapter === 'All') return allProblems;
    if (generatedProblemsByTopic[selectedChapter]?.length) {
      return generatedProblemsByTopic[selectedChapter];
    }
    return baseProblems.filter((p) => p.topic === selectedChapter);
  }, [allProblems, baseProblems, generatedProblemsByTopic, selectedChapter]);

  const currentProblem = chapterProblems[currentIdx] || chapterProblems[0];

  function resetProblemState() {
    setSelectedOption(null);
    setTypedAnswer('');
    setChecked(false);
    setIsCorrect(false);
    setShowHint(false);
    setShowSteps(false);
  }

  const handleSelectChoice = (idx: number) => {
    if (checked || !currentProblem) return;
    setSelectedOption(idx);
    const correct = idx === currentProblem.correctIndex;
    setIsCorrect(correct);
    setChecked(true);
    setShowSteps(true);
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
  };

  const handleCheckTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked || !typedAnswer.trim() || !currentProblem) return;
    const cleanUser = typedAnswer.toLowerCase().replace(/\s+/g, '').replace(/^x=/, '').replace(/^y=/, '');
    const expectedMain = (currentProblem.answerText || currentProblem.options[currentProblem.correctIndex] || '')
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/^x=/, '')
      .replace(/^y=/, '');
    const expectedOpt = (currentProblem.options[currentProblem.correctIndex] || '')
      .toLowerCase()
      .replace(/\s+/g, '');

    const correct = cleanUser === expectedMain || cleanUser === expectedOpt;
    setIsCorrect(correct);
    setChecked(true);
    setShowSteps(true);
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
  };

  const handleGenerateForChapter = async (targetChapter = selectedChapter) => {
    if (!syncedBundle) return;
    const effectiveTopic =
      targetChapter === 'All'
        ? canonicalTopics[0] || syncedBundle.courseName
        : targetChapter;
    const topicText = getTopicContextText(syncedBundle, targetChapter);
    const noteText = (targetChapter === 'All' ? notes : visibleNotes)
      .map((n) => `${n.title}: ${n.bullets.join('; ')}`)
      .join('\n');
    const contextNotes = [topicText, noteText].filter(Boolean).join('\n\n');

    if (!contextNotes.trim()) {
      setGenError('No Classroom notes or PDFs were found for this chapter to generate problems from.');
      return;
    }

    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/study/generate-math-practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: effectiveTopic,
          difficulty: genDifficulty,
          contextNotes,
          learnerStyle: learnerProfile?.learnerStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate Math problems from this chapter.');
      }
      if (Array.isArray(data.problems) && data.problems.length > 0) {
        const key = targetChapter === 'All' ? effectiveTopic : targetChapter;
        const tagged = data.problems.map((p: PracticeQuestion) => ({
          ...p,
          topic: key,
        }));
        setGeneratedProblemsByTopic((prev) => ({
          ...prev,
          [key]: tagged,
        }));
        setCurrentIdx(0);
        resetProblemState();
      }
    } catch (err: any) {
      setGenError(err.message || 'Failed to generate Math problems.');
    } finally {
      setGenerating(false);
    }
  };

  const launchKahoot = (topicOrPdf?: string, isPdf?: boolean) => {
    setSubTab('kahoot');
    if (topicOrPdf) {
      setKahootTarget((prev) => ({
        label: topicOrPdf,
        trigger: isPdf ? prev.trigger + 1 : prev.trigger,
      }));
    }
  };

  const pdfCount = (syncedBundle?.attachmentsMeta || []).filter((a) =>
    isSlideOrPdfAttachment(a)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="text-xs text-amber-400 font-medium mb-1">
            Spartanburg Christian Academy · {syncedBundle ? syncedBundle.courseName : 'Math Hub'}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white font-display">
            Math Study Studio
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Chapters, formulas, step-by-step practice problems, and Kahoot built strictly from your Math Google Classroom.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start lg:self-auto overflow-x-auto max-w-full">
          {(
            [
              { id: 'notes', label: `Chapter Notes (${notes.length})` },
              { id: 'practice', label: `Practice Problems (${chapterProblems.length})` },
              { id: 'kahoot', label: 'Kahoot Blitz' },
              { id: 'classroom', label: `PDFs & Work (${pdfCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                subTab === t.id ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {!syncedBundle ? (
        <ClassroomNotSyncedCard
          subjectTitle="Math"
          onOpenSync={onOpenSync}
        />
      ) : (
        <>
          <ClassroomChapterBar
            chapters={canonicalTopics}
            selectedChapter={selectedChapter}
            onSelectChapter={setSelectedChapter}
            courseName={syncedBundle.courseName}
          />

          {subTab === 'notes' && (
            <div className="space-y-4">
              {visibleNotes.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  No written notes or extracted PDFs found under &ldquo;{selectedChapter}&rdquo; yet. Check &ldquo;PDFs &amp; Work&rdquo; for attached links/worksheets.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {visibleNotes.map((sec, idx) => (
                    <div key={idx} className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-amber-400 font-semibold">{sec.topic}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedChapter(sec.topic);
                              setSubTab('practice');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-300 transition"
                          >
                            Practice Chapter
                          </button>
                          <button
                            type="button"
                            onClick={() => launchKahoot(sec.topic, true)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-[11px] font-semibold text-white flex items-center gap-1 transition"
                          >
                            <Zap className="w-3 h-3" /> Kahoot
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                                window.speechSynthesis.cancel();
                                const u = new SpeechSynthesisUtterance(`${sec.title}. ${sec.bullets.join('. ')}`);
                                u.lang = 'en-US';
                                window.speechSynthesis.speak(u);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 flex items-center gap-1 transition"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-amber-400" /> Listen
                          </button>
                        </div>
                      </div>
                      <h3 className="text-lg font-bold text-white font-display">{sec.title}</h3>
                      <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                        {sec.bullets.map((b, bi) => (
                          <li key={bi} className="flex items-start gap-2">
                            <span className="text-amber-400 mt-0.5">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subTab === 'practice' && (
            chapterProblems.length === 0 || !currentProblem ? (
              <ChapterQuizEmptyCard
                chapterLabel={selectedChapter === 'All' ? syncedBundle.courseName : selectedChapter}
                building={generating}
                error={genError}
                onBuild={() => handleGenerateForChapter(selectedChapter)}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums">
                      <span className="font-semibold text-white">
                        Problem {currentIdx + 1} of {chapterProblems.length}
                      </span>
                      {currentProblem.topic && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-400">{currentProblem.topic}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-400 font-semibold">
                        Score: {score.correct}/{score.total}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setAnswerMode('choice')}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                          answerMode === 'choice' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Multiple Choice
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnswerMode('type')}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                          answerMode === 'type' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Type Answer
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-6">
                    <div className="text-lg md:text-xl font-semibold text-white font-mono leading-relaxed">
                      {currentProblem.question}
                    </div>
                  </div>

                  {currentProblem.hint && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowHint((h) => !h)}
                        className="text-xs text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-1.5"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        {showHint ? 'Hide Hint' : 'Need a Hint?'}
                      </button>
                      {showHint && (
                        <div className="mt-2 rounded-xl bg-amber-950/20 border border-amber-500/30 p-3 text-xs text-amber-200">
                          {currentProblem.hint}
                        </div>
                      )}
                    </div>
                  )}

                  {answerMode === 'choice' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentProblem.options.map((opt, idx) => {
                        const isCorrectOpt = idx === currentProblem.correctIndex;
                        const isSelected = selectedOption === idx;
                        let style = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-amber-500/60';
                        if (checked) {
                          if (isCorrectOpt) {
                            style = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-semibold';
                          } else if (isSelected) {
                            style = 'border-rose-500 bg-rose-950/30 text-rose-300';
                          } else {
                            style = 'border-slate-800/60 bg-slate-950/40 text-slate-500';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={checked}
                            onClick={() => handleSelectChoice(idx)}
                            className={`p-4 rounded-xl border text-left font-mono text-sm transition flex items-center gap-3 ${style}`}
                          >
                            <span className="w-6 h-6 rounded-md bg-slate-900 border border-slate-700 flex items-center justify-center text-xs font-sans shrink-0">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <form onSubmit={handleCheckTyped} className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={typedAnswer}
                        onChange={(e) => setTypedAnswer(e.target.value)}
                        disabled={checked}
                        placeholder="Type your answer..."
                        className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="submit"
                        disabled={checked || !typedAnswer.trim()}
                        className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold transition whitespace-nowrap"
                      >
                        Check Answer
                      </button>
                    </form>
                  )}

                  {checked && (
                    <div className="space-y-4 pt-4 border-t border-slate-800">
                      <div
                        className={`flex items-center gap-2 text-sm font-semibold ${
                          isCorrect ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-5 h-5" /> Correct!
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5" /> Correct answer:{' '}
                            <span className="text-white font-mono">
                              {currentProblem.options[currentProblem.correctIndex] || currentProblem.answerText}
                            </span>
                          </>
                        )}
                      </div>

                      {currentProblem.steps && currentProblem.steps.length > 0 && (
                        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowSteps((s) => !s)}
                            className="w-full flex items-center justify-between text-xs font-semibold text-slate-200"
                          >
                            <span>Step-by-Step Solution</span>
                            {showSteps ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          {showSteps && (
                            <ol className="space-y-1.5 pt-2 text-xs text-slate-300 list-decimal list-inside font-mono">
                              {currentProblem.steps.map((step, i) => (
                                <li key={i} className="leading-relaxed">
                                  {step}
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-slate-400">{currentProblem.explanation}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => {
                        setCurrentIdx((i) => i - 1);
                        resetProblemState();
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 transition"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIdx((i) => (i + 1) % chapterProblems.length);
                        resetProblemState();
                      }}
                      className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition"
                    >
                      {currentIdx + 1 >= chapterProblems.length ? 'Loop to Problem 1' : 'Next Problem'}
                    </button>
                  </div>
                </div>

                {/* Right Sidebar: Generate more strictly from selected Classroom chapter */}
                <div className="lg:col-span-4 space-y-5">
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <Calculator className="w-4 h-4 text-amber-400" />
                      More Chapter Practice
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Build 6 fresh worked problems strictly from your Classroom files for{' '}
                      <strong className="text-white">
                        {selectedChapter === 'All' ? syncedBundle.courseName : selectedChapter}
                      </strong>
                      .
                    </p>

                    <div>
                      <label className="text-xs text-slate-300 font-medium block mb-1">Difficulty</label>
                      <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        {(['core', 'mixed', 'challenge'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setGenDifficulty(lvl)}
                            className={`py-1.5 rounded text-xs font-medium capitalize transition ${
                              genDifficulty === lvl ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {genError && (
                      <div className="text-xs text-rose-400 bg-rose-950/30 border border-rose-500/30 rounded-lg p-2.5">
                        {genError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => handleGenerateForChapter(selectedChapter)}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center justify-center gap-2"
                    >
                      {generating ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" /> Generate 6 Chapter Problems
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {subTab === 'kahoot' && (
            <KahootBlitzGame
              subjectKey="math"
              subjectTitle="Math"
              questions={chapterProblems}
              flashcards={[]}
              notes={visibleNotes}
              syncedBundle={syncedBundle}
              learnerProfile={learnerProfile}
              focusedTopic={kahootTarget.label || (selectedChapter !== 'All' ? selectedChapter : undefined)}
              autoBuildTrigger={kahootTarget.trigger}
            />
          )}

          {subTab === 'classroom' && (
            <ClassroomFeedView
              bundle={syncedBundle}
              subjectName="Math"
              selectedChapter={selectedChapter}
              onOpenSync={onOpenSync}
              onPlayPdfKahoot={(title) => launchKahoot(title, true)}
            />
          )}
        </>
      )}
    </div>
  );
}

export function ClassroomFeedView({
  bundle,
  subjectName,
  selectedChapter = 'All',
  onOpenSync,
  onPlayPdfKahoot,
}: {
  bundle?: SyncedSubjectBundle;
  subjectName: string;
  selectedChapter?: string;
  onOpenSync: () => void;
  onPlayPdfKahoot?: (pdfTitle: string) => void;
}) {
  if (!bundle) {
    return (
      <ClassroomNotSyncedCard
        subjectTitle={subjectName}
        onOpenSync={onOpenSync}
      />
    );
  }

  const canonical = getCanonicalTopicsForBundle(bundle);
  const filterMatch = (rawTopic?: string, fallbackTitle?: string) => {
    if (!selectedChapter || selectedChapter === 'All') return true;
    const resolved = rawTopic
      ? resolveTopicToCanonical(rawTopic, canonical, fallbackTitle)
      : 'Class Materials';
    return resolved === selectedChapter;
  };

  const pdfAttachments = (bundle.attachmentsMeta || []).filter(
    (a) => isSlideOrPdfAttachment(a) && filterMatch(a.topic, a.title)
  );
  const otherAttachments = (bundle.attachmentsMeta || []).filter(
    (a) => !isSlideOrPdfAttachment(a) && filterMatch(a.topic, a.title)
  );

  // Group items cleanly by EXACT Classroom Chapter/Topic
  const groupedItems = (() => {
    const map = new Map<string, typeof bundle.items>();
    for (const item of bundle.items) {
      const ch = cleanTopicName(item.topic)
        ? resolveTopicToCanonical(item.topic, canonical, item.title)
        : 'Class Materials';
      if (selectedChapter !== 'All' && ch !== selectedChapter) continue;
      if (!map.has(ch)) map.set(ch, []);
      map.get(ch)!.push(item);
    }
    const orderIdx = new Map(canonical.map((t, i) => [t, i]));
    return Array.from(map.keys())
      .sort((a, b) => (orderIdx.get(a) ?? 999) - (orderIdx.get(b) ?? 999))
      .map((ch) => ({
        chapter: ch,
        items: map.get(ch)!,
      }));
  })();

  return (
    <div className="space-y-6">
      {bundle.studyGuide?.summary && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-2">
          <div className="text-xs text-amber-400 font-medium">
            {bundle.courseName} · Synced {bundle.syncedAt}
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{bundle.studyGuide.summary}</p>
        </div>
      )}

      {pdfAttachments.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-rose-400" /> Pulled PDFs &amp; Slide Decks ({pdfAttachments.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pdfAttachments.map((att) => {
              const ch = cleanTopicName(att.topic)
                ? resolveTopicToCanonical(att.topic, canonical, att.title)
                : 'Class Materials';
              return (
                <div key={att.id} className="rounded-xl bg-slate-900 border border-rose-500/30 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-[10px] font-bold text-rose-300 shrink-0">
                          {ch}
                        </span>
                        <div className="text-sm font-semibold text-white truncate">{att.title}</div>
                      </div>
                      {att.url && (
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-amber-400 hover:underline shrink-0 inline-flex items-center gap-1"
                        >
                          Open <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    {att.textPreview && (
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line line-clamp-5">{att.textPreview}</p>
                    )}
                  </div>

                  {onPlayPdfKahoot && (
                    <div className="pt-2 border-t border-slate-800/70 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onPlayPdfKahoot(att.title)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition inline-flex items-center gap-1.5"
                      >
                        <Zap className="w-3.5 h-3.5" /> Play Kahoot on This File
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {otherAttachments.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400" /> Imported Google Docs &amp; Files ({otherAttachments.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {otherAttachments.map((att) => {
              const ch = cleanTopicName(att.topic)
                ? resolveTopicToCanonical(att.topic, canonical, att.title)
                : 'Class Materials';
              return (
                <div key={att.id} className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] font-semibold text-amber-300 shrink-0">
                        {ch}
                      </span>
                      <div className="text-sm font-semibold text-white truncate">{att.title}</div>
                    </div>
                    {att.url && (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-400 hover:text-amber-300 shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                  {att.textPreview && (
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">{att.textPreview}</p>
                  )}
                  {onPlayPdfKahoot && att.textPreview && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onPlayPdfKahoot(att.title)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-xs font-semibold text-white transition inline-flex items-center gap-1.5"
                      >
                        <Zap className="w-3 h-3" /> Play Kahoot
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-amber-400" /> Assignments &amp; Materials ({groupedItems.reduce((s, g) => s + g.items.length, 0)})
        </h3>
        {groupedItems.length === 0 ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 text-center text-xs text-slate-400">
            No Classroom posts found under this chapter filter.
          </div>
        ) : (
          groupedItems.map((group) => (
            <div key={group.chapter} className="space-y-2.5">
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider px-1">
                {group.chapter} ({group.items.length})
              </div>
              <div className="space-y-2.5">
                {group.items.map((item) => (
                  <div key={item.id} className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-white">{item.title}</div>
                      <div className="text-xs text-slate-400">
                        {[item.kind, item.topic, item.dueDate ? `Due ${item.dueDate}` : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    {item.description && (
                      <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">{item.description}</p>
                    )}
                    {item.links.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {item.links.map((lk, li) => (
                          <a
                            key={li}
                            href={lk.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-amber-400 hover:underline inline-flex items-center gap-1"
                          >
                            {lk.title} <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

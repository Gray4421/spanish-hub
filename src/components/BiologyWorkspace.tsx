import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Volume2,
  Lightbulb,
  Zap,
} from 'lucide-react';
import {
  PracticeQuestion,
  StudyFlashcard,
  SyncedSubjectBundle,
  UserLearnerProfile,
  getCanonicalTopicsForBundle,
  getTopicContextText,
  isSlideOrPdfAttachment,
  mergeStudyNotesWithSlides,
  resolveTopicToCanonical,
} from '../data/scaHubData';
import { ClassroomFeedView } from './MathWorkspace';
import {
  ChapterQuizEmptyCard,
  ClassroomChapterBar,
  ClassroomNotSyncedCard,
} from './ClassroomChapterBar';
import KahootBlitzGame from './KahootBlitzGame';

type BiologySubTab = 'notes' | 'recall' | 'practice' | 'classroom';

function speakTerm(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }
}

export default function BiologyWorkspace({
  syncedBundle,
  learnerProfile,
  onOpenSync,
}: {
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  onOpenSync: () => void;
}) {
  const [subTab, setSubTab] = useState<BiologySubTab>('notes');
  const [recallMode, setRecallMode] = useState<'flashcards' | 'drill'>('flashcards');
  const [practiceMode, setPracticeMode] = useState<'kahoot' | 'quiz'>('kahoot');
  const [selectedChapter, setSelectedChapter] = useState<string>('All');
  const [kahootTarget, setKahootTarget] = useState<{ label?: string; trigger: number }>({ trigger: 0 });

  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [drillIdx, setDrillIdx] = useState<number>(0);
  const [drillInput, setDrillInput] = useState<string>('');
  const [drillChecked, setDrillChecked] = useState<boolean>(false);
  const [drillCorrect, setDrillCorrect] = useState<boolean>(false);
  const [showDrillHint, setShowDrillHint] = useState<boolean>(false);
  const [drillScore, setDrillScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });

  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizDone, setQuizDone] = useState<boolean>(false);
  const [builtQuestionsByTopic, setBuiltQuestionsByTopic] = useState<Record<string, PracticeQuestion[]>>({});
  const [buildingQuiz, setBuildingQuiz] = useState<boolean>(false);
  const [buildError, setBuildError] = useState<string | null>(null);

  const canonicalTopics = useMemo(
    () => getCanonicalTopicsForBundle(syncedBundle),
    [syncedBundle]
  );

  const notes = useMemo(
    () => mergeStudyNotesWithSlides(syncedBundle),
    [syncedBundle]
  );

  const allFlashcards: StudyFlashcard[] = useMemo(() => {
    const raw = syncedBundle?.studyGuide?.flashcards || [];
    return raw.map((c) => ({
      ...c,
      category: resolveTopicToCanonical(c.category, canonicalTopics, c.front),
    }));
  }, [syncedBundle, canonicalTopics]);

  const allQuestions: PracticeQuestion[] = useMemo(() => {
    const raw = syncedBundle?.studyGuide?.practiceQuestions || [];
    const mapped = raw.map((q) => ({
      ...q,
      topic: resolveTopicToCanonical(q.topic, canonicalTopics, q.question),
    }));
    const built = Object.values(builtQuestionsByTopic).flat();
    return [...mapped, ...built];
  }, [syncedBundle, canonicalTopics, builtQuestionsByTopic]);

  const visibleNotes = useMemo(() => {
    if (selectedChapter === 'All') return notes;
    return notes.filter((n) => n.topic === selectedChapter);
  }, [notes, selectedChapter]);

  const flashcards = useMemo(() => {
    if (selectedChapter === 'All') return allFlashcards;
    return allFlashcards.filter((c) => c.category === selectedChapter);
  }, [allFlashcards, selectedChapter]);

  const drills = useMemo(
    () =>
      flashcards.map((fc) => ({
        prompt: fc.back,
        answer: fc.front,
        category: fc.category,
        hint: `Chapter: ${fc.category} · Starts with "${fc.front.slice(0, 2)}"`,
      })),
    [flashcards]
  );

  const questions = useMemo(() => {
    if (selectedChapter === 'All') return allQuestions;
    if (builtQuestionsByTopic[selectedChapter]?.length) {
      return builtQuestionsByTopic[selectedChapter];
    }
    return allQuestions.filter((q) => q.topic === selectedChapter);
  }, [allQuestions, builtQuestionsByTopic, selectedChapter]);

  const pdfCount = (syncedBundle?.attachmentsMeta || []).filter((a) =>
    isSlideOrPdfAttachment(a)
  ).length;

  useEffect(() => {
    setQuizIdx(0);
    setAnswers({});
    setQuizDone(false);
    setFlipped({});
    setDrillIdx(0);
    setDrillInput('');
    setDrillChecked(false);
    setSelectedChapter('All');
    setBuiltQuestionsByTopic({});
    setBuildError(null);
  }, [syncedBundle?.courseId, syncedBundle?.syncedAt]);

  useEffect(() => {
    setQuizIdx(0);
    setAnswers({});
    setQuizDone(false);
    setDrillIdx(0);
    setDrillInput('');
    setDrillChecked(false);
    setBuildError(null);
  }, [selectedChapter]);

  const activeDrill = drills[drillIdx] || drills[0];
  const activeQ = questions[quizIdx];
  const chosen = answers[quizIdx];
  const scoreCount = questions.reduce(
    (acc, q, i) => (answers[i] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const checkDrill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDrill || drillChecked || !drillInput.trim()) return;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const ok =
      norm(drillInput) === norm(activeDrill.answer) ||
      (norm(activeDrill.answer).includes(norm(drillInput)) && norm(drillInput).length >= 3);
    setDrillCorrect(ok);
    setDrillChecked(true);
    setDrillScore((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
  };

  const handleBuildChapterQuiz = async () => {
    if (!syncedBundle) return;
    const targetTopic = selectedChapter === 'All' ? syncedBundle.courseName : selectedChapter;
    const sourceText = [
      getTopicContextText(syncedBundle, selectedChapter),
      visibleNotes.map((n) => `${n.title}: ${n.bullets.join('; ')}`).join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n');

    if (!sourceText.trim()) {
      setBuildError('No readable notes or PDF text found in Classroom for this chapter.');
      return;
    }

    setBuildingQuiz(true);
    setBuildError(null);
    try {
      const res = await fetch('/api/study/generate-quiz-from-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'Biology',
          topicTitle: targetTopic,
          sourceText,
          learnerStyle: learnerProfile?.learnerStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not build chapter quiz.');
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        const key = selectedChapter === 'All' ? canonicalTopics[0] || targetTopic : selectedChapter;
        setBuiltQuestionsByTopic((prev) => ({
          ...prev,
          [key]: data.questions.map((q: PracticeQuestion) => ({ ...q, topic: key })),
        }));
      }
    } catch (err: any) {
      setBuildError(err.message || 'Failed to build Biology chapter quiz.');
    } finally {
      setBuildingQuiz(false);
    }
  };

  const launchKahoot = (topicOrPdf?: string, isPdf?: boolean) => {
    setSubTab('practice');
    setPracticeMode('kahoot');
    if (topicOrPdf) {
      setKahootTarget((prev) => ({
        label: topicOrPdf,
        trigger: isPdf ? prev.trigger + 1 : prev.trigger,
      }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="text-xs text-amber-400 font-medium mb-1">
            Spartanburg Christian Academy · {syncedBundle ? syncedBundle.courseName : 'Biology Hub'}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white font-display">
            Biology Study Studio
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Organized 100% by your Google Classroom Biology chapters, notes, key terms, quizzes, and lab PDFs.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start lg:self-auto overflow-x-auto max-w-full">
          {(
            [
              { id: 'notes', label: `Chapter Notes (${notes.length})` },
              { id: 'recall', label: `Terms & Recall (${allFlashcards.length})` },
              { id: 'practice', label: `Quiz & Kahoot (${questions.length})` },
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
          subjectTitle="Biology"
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
            visibleNotes.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                No study notes or PDF text extracted under &ldquo;{selectedChapter}&rdquo; yet. Check &ldquo;PDFs &amp; Work&rdquo; for attached Classroom items.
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
                          onClick={() => launchKahoot(sec.topic, true)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-[11px] font-semibold text-white flex items-center gap-1 transition"
                        >
                          <Zap className="w-3 h-3" /> Kahoot
                        </button>
                        <button
                          type="button"
                          onClick={() => speakTerm(`${sec.title}. ${sec.bullets.join('. ')}`)}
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
            )
          )}

          {subTab === 'recall' && (
            flashcards.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                No Biology vocabulary cards were extracted for &ldquo;{selectedChapter}&rdquo;. Try &ldquo;All Chapters&rdquo; or review Chapter Notes.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 w-fit">
                  <button
                    type="button"
                    onClick={() => setRecallMode('flashcards')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      recallMode === 'flashcards' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Audio Flashcards ({flashcards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecallMode('drill')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      recallMode === 'drill' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Type Term Drill ({drills.length})
                  </button>
                </div>

                {recallMode === 'flashcards' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {flashcards.map((card, idx) => {
                      const isFlipped = !!flipped[idx];
                      return (
                        <div
                          key={idx}
                          onClick={() => setFlipped((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                          className="cursor-pointer text-left h-52 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 p-5 flex flex-col justify-between transition"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-400 font-medium">
                            <span className="truncate">
                              {card.category} · {isFlipped ? 'Definition' : 'Term'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakTerm(isFlipped ? card.back : card.front);
                              }}
                              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-amber-400 hover:text-amber-300 shrink-0"
                              title="Listen"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="my-auto">
                            {!isFlipped ? (
                              <div className="text-lg font-bold text-white font-display">{card.front}</div>
                            ) : (
                              <div className="text-sm text-emerald-300 leading-relaxed">{card.back}</div>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">Click card to flip</div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  activeDrill && (
                    <div className="max-w-2xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
                      <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3 tabular-nums">
                        <span>
                          Term {drillIdx + 1} of {drills.length} · {activeDrill.category}
                        </span>
                        <span className="text-emerald-400 font-semibold">
                          Score: {drillScore.correct}/{drillScore.total}
                        </span>
                      </div>

                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-5 space-y-2">
                        <div className="text-xs text-amber-400 font-medium">Name the term from your Biology class notes</div>
                        <p className="text-base font-semibold text-white leading-relaxed">{activeDrill.prompt}</p>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setShowDrillHint((h) => !h)}
                          className="text-xs text-amber-400 hover:text-amber-300 inline-flex items-center gap-1.5"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          {showDrillHint ? 'Hide Hint' : 'Show Hint'}
                        </button>
                        {showDrillHint && (
                          <div className="mt-2 rounded-xl bg-amber-950/20 border border-amber-500/30 p-3 text-xs text-amber-200">
                            {activeDrill.hint}
                          </div>
                        )}
                      </div>

                      <form onSubmit={checkDrill} className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          value={drillInput}
                          disabled={drillChecked}
                          onChange={(e) => setDrillInput(e.target.value)}
                          placeholder="Type your answer..."
                          className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                        />
                        <button
                          type="submit"
                          disabled={drillChecked || !drillInput.trim()}
                          className="px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-semibold text-white transition"
                        >
                          Check
                        </button>
                      </form>

                      {drillChecked && (
                        <div
                          className={`rounded-xl border p-4 text-xs flex items-center justify-between gap-3 ${
                            drillCorrect
                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                              : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-semibold">
                            {drillCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                            <span>Answer: {activeDrill.answer}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakTerm(`${activeDrill.answer}. ${activeDrill.prompt}`)}
                            className="text-amber-300 hover:underline flex items-center gap-1"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Listen
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                        <button
                          type="button"
                          disabled={drillIdx === 0}
                          onClick={() => {
                            setDrillIdx((i) => i - 1);
                            setDrillInput('');
                            setDrillChecked(false);
                            setShowDrillHint(false);
                          }}
                          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 transition"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDrillIdx((i) => (i + 1) % drills.length);
                            setDrillInput('');
                            setDrillChecked(false);
                            setShowDrillHint(false);
                          }}
                          className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition"
                        >
                          Next Term
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            )
          )}

          {subTab === 'practice' && (
            <div className="space-y-5">
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 w-fit">
                <button
                  type="button"
                  onClick={() => setPracticeMode('kahoot')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                    practiceMode === 'kahoot' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" /> Kahoot Speed Blitz
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeMode('quiz')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                    practiceMode === 'quiz' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Chapter Quiz ({questions.length})
                </button>
              </div>

              {practiceMode === 'kahoot' ? (
                <KahootBlitzGame
                  subjectKey="biology"
                  subjectTitle="Biology"
                  questions={questions}
                  flashcards={flashcards}
                  notes={visibleNotes}
                  syncedBundle={syncedBundle}
                  learnerProfile={learnerProfile}
                  focusedTopic={kahootTarget.label || (selectedChapter !== 'All' ? selectedChapter : undefined)}
                  autoBuildTrigger={kahootTarget.trigger}
                />
              ) : questions.length === 0 ? (
                <ChapterQuizEmptyCard
                  chapterLabel={selectedChapter === 'All' ? syncedBundle.courseName : selectedChapter}
                  building={buildingQuiz}
                  error={buildError}
                  onBuild={handleBuildChapterQuiz}
                />
              ) : (
                <div className="max-w-3xl mx-auto">
                  {quizDone ? (
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-5">
                      <h3 className="text-2xl font-bold text-white font-display">Biology Quiz Complete</h3>
                      <p className="text-sm text-slate-300 tabular-nums">
                        Score: <span className="font-bold text-amber-400">{scoreCount}</span> / {questions.length} (
                        {Math.round((scoreCount / Math.max(1, questions.length)) * 100)}%)
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setQuizIdx(0);
                          setAnswers({});
                          setQuizDone(false);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition inline-flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" /> Retake Quiz
                      </button>
                    </div>
                  ) : activeQ ? (
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
                      <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3 tabular-nums">
                        <span>
                          Question {quizIdx + 1} of {questions.length}
                          {activeQ.topic ? ` · ${activeQ.topic}` : ''}
                        </span>
                        <span className="text-amber-400 font-semibold">Correct: {scoreCount}</span>
                      </div>

                      <h3 className="text-base md:text-lg font-bold text-white leading-relaxed">{activeQ.question}</h3>

                      <div className="space-y-2.5">
                        {activeQ.options.map((opt, idx) => {
                          const isSelected = chosen === idx;
                          const isCorrectOpt = idx === activeQ.correctIndex;
                          let cls = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-amber-500/60';
                          if (chosen !== undefined) {
                            if (isCorrectOpt) {
                              cls = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-semibold';
                            } else if (isSelected) {
                              cls = 'border-rose-500 bg-rose-950/30 text-rose-300';
                            } else {
                              cls = 'border-slate-800/60 bg-slate-950/40 text-slate-500';
                            }
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={chosen !== undefined}
                              onClick={() => setAnswers((prev) => ({ ...prev, [quizIdx]: idx }))}
                              className={`w-full text-left p-4 rounded-xl border text-xs md:text-sm transition flex items-center gap-3 ${cls}`}
                            >
                              <span className="w-6 h-6 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center text-xs shrink-0">
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {chosen !== undefined && (
                        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs space-y-1.5">
                          <div
                            className={`font-semibold flex items-center gap-2 ${
                              chosen === activeQ.correctIndex ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {chosen === activeQ.correctIndex ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" /> Correct
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4" /> Incorrect
                              </>
                            )}
                          </div>
                          <p className="text-slate-300 leading-relaxed">{activeQ.explanation}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                        <button
                          type="button"
                          disabled={quizIdx === 0}
                          onClick={() => setQuizIdx((i) => i - 1)}
                          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 transition"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (quizIdx + 1 >= questions.length) {
                              setQuizDone(true);
                            } else {
                              setQuizIdx((i) => i + 1);
                            }
                          }}
                          className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition"
                        >
                          {quizIdx + 1 >= questions.length ? 'Finish Quiz' : 'Next Question'}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {subTab === 'classroom' && (
            <ClassroomFeedView
              bundle={syncedBundle}
              subjectName="Biology"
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

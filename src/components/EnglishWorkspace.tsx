import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Volume2,
  Zap,
  BookOpen,
  Layers,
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

interface EnglishWorkspaceProps {
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  onOpenSync: () => void;
}

type EnglishSubTab = 'notes' | 'practice' | 'classroom';

function speakEnglishText(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }
}

export default function EnglishWorkspace({
  syncedBundle,
  learnerProfile,
  onOpenSync,
}: EnglishWorkspaceProps) {
  const [subTab, setSubTab] = useState<EnglishSubTab>('notes');
  const [practiceMode, setPracticeMode] = useState<'kahoot' | 'quiz'>('kahoot');
  const [selectedChapter, setSelectedChapter] = useState<string>('All');
  const [kahootTarget, setKahootTarget] = useState<{ label?: string; trigger: number }>({ trigger: 0 });

  // No flashcards in English by default unless student wants them
  const [showOptionalFlashcards, setShowOptionalFlashcards] = useState<boolean>(
    learnerProfile?.preferredQuizMode === 'flashcards'
  );
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  // Chapter Quiz state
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

  const mergedNotes = useMemo(
    () => mergeStudyNotesWithSlides(syncedBundle),
    [syncedBundle]
  );

  const flashcards: StudyFlashcard[] = useMemo(() => {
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

  useEffect(() => {
    setQuizIdx(0);
    setAnswers({});
    setQuizDone(false);
    setFlipped({});
    setSelectedChapter('All');
    setBuiltQuestionsByTopic({});
    setBuildError(null);
    setShowOptionalFlashcards(learnerProfile?.preferredQuizMode === 'flashcards');
  }, [syncedBundle?.courseId, syncedBundle?.syncedAt, learnerProfile?.preferredQuizMode]);

  const visibleNotes = useMemo(() => {
    if (selectedChapter === 'All') return mergedNotes;
    return mergedNotes.filter((n) => n.topic === selectedChapter);
  }, [mergedNotes, selectedChapter]);

  const visibleFlashcards = useMemo(() => {
    if (selectedChapter === 'All') return flashcards;
    return flashcards.filter((c) => c.category === selectedChapter);
  }, [flashcards, selectedChapter]);

  const chapterQuestions = useMemo(() => {
    if (selectedChapter === 'All') return allQuestions;
    if (builtQuestionsByTopic[selectedChapter]?.length) {
      return builtQuestionsByTopic[selectedChapter];
    }
    return allQuestions.filter((q) => q.topic === selectedChapter);
  }, [allQuestions, builtQuestionsByTopic, selectedChapter]);

  useEffect(() => {
    setQuizIdx(0);
    setAnswers({});
    setQuizDone(false);
    setBuildError(null);
  }, [selectedChapter]);

  const activeQ = chapterQuestions[quizIdx];
  const chosen = answers[quizIdx];
  const scoreCount = chapterQuestions.reduce(
    (acc, q, i) => (answers[i] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const pdfCount = (syncedBundle?.attachmentsMeta || []).filter((a) =>
    isSlideOrPdfAttachment(a)
  ).length;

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
      setBuildError('No readable notes or PDFs found in Classroom for this chapter.');
      return;
    }

    setBuildingQuiz(true);
    setBuildError(null);
    try {
      const res = await fetch('/api/study/generate-quiz-from-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'English',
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
      setBuildError(err.message || 'Failed to build English chapter quiz.');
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
            Spartanburg Christian Academy · {syncedBundle ? syncedBundle.courseName : 'English Hub'}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white font-display">
            English Literature &amp; Writing
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Strictly organized by your English Google Classroom units, reading notes, quizzes, and class files.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start lg:self-auto overflow-x-auto max-w-full">
          {(
            [
              { id: 'notes', label: `Reading & Notes (${mergedNotes.length})` },
              { id: 'practice', label: `Quiz & Kahoot (${chapterQuestions.length})` },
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
          subjectTitle="English"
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
            <div className="space-y-5">
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Notes pulled directly from your synced English Docs, PDFs, and Classroom posts.
                  </span>
                </div>
                {flashcards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowOptionalFlashcards((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 transition inline-flex items-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {showOptionalFlashcards
                      ? 'Hide Optional Cards'
                      : `Optional Term Cards (${visibleFlashcards.length})`}
                  </button>
                )}
              </div>

              {visibleNotes.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  No written notes or extracted PDFs found under &ldquo;{selectedChapter}&rdquo; yet. Open &ldquo;PDFs &amp; Work&rdquo; to view attached Classroom files.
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
                            onClick={() => speakEnglishText(`${sec.title}. ${sec.bullets.join('. ')}`)}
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

              {showOptionalFlashcards && visibleFlashcards.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-slate-800">
                  <div className="text-xs font-bold text-amber-300">
                    Optional English Term Cards ({visibleFlashcards.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visibleFlashcards.map((card, idx) => {
                      const isFlipped = !!flipped[idx];
                      return (
                        <div
                          key={idx}
                          onClick={() => setFlipped((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                          className="cursor-pointer text-left h-44 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 p-5 flex flex-col justify-between transition"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-400 font-medium">
                            <span className="truncate">{card.category}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakEnglishText(isFlipped ? card.back : card.front);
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
                          <div className="text-[11px] text-slate-500">Click to flip</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {subTab === 'practice' && (
            <div className="space-y-5">
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start w-fit">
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
                  Chapter Review Quiz ({chapterQuestions.length})
                </button>
              </div>

              {practiceMode === 'kahoot' ? (
                <KahootBlitzGame
                  subjectKey="english"
                  subjectTitle="English"
                  questions={chapterQuestions}
                  flashcards={showOptionalFlashcards ? visibleFlashcards : []}
                  notes={visibleNotes}
                  syncedBundle={syncedBundle}
                  learnerProfile={learnerProfile}
                  focusedTopic={kahootTarget.label || (selectedChapter !== 'All' ? selectedChapter : undefined)}
                  autoBuildTrigger={kahootTarget.trigger}
                />
              ) : chapterQuestions.length === 0 ? (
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
                      <h3 className="text-2xl font-bold text-white font-display">English Quiz Complete</h3>
                      <p className="text-sm text-slate-300 tabular-nums">
                        Score: <span className="font-bold text-amber-400">{scoreCount}</span> / {chapterQuestions.length} (
                        {Math.round((scoreCount / Math.max(1, chapterQuestions.length)) * 100)}%)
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
                          Question {quizIdx + 1} of {chapterQuestions.length}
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
                            if (quizIdx + 1 >= chapterQuestions.length) {
                              setQuizDone(true);
                            } else {
                              setQuizIdx((i) => i + 1);
                            }
                          }}
                          className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition"
                        >
                          {quizIdx + 1 >= chapterQuestions.length ? 'Finish Quiz' : 'Next Question'}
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
              subjectName="English"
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

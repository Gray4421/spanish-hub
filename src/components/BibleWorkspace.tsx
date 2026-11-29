import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  ScrollText,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  PracticeQuestion,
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

type BibleSubTab = 'lessons' | 'scripture' | 'practice' | 'classroom';

interface ScriptureTruthItem {
  id: string;
  referenceOrPrompt: string;
  truthOrVerseText: string;
  chapter: string;
  kind: 'Memory Verse / Scripture' | 'Key Lesson Truth';
}

function speakText(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }
}

export default function BibleWorkspace({
  syncedBundle,
  learnerProfile,
  onOpenSync,
}: {
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  onOpenSync: () => void;
}) {
  const [subTab, setSubTab] = useState<BibleSubTab>('lessons');
  const [practiceMode, setPracticeMode] = useState<'kahoot' | 'quiz'>('kahoot');
  const [selectedChapter, setSelectedChapter] = useState<string>('All');
  const [kahootTarget, setKahootTarget] = useState<{ label?: string; trigger: number }>({ trigger: 0 });

  // Memory Verses & Key Truths interactive study state
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [hideAllVerses, setHideAllVerses] = useState<boolean>(false);

  // Quiz state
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

  const lessonNotes = useMemo(
    () => mergeStudyNotesWithSlides(syncedBundle),
    [syncedBundle]
  );

  // Extract Scripture passages, memory verses, and key doctrinal truths ONLY from synced Bible Classroom data
  const allScriptureItems: ScriptureTruthItem[] = useMemo(() => {
    if (!syncedBundle) return [];
    const items: ScriptureTruthItem[] = [];
    const seen = new Set<string>();

    // 1. From synced studyGuide flashcards (specifically tailored for Bible memory verses/principles)
    (syncedBundle.studyGuide?.flashcards || []).forEach((fc, idx) => {
      const chapter = resolveTopicToCanonical(fc.category, canonicalTopics, fc.front);
      const isScripture = /\d+:\d+|verse|psalm|proverbs|genesis|exodus|matthew|mark|luke|john|acts|romans|corinthians|galatians|ephesians|philippians|colossians|thessalonians|timothy|hebrews|james|peter|revelation|isaiah|jeremiah/i.test(
        `${fc.front} ${fc.back}`
      );
      const key = fc.front.toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: `fc-${idx}`,
          referenceOrPrompt: fc.front,
          truthOrVerseText: fc.back,
          chapter,
          kind: isScripture ? 'Memory Verse / Scripture' : 'Key Lesson Truth',
        });
      }
    });

    // 2. Also scan synced Classroom posts & PDFs directly for Scripture verse citations (e.g., Romans 8:28, John 3:16)
    const bibleRefRegex =
      /\b(?:[1-3]\s)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Isaiah|Jeremiah|Ezekiel|Daniel|Hosea|Joel|Amos|Jonah|Micah|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Hebrews|James|Peter|Jude|Revelation)\s+\d+:\d+(?:[-–]\d+)?\b/i;

    for (const sec of lessonNotes) {
      for (let bi = 0; bi < sec.bullets.length; bi++) {
        const bullet = sec.bullets[bi];
        const match = bullet.match(bibleRefRegex);
        if (match) {
          const refLabel = match[0];
          const key = `${sec.topic.toLowerCase()}::${refLabel.toLowerCase()}`;
          if (!seen.has(key)) {
            seen.add(key);
            items.push({
              id: `note-${sec.title}-${bi}`,
              referenceOrPrompt: refLabel,
              truthOrVerseText: bullet,
              chapter: sec.topic,
              kind: 'Memory Verse / Scripture',
            });
          }
        }
      }
    }

    return items;
  }, [syncedBundle, canonicalTopics, lessonNotes]);

  const allQuestions: PracticeQuestion[] = useMemo(() => {
    const raw = syncedBundle?.studyGuide?.practiceQuestions || [];
    const mapped = raw.map((q) => ({
      ...q,
      topic: resolveTopicToCanonical(q.topic, canonicalTopics, q.question),
    }));
    const built = Object.values(builtQuestionsByTopic).flat();
    return [...mapped, ...built];
  }, [syncedBundle, canonicalTopics, builtQuestionsByTopic]);

  const visibleLessons = useMemo(() => {
    if (selectedChapter === 'All') return lessonNotes;
    return lessonNotes.filter((n) => n.topic === selectedChapter);
  }, [lessonNotes, selectedChapter]);

  const visibleScripture = useMemo(() => {
    if (selectedChapter === 'All') return allScriptureItems;
    return allScriptureItems.filter((s) => s.chapter === selectedChapter);
  }, [allScriptureItems, selectedChapter]);

  const chapterQuestions = useMemo(() => {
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
    setSelectedChapter('All');
    setRevealedCards({});
    setHideAllVerses(false);
    setQuizIdx(0);
    setAnswers({});
    setQuizDone(false);
    setBuiltQuestionsByTopic({});
    setBuildError(null);
  }, [syncedBundle?.courseId, syncedBundle?.syncedAt]);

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

  const handleBuildChapterQuiz = async () => {
    if (!syncedBundle) return;
    const targetTopic = selectedChapter === 'All' ? syncedBundle.courseName : selectedChapter;
    const sourceText = [
      getTopicContextText(syncedBundle, selectedChapter),
      visibleLessons.map((n) => `${n.title}: ${n.bullets.join('; ')}`).join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n');

    if (!sourceText.trim()) {
      setBuildError('No readable notes or PDFs found in your Bible Classroom for this chapter.');
      return;
    }

    setBuildingQuiz(true);
    setBuildError(null);
    try {
      const res = await fetch('/api/study/generate-quiz-from-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'Bible',
          topicTitle: targetTopic,
          sourceText,
          learnerStyle: learnerProfile?.learnerStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not build Bible quiz for this lesson.');
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        const key = selectedChapter === 'All' ? canonicalTopics[0] || targetTopic : selectedChapter;
        setBuiltQuestionsByTopic((prev) => ({
          ...prev,
          [key]: data.questions.map((q: PracticeQuestion) => ({ ...q, topic: key })),
        }));
      }
    } catch (err: any) {
      setBuildError(err.message || 'Failed to build Bible chapter quiz.');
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
      {/* Purpose-Built Bible Class Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="text-xs text-amber-400 font-medium mb-1">
            Spartanburg Christian Academy · {syncedBundle ? syncedBundle.courseName : 'Bible Class Hub'}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white font-display">
            Bible Class Study Companion
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Lesson notes, Scripture memory passages, and chapter checks pulled strictly from your Bible Google Classroom.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start lg:self-auto overflow-x-auto max-w-full">
          {(
            [
              { id: 'lessons', label: `Lesson Notes (${lessonNotes.length})` },
              { id: 'scripture', label: `Scripture & Truths (${allScriptureItems.length})` },
              { id: 'practice', label: `Quiz & Kahoot (${chapterQuestions.length})` },
              { id: 'classroom', label: `Assignments & PDFs (${pdfCount})` },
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
          subjectTitle="Bible"
          description="Connect Google Classroom to load your exact Bible lessons, teacher handouts, memory verses, and Scripture study notes—zero generic or outside material."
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

          {/* Tab 1: Bible Lesson Notes organized strictly by exact Classroom topics */}
          {subTab === 'lessons' && (
            visibleLessons.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                No Bible lesson notes or PDFs found under &ldquo;{selectedChapter}&rdquo; yet. Check &ldquo;Assignments &amp; PDFs&rdquo; to inspect attached links or readings.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {visibleLessons.map((sec, idx) => (
                  <article
                    key={idx}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                      <span className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                        <ScrollText className="w-3.5 h-3.5 shrink-0" />
                        {sec.topic}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => launchKahoot(sec.topic, true)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-[11px] font-semibold text-white flex items-center gap-1 transition"
                        >
                          <Zap className="w-3 h-3" /> Kahoot
                        </button>
                        <button
                          type="button"
                          onClick={() => speakText(`${sec.title}. ${sec.bullets.join('. ')}`)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 flex items-center gap-1 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-amber-400" /> Listen
                        </button>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-white font-display">{sec.title}</h3>
                    <ul className="space-y-2 text-xs md:text-sm text-slate-300 leading-relaxed">
                      {sec.bullets.map((b, bi) => (
                        <li key={bi} className="flex items-start gap-2.5">
                          <span className="text-amber-400 mt-1 shrink-0">•</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )
          )}

          {/* Tab 2: Purpose-Built Scripture & Memory Passage Study View */}
          {subTab === 'scripture' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Scripture passages, memory verses, and lesson takeaways extracted directly from your Bible Classroom posts &amp; PDFs.
                  </span>
                </div>
                {visibleScripture.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextHide = !hideAllVerses;
                      setHideAllVerses(nextHide);
                      setRevealedCards({});
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 transition inline-flex items-center gap-1.5"
                  >
                    {hideAllVerses ? (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Show All Verses &amp; Answers
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Hide Text to Test Memory
                      </>
                    )}
                  </button>
                )}
              </div>

              {visibleScripture.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  No Scripture verses or key truths were found under &ldquo;{selectedChapter}&rdquo;. Try selecting &ldquo;All Chapters&rdquo; or check Lesson Notes.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleScripture.map((item) => {
                    const isHidden = hideAllVerses && !revealedCards[item.id];
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-amber-400">
                              {item.chapter} · {item.kind}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                speakText(`${item.referenceOrPrompt}. ${item.truthOrVerseText}`)
                              }
                              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-amber-400 hover:text-amber-300 transition"
                              title="Read aloud"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-lg font-bold text-white font-display">
                            {item.referenceOrPrompt}
                          </div>

                          {isHidden ? (
                            <div className="rounded-xl bg-slate-950 border border-dashed border-slate-700 p-4 text-xs text-slate-400 italic">
                              Verse / key truth hidden — recite or recall it from memory, then reveal below to check.
                            </div>
                          ) : (
                            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs md:text-sm text-emerald-200 leading-relaxed">
                              {item.truthOrVerseText}
                            </div>
                          )}
                        </div>

                        {hideAllVerses && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedCards((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            className="self-start px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition inline-flex items-center gap-1.5"
                          >
                            {revealedCards[item.id] ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" /> Hide Again
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" /> Reveal to Check
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Bible Chapter Quiz & Kahoot */}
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
                  Lesson Study Quiz ({chapterQuestions.length})
                </button>
              </div>

              {practiceMode === 'kahoot' ? (
                <KahootBlitzGame
                  subjectKey="bible"
                  subjectTitle="Bible"
                  questions={chapterQuestions}
                  flashcards={allScriptureItems.map((s) => ({
                    front: s.referenceOrPrompt,
                    back: s.truthOrVerseText,
                    category: s.chapter,
                  }))}
                  notes={visibleLessons}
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
                      <h3 className="text-2xl font-bold text-white font-display">Bible Lesson Quiz Complete</h3>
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

          {/* Tab 4: Bible Classroom Assignments & PDFs */}
          {subTab === 'classroom' && (
            <ClassroomFeedView
              bundle={syncedBundle}
              subjectName="Bible"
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

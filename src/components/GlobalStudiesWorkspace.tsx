import React, { useState, useEffect, useMemo } from 'react';
import {
  Globe,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Volume2,
  Zap,
  FileText,
  RefreshCw,
} from 'lucide-react';
import {
  MapQuizData,
  PRESET_MAP_QUIZZES,
  PracticeQuestion,
  StudyNoteSection,
  SyncedSubjectBundle,
  UserLearnerProfile,
  buildSlideNotesFromBundle,
  getCanonicalTopicsForBundle,
  getTopicContextText,
  isSlideOrPdfAttachment,
  mergeStudyNotesWithSlides,
  normalizeStudyGuideToTopics,
  resolveTopicToCanonical,
} from '../data/scaHubData';
import InteractiveMapQuiz from './InteractiveMapQuiz';
import { ClassroomFeedView } from './MathWorkspace';
import {
  ChapterQuizEmptyCard,
  ClassroomChapterBar,
  ClassroomNotSyncedCard,
} from './ClassroomChapterBar';
import KahootBlitzGame from './KahootBlitzGame';

interface GlobalStudiesWorkspaceProps {
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  onOpenSync: () => void;
}

type GlobalSubTab = 'notes' | 'maps' | 'practice' | 'classroom';

export default function GlobalStudiesWorkspace({
  syncedBundle,
  learnerProfile,
  onOpenSync,
}: GlobalStudiesWorkspaceProps) {
  const [subTab, setSubTab] = useState<GlobalSubTab>('notes');
  const [practiceMode, setPracticeMode] = useState<'kahoot' | 'quiz'>('kahoot');
  const [selectedChapter, setSelectedChapter] = useState<string>('All');
  const [kahootTarget, setKahootTarget] = useState<{ label?: string; trigger: number }>({ trigger: 0 });

  // Slide refresh state
  const [refreshedSlideNotes, setRefreshedSlideNotes] = useState<StudyNoteSection[] | null>(null);
  const [refreshingSlides, setRefreshingSlides] = useState<boolean>(false);
  const [slideMsg, setSlideMsg] = useState<string | null>(null);

  const [customMaps, setCustomMaps] = useState<MapQuizData[]>([]);
  const [selectedMapId, setSelectedMapId] = useState<string>('europe');
  const [generatingMap, setGeneratingMap] = useState<boolean>(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Practice Quiz state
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

  const classroomMapQuiz: MapQuizData | null =
    syncedBundle?.studyGuide?.mapQuiz?.detected &&
    syncedBundle.studyGuide.mapQuiz.targets?.length > 0
      ? {
          ...syncedBundle.studyGuide.mapQuiz,
          id: 'classroom-detected-map',
          sourceLabel: `From ${syncedBundle.courseName}`,
        }
      : null;

  const allMapQuizzes: MapQuizData[] = [
    ...(classroomMapQuiz ? [classroomMapQuiz] : []),
    ...customMaps,
    ...PRESET_MAP_QUIZZES,
  ];

  useEffect(() => {
    if (classroomMapQuiz) {
      setSelectedMapId('classroom-detected-map');
    }
  }, [syncedBundle?.courseId, syncedBundle?.syncedAt]);

  useEffect(() => {
    setQuizIdx(0);
    setAnswers({});
    setQuizDone(false);
    setSelectedChapter('All');
    setRefreshedSlideNotes(null);
    setSlideMsg(null);
    setBuiltQuestionsByTopic({});
    setBuildError(null);
  }, [syncedBundle?.courseId, syncedBundle?.syncedAt]);

  const activeMapQuiz =
    allMapQuizzes.find((m) => m.id === selectedMapId) || allMapQuizzes[0];

  const notes = useMemo(() => {
    if (refreshedSlideNotes && refreshedSlideNotes.length > 0) {
      return refreshedSlideNotes.map((n) => ({
        ...n,
        topic: resolveTopicToCanonical(n.topic, canonicalTopics, n.title),
        sourceKind: 'slide' as const,
      }));
    }
    return mergeStudyNotesWithSlides(syncedBundle);
  }, [refreshedSlideNotes, syncedBundle, canonicalTopics]);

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

  const slideAttachments = useMemo(
    () => (syncedBundle?.attachmentsMeta || []).filter((a) => isSlideOrPdfAttachment(a)),
    [syncedBundle]
  );

  const handleRefreshSlideNotes = async () => {
    if (!syncedBundle) {
      onOpenSync();
      return;
    }
    setRefreshingSlides(true);
    setSlideMsg(null);
    const directSlideNotes = buildSlideNotesFromBundle(syncedBundle);
    const combinedSlidesText = [
      ...(syncedBundle.attachmentsMeta || []).map(
        (a) => `[PDF SLIDE: ${a.title} | Exact Classroom Topic: ${a.topic || 'Class Materials'}]\n${a.textPreview || ''}`
      ),
      ...(syncedBundle.items || []).map(
        (it) => `[POST: ${it.title} | Exact Classroom Topic: ${it.topic || 'Class Materials'}]\n${it.description || ''}`
      ),
    ].join('\n\n---\n\n');

    try {
      if (combinedSlidesText.trim().length > 40) {
        const res = await fetch('/api/study/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseName: syncedBundle.courseName,
            subject: 'global',
            classroomTopics: canonicalTopics,
            rawResourcesText: combinedSlidesText,
            learnerStyle: learnerProfile?.learnerStyle,
            includeOptionalFlashcards: false,
          }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.notes) && data.notes.length > 0) {
          const normalized = normalizeStudyGuideToTopics(data, canonicalTopics);
          setRefreshedSlideNotes(normalized?.notes || data.notes);
          setSlideMsg(`Extracted ${data.notes.length} chapter outlines directly from your PDF slides.`);
          setRefreshingSlides(false);
          return;
        }
      }
      if (directSlideNotes.length > 0) {
        setRefreshedSlideNotes(directSlideNotes);
        setSlideMsg(`Extracted ${directSlideNotes.length} chapter slide outlines directly from your synced PDFs.`);
      } else {
        setSlideMsg('No readable slide text found yet. Click Sync on Overview to refresh your Google Classroom PDFs.');
      }
    } catch {
      if (directSlideNotes.length > 0) {
        setRefreshedSlideNotes(directSlideNotes);
        setSlideMsg(`Extracted ${directSlideNotes.length} chapter slide outlines directly from your synced PDFs.`);
      }
    } finally {
      setRefreshingSlides(false);
    }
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
      setBuildError('No readable slide notes or PDFs found in Classroom for this chapter.');
      return;
    }

    setBuildingQuiz(true);
    setBuildError(null);
    try {
      const res = await fetch('/api/study/generate-quiz-from-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'Global Studies',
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
      setBuildError(err.message || 'Failed to build Global Studies chapter quiz.');
    } finally {
      setBuildingQuiz(false);
    }
  };

  const handleGenerateCustomMap = async (regionPrompt: string) => {
    setGeneratingMap(true);
    setMapError(null);
    try {
      const contextNotes = notes
        .map((n) => `${n.title}: ${n.bullets.join('; ')}`)
        .join('\n');
      const res = await fetch('/api/study/generate-map-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regionPrompt, contextNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate custom map quiz.');
      }
      if (data.quiz?.targets?.length) {
        const newId = `custom-${Date.now()}`;
        const built: MapQuizData = {
          ...data.quiz,
          id: newId,
          sourceLabel: 'Custom Region Quiz',
        };
        setCustomMaps((prev) => [built, ...prev]);
        setSelectedMapId(newId);
      } else {
        throw new Error('No map countries were returned for that region. Try a name like "Balkans", "Southeast Asia", or "Central America".');
      }
    } catch (err: any) {
      setMapError(err.message || 'Could not build map quiz for that region.');
    } finally {
      setGeneratingMap(false);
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
            Spartanburg Christian Academy · {syncedBundle ? syncedBundle.courseName : 'Global Studies Hub'}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white font-display">
            Global Studies · Slides &amp; Map Quizzes
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Chapter notes pulled directly from your PDF slides, interactive map quizzes, and chapter quizzes with zero extra fluff.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start lg:self-auto overflow-x-auto max-w-full">
          {(
            [
              { id: 'notes', label: `Slide & PDF Notes (${notes.length})` },
              { id: 'maps', label: `Map Quizzes (${allMapQuizzes.length})` },
              { id: 'practice', label: `Quiz & Kahoot (${chapterQuestions.length})` },
              { id: 'classroom', label: `PDF Slides & Work (${slideAttachments.length})` },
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

      {subTab === 'maps' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {allMapQuizzes.map((mq) => (
              <button
                key={mq.id}
                type="button"
                onClick={() => setSelectedMapId(mq.id || '')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 whitespace-nowrap ${
                  selectedMapId === mq.id
                    ? 'bg-amber-600 border-amber-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                {mq.title}
              </button>
            ))}
          </div>

          {mapError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
              {mapError}
            </div>
          )}

          {activeMapQuiz && (
            <InteractiveMapQuiz
              quiz={activeMapQuiz}
              onGenerateCustomMap={handleGenerateCustomMap}
              isGeneratingMap={generatingMap}
            />
          )}
        </div>
      ) : !syncedBundle ? (
        <ClassroomNotSyncedCard
          subjectTitle="Global Studies"
          description="Sync your Global Studies Google Classroom to pull notes straight from your teacher's PDF slides & Classroom chapters, or click the Map Quizzes tab above to practice maps."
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
              <div className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    Showing notes extracted directly from {slideAttachments.length} PDF slide decks &amp; Classroom posts.
                  </span>
                </div>

                <button
                  type="button"
                  disabled={refreshingSlides}
                  onClick={handleRefreshSlideNotes}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-semibold text-white transition inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingSlides ? 'animate-spin' : ''}`} />
                  {refreshingSlides ? 'Extracting Slides...' : 'Pull Fresh Notes from PDF Slides'}
                </button>
              </div>

              {slideMsg && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
                  {slideMsg}
                </div>
              )}

              {visibleNotes.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  No slide notes extracted under &ldquo;{selectedChapter}&rdquo; yet. Try clicking &ldquo;Pull Fresh Notes from PDF Slides&rdquo; or open &ldquo;PDF Slides &amp; Work&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {visibleNotes.map((sec, idx) => (
                    <div key={idx} className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-amber-400 font-semibold">{sec.topic}</span>
                          {sec.sourceKind === 'slide' && (
                            <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-[10px] font-semibold text-rose-300">
                              From PDF Slides
                            </span>
                          )}
                        </div>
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
                  subjectKey="global"
                  subjectTitle="Global Studies"
                  questions={chapterQuestions}
                  flashcards={[]}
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
                      <h3 className="text-2xl font-bold text-white font-display">Global Studies Quiz Complete</h3>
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
              subjectName="Global Studies"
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

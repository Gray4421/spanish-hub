import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Zap,
  Trophy,
  Flame,
  Timer,
  Sparkles,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  XCircle,
  FileText,
  Play,
} from 'lucide-react';
import {
  PracticeQuestion,
  StudyFlashcard,
  StudyNoteSection,
  SubjectKey,
  SyncedSubjectBundle,
  UserLearnerProfile,
  flashcardsToQuestions,
  getCanonicalTopicsForBundle,
  getTopicContextText,
  resolveTopicToCanonical,
} from '../data/scaHubData';

export interface KahootBlitzGameProps {
  subjectKey: SubjectKey;
  subjectTitle: string;
  questions: PracticeQuestion[];
  flashcards?: StudyFlashcard[];
  notes?: StudyNoteSection[];
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  focusedTopic?: string;
  focusedPdfTitle?: string;
  autoBuildTrigger?: number;
}

const TILE_STYLES = [
  {
    symbol: '▲',
    base: 'bg-rose-600/90 hover:bg-rose-500 border-rose-400/50 text-white',
    badge: 'bg-rose-900/80 text-rose-100',
  },
  {
    symbol: '◆',
    base: 'bg-sky-600/90 hover:bg-sky-500 border-sky-400/50 text-white',
    badge: 'bg-sky-900/80 text-sky-100',
  },
  {
    symbol: '●',
    base: 'bg-amber-600/90 hover:bg-amber-500 border-amber-400/50 text-white',
    badge: 'bg-amber-900/80 text-amber-100',
  },
  {
    symbol: '■',
    base: 'bg-emerald-600/90 hover:bg-emerald-500 border-emerald-400/50 text-white',
    badge: 'bg-emerald-900/80 text-emerald-100',
  },
];

export default function KahootBlitzGame({
  subjectKey: _subjectKey,
  subjectTitle,
  questions,
  flashcards = [],
  notes = [],
  syncedBundle,
  learnerProfile,
  focusedTopic,
  focusedPdfTitle,
  autoBuildTrigger,
}: KahootBlitzGameProps) {
  const canonicalTopics = useMemo(
    () => getCanonicalTopicsForBundle(syncedBundle),
    [syncedBundle]
  );

  // Build clean list of selectable exact Classroom topics & synced PDFs
  const topicOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ label: string; kind: 'all' | 'pdf' | 'topic'; sourceText: string }> = [
      { label: 'All Class Material', kind: 'all', sourceText: '' },
    ];

    for (const ch of canonicalTopics) {
      if (!seen.has(ch)) {
        seen.add(ch);
        list.push({
          label: ch,
          kind: 'topic',
          sourceText: getTopicContextText(syncedBundle, ch),
        });
      }
    }

    for (const att of syncedBundle?.attachmentsMeta || []) {
      if ((att.isPdf || att.mimeType === 'application/pdf' || att.textPreview) && !seen.has(att.title)) {
        seen.add(att.title);
        list.push({
          label: att.title,
          kind: 'pdf',
          sourceText: att.textPreview || `Synced Classroom resource: ${att.title}`,
        });
      }
    }

    for (const note of notes) {
      const key = note.topic || note.title;
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push({
          label: key,
          kind: 'topic',
          sourceText: `${note.title}\n${note.bullets.join('\n')}`,
        });
      }
    }

    return list;
  }, [canonicalTopics, syncedBundle, notes]);

  const [selectedSource, setSelectedSource] = useState<string>('All Class Material');
  const [timerSetting, setTimerSetting] = useState<number>(20);
  const [customGeneratedQuestions, setCustomGeneratedQuestions] = useState<Record<string, PracticeQuestion[]>>({});
  const [buildingQuiz, setBuildingQuiz] = useState<boolean>(false);
  const [buildError, setBuildError] = useState<string | null>(null);

  // Active game state
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'podium'>('lobby');
  const [activeDeck, setActiveDeck] = useState<PracticeQuestion[]>([]);
  const [idx, setIdx] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState<boolean>(false);
  const [points, setPoints] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [missedQuestions, setMissedQuestions] = useState<PracticeQuestion[]>([]);

  const lastTriggerRef = useRef<number>(0);

  // Sync external topic/PDF selection
  useEffect(() => {
    const incoming = focusedPdfTitle || focusedTopic;
    if (incoming && incoming !== 'All') {
      setSelectedSource(incoming);
    } else {
      setSelectedSource('All Class Material');
    }
  }, [focusedPdfTitle, focusedTopic]);

  // Strictly compute deck matching current topic/PDF — never inject other chapters!
  const filteredPool = useMemo(() => {
    if (selectedSource !== 'All Class Material' && customGeneratedQuestions[selectedSource]?.length) {
      return customGeneratedQuestions[selectedSource];
    }
    if (selectedSource === 'All Class Material') {
      const base = [...questions];
      if (base.length < 4 && flashcards.length >= 4) {
        return [...base, ...flashcardsToQuestions(flashcards)].slice(0, 14);
      }
      return base;
    }

    const lower = selectedSource.toLowerCase();
    const matchingQuestions = questions.filter((q) => {
      if (!q.topic) return false;
      const resolved = canonicalTopics.length
        ? resolveTopicToCanonical(q.topic, canonicalTopics, q.question)
        : q.topic;
      return (
        resolved.toLowerCase() === lower ||
        q.topic.toLowerCase() === lower ||
        q.topic.toLowerCase().includes(lower)
      );
    });
    if (matchingQuestions.length > 0) return matchingQuestions;

    const matchingCards = flashcards.filter(
      (c) =>
        c.category.toLowerCase() === lower ||
        c.category.toLowerCase().includes(lower)
    );
    if (matchingCards.length >= 2) {
      return flashcardsToQuestions(matchingCards);
    }

    return [];
  }, [selectedSource, customGeneratedQuestions, questions, flashcards, canonicalTopics]);

  const buildQuestionsFromSource = async (targetLabel: string, autoStart = false) => {
    const lowerTarget = targetLabel.toLowerCase();
    const entry = topicOptions.find((t) => t.label.toLowerCase() === lowerTarget);
    const noteContext = notes
      .filter(
        (n) =>
          targetLabel === 'All Class Material' ||
          n.topic.toLowerCase() === lowerTarget ||
          n.topic.toLowerCase().includes(lowerTarget) ||
          n.title.toLowerCase().includes(lowerTarget)
      )
      .map((n) => `${n.title}: ${n.bullets.join('; ')}`)
      .join('\n');
    const attContext = (syncedBundle?.attachmentsMeta || [])
      .filter((a) => {
        if (targetLabel === 'All Class Material') return true;
        const resolvedAtt = a.topic && canonicalTopics.length
          ? resolveTopicToCanonical(a.topic, canonicalTopics, a.title)
          : a.topic || '';
        return (
          a.title.toLowerCase() === lowerTarget ||
          a.title.toLowerCase().includes(lowerTarget) ||
          resolvedAtt.toLowerCase() === lowerTarget
        );
      })
      .map((a) => `${a.title}:\n${a.textPreview || ''}`)
      .join('\n\n');
    const topicText = targetLabel !== 'All Class Material' ? getTopicContextText(syncedBundle, targetLabel) : '';
    const sourceText = [entry?.sourceText, topicText, attContext, noteContext].filter(Boolean).join('\n\n');

    if (!sourceText.trim()) {
      setBuildError('No readable notes or PDF text found for this Classroom chapter yet. Re-sync or pick another chapter.');
      return;
    }

    setBuildingQuiz(true);
    setBuildError(null);
    try {
      const res = await fetch('/api/study/generate-quiz-from-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subjectTitle,
          topicTitle: targetLabel,
          sourceText,
          learnerStyle: learnerProfile?.learnerStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not build Kahoot questions for this PDF.');
      }
      const built: PracticeQuestion[] = data.questions || [];
      if (built.length > 0) {
        setCustomGeneratedQuestions((prev) => ({ ...prev, [targetLabel]: built }));
        if (autoStart) {
          startGame(built);
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to generate Kahoot round.';
      if (autoStart && filteredPool.length > 0) {
        setBuildError(`${msg} Loaded instant Kahoot round from your saved class notes & flashcards instead.`);
        startGame(filteredPool);
      } else {
        setBuildError(msg);
      }
    } finally {
      setBuildingQuiz(false);
    }
  };

  // Auto-generate & launch when user clicks "Play Kahoot on This PDF" from elsewhere
  useEffect(() => {
    if (autoBuildTrigger && autoBuildTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = autoBuildTrigger;
      const target = focusedPdfTitle || focusedTopic || selectedSource;
      if (target && target !== 'All Class Material') {
        setSelectedSource(target);
        if (customGeneratedQuestions[target]?.length) {
          startGame(customGeneratedQuestions[target]);
        } else {
          buildQuestionsFromSource(target, true);
        }
      }
    }
  }, [autoBuildTrigger]);

  const startGame = (deckOverride?: PracticeQuestion[]) => {
    const deck = [...(deckOverride || filteredPool)].sort(() => Math.random() - 0.5);
    if (deck.length === 0) return;
    setActiveDeck(deck);
    setIdx(0);
    setTimeLeft(timerSetting);
    setSelectedOption(null);
    setTimedOut(false);
    setPoints(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setMissedQuestions([]);
    setPhase('playing');
  };

  const currentQ = activeDeck[idx];
  const answered = selectedOption !== null || timedOut;

  // Live countdown timer
  useEffect(() => {
    if (phase !== 'playing' || answered || timerSetting === 0) return;
    if (timeLeft <= 0) {
      setTimedOut(true);
      setStreak(0);
      if (currentQ) setMissedQuestions((m) => [...m, currentQ]);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, answered, timeLeft, timerSetting, currentQ]);

  const handleSelectTile = (optIdx: number) => {
    if (phase !== 'playing' || answered || !currentQ) return;
    setSelectedOption(optIdx);
    const isRight = optIdx === currentQ.correctIndex;
    if (isRight) {
      const nextStreak = streak + 1;
      const speedBonus = timerSetting > 0 ? Math.round((timeLeft / timerSetting) * 500) : 250;
      const streakBonus = Math.min(nextStreak - 1, 4) * 150;
      setPoints((p) => p + 1000 + speedBonus + streakBonus);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrectCount((c) => c + 1);
    } else {
      setStreak(0);
      setMissedQuestions((m) => [...m, currentQ]);
    }
  };

  // Keyboard shortcuts 1-4 during gameplay
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (answered) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextQuestion();
        }
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 4 && currentQ && num - 1 < currentQ.options.length) {
        e.preventDefault();
        handleSelectTile(num - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, answered, idx, activeDeck.length, currentQ]);

  const handleNextQuestion = () => {
    if (idx + 1 >= activeDeck.length) {
      setPhase('podium');
      return;
    }
    setIdx((i) => i + 1);
    setSelectedOption(null);
    setTimedOut(false);
    setTimeLeft(timerSetting);
  };

  if (phase === 'podium') {
    const accuracy = Math.round((correctCount / Math.max(1, activeDeck.length)) * 100);
    return (
      <div className="max-w-3xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mx-auto">
          <Trophy className="w-7 h-7 text-amber-400" />
        </div>
        <div className="space-y-1">
          <div className="text-xs text-amber-400 font-semibold">{subjectTitle} · Kahoot Speed Blitz Complete</div>
          <h3 className="text-3xl font-bold text-white font-display tabular-nums">{points.toLocaleString()} pts</h3>
          <p className="text-xs text-slate-400">
            Focus: {selectedSource}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Accuracy</div>
            <div className="text-lg font-bold text-emerald-400 tabular-nums mt-0.5">{accuracy}%</div>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Correct</div>
            <div className="text-lg font-bold text-white tabular-nums mt-0.5">
              {correctCount}/{activeDeck.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Best Streak</div>
            <div className="text-lg font-bold text-amber-400 tabular-nums mt-0.5">{bestStreak}x</div>
          </div>
        </div>

        {missedQuestions.length > 0 && (
          <div className="text-left space-y-2 max-h-60 overflow-y-auto pt-2">
            <div className="text-xs font-semibold text-rose-300">
              Review Missed Questions ({missedQuestions.length})
            </div>
            {missedQuestions.map((mq, mi) => (
              <div key={mi} className="rounded-xl bg-slate-950 border border-rose-500/30 p-3 text-xs space-y-1">
                <div className="font-semibold text-white">{mq.question}</div>
                <div className="text-emerald-400">Answer: {mq.options[mq.correctIndex]}</div>
                <div className="text-slate-400">{mq.explanation}</div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {missedQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => startGame(missedQuestions)}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" /> Drill Missed ({missedQuestions.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => startGame()}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Play Again
          </button>
          <button
            type="button"
            onClick={() => setPhase('lobby')}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            Change Unit / PDF
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'playing' && currentQ) {
    const isCorrect = selectedOption === currentQ.correctIndex;
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Live Scoreboard */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-300 tabular-nums">
            <span className="font-bold text-white">
              Question {idx + 1} / {activeDeck.length}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-amber-300 truncate max-w-[200px]">{selectedSource}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400 tabular-nums">
              <Flame className="w-4 h-4" /> {streak}x Streak
            </div>
            <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-bold text-amber-400 tabular-nums">
              {points.toLocaleString()} pts
            </div>
            {timerSetting > 0 && (
              <div
                className={`px-3 py-1 rounded-lg border text-xs font-bold tabular-nums flex items-center gap-1.5 ${
                  timeLeft <= 5 && !answered
                    ? 'bg-rose-950/60 border-rose-500 text-rose-300 animate-pulse'
                    : 'bg-slate-950 border-slate-800 text-white'
                }`}
              >
                <Timer className="w-3.5 h-3.5 text-amber-400" />
                {timeLeft}s
              </div>
            )}
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Exit
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 md:p-8 space-y-6">
          <h3 className="text-xl md:text-2xl font-bold text-white font-display text-center leading-relaxed">
            {currentQ.question}
          </h3>

          {/* 4 Kahoot Colored Answer Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options.slice(0, 4).map((opt, optIdx) => {
              const style = TILE_STYLES[optIdx % TILE_STYLES.length];
              const isSelected = selectedOption === optIdx;
              const isRight = optIdx === currentQ.correctIndex;

              let tileClass = style.base;
              if (answered) {
                if (isRight) {
                  tileClass = 'bg-emerald-600 border-emerald-300 text-white ring-2 ring-emerald-300/70';
                } else if (isSelected) {
                  tileClass = 'bg-rose-800/80 border-rose-400 text-white opacity-90';
                } else {
                  tileClass = 'bg-slate-950 border-slate-800 text-slate-500 opacity-50';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectTile(optIdx)}
                  className={`min-h-[84px] p-4 rounded-2xl border-2 text-left transition flex items-center gap-3.5 shadow-sm ${tileClass}`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-base font-bold shrink-0 ${
                      answered ? 'bg-black/25 text-white' : style.badge
                    }`}
                  >
                    {style.symbol}
                  </span>
                  <span className="text-sm md:text-base font-bold leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div
                  className={`text-sm font-bold flex items-center gap-2 ${
                    isCorrect ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Correct! Streak {streak}x
                    </>
                  ) : timedOut ? (
                    <>
                      <XCircle className="w-4 h-4" /> Time’s up! Answer: {currentQ.options[currentQ.correctIndex]}
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" /> Answer: {currentQ.options[currentQ.correctIndex]}
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{currentQ.explanation}</p>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition shrink-0"
              >
                {idx + 1 >= activeDeck.length ? 'View Podium' : 'Next Question'}
              </button>
            </div>
          )}

          <div className="text-center text-[11px] text-slate-500">
            Keyboard shortcuts: press keys 1–4 to answer, Enter for next question.
          </div>
        </div>
      </div>
    );
  }

  // Lobby View
  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 md:p-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" /> Kahoot-Style Speed Blitz · {subjectTitle}
          </div>
          <h3 className="text-xl font-bold text-white font-display">
            Pick a Unit or PDF to Drill — No Random Unrelated Quizzes
          </h3>
          <p className="text-xs text-slate-400">
            Choose exactly which class PDF or chapter topic you want to play, or generate 8 focused Kahoot questions straight from that PDF.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start">
          {[
            { sec: 15, label: '15s Blitz' },
            { sec: 20, label: '20s Classic' },
            { sec: 0, label: 'Relaxed' },
          ].map((opt) => (
            <button
              key={opt.sec}
              type="button"
              onClick={() => setTimerSetting(opt.sec)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                timerSetting === opt.sec ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Topic / PDF Filter Buttons */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-300">Study Focus (Synced PDFs &amp; Class Units):</div>
        <div className="flex flex-wrap gap-2">
          {topicOptions.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setSelectedSource(opt.label);
                setBuildError(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                selectedSource === opt.label
                  ? 'bg-amber-600 border-amber-500 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {opt.kind === 'pdf' && <FileText className="w-3.5 h-3.5 text-rose-300" />}
              {opt.label}
              {customGeneratedQuestions[opt.label]?.length ? (
                <span className="text-[10px] opacity-80">({customGeneratedQuestions[opt.label].length})</span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {buildError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
          {buildError}
        </div>
      )}

      <div className="rounded-xl bg-slate-950 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-white">
            Ready: {selectedSource} ({filteredPool.length} questions)
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Fast answers build your streak multiplier up to +600 bonus pts per question.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedSource !== 'All Class Material' && (
            <button
              type="button"
              disabled={buildingQuiz}
              onClick={() => buildQuestionsFromSource(selectedSource, true)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-amber-300 transition inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {buildingQuiz ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Building from PDF...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Build Fresh Kahoot from This PDF/Unit
                </>
              )}
            </button>
          )}
          <button
            type="button"
            disabled={filteredPool.length === 0 || buildingQuiz}
            onClick={() => startGame()}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-semibold text-white transition inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" /> Start Kahoot Blitz ({filteredPool.length})
          </button>
        </div>
      </div>
    </div>
  );
}

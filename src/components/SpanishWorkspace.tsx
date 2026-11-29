import React, { useState, useEffect, useMemo } from 'react';
import {
  Volume2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Check,
  Shuffle,
  Zap,
} from 'lucide-react';
import {
  VocabItem,
  VerbConjugation,
  Question,
  RandomWordItem,
  DayMonthItem,
  CHAPTER_4_VOCAB,
  CHAPTER_4_VERBS,
  CHAPTER_4_QUIZ,
  CHAPTER_5_VOCAB,
  CHAPTER_5_VERBS,
  CHAPTER_5_QUIZ,
  NOTEBOOK_RANDOM_WORDS,
  DAYS_OF_WEEK,
  MONTHS_OF_YEAR,
} from '../data/chapters';
import {
  PracticeQuestion,
  StudyFlashcard,
  StudyNoteSection,
  SyncedSubjectBundle,
  UserLearnerProfile,
} from '../data/scaHubData';
import { ClassroomFeedView } from './MathWorkspace';
import ClassStudyPlanView from './ClassStudyPlanView';
import KahootBlitzGame from './KahootBlitzGame';

function numberToSpanish(n: number): string {
  if (n === 0) return 'cero';
  if (n === 100) return 'cien';
  if (n <= 15) {
    return ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince'][n - 1];
  }
  if (n < 20) {
    return 'dieci' + numberToSpanish(n - 10);
  }
  if (n === 20) return 'veinte';
  if (n < 30) {
    return n === 21 ? 'veintiún' : 'veinti' + numberToSpanish(n - 20);
  }
  const tensMap: Record<number, string> = {
    30: 'treinta', 40: 'cuarenta', 50: 'cincuenta',
    60: 'sesenta', 70: 'setenta', 80: 'ochenta', 90: 'noventa',
  };
  const ten = Math.floor(n / 10) * 10;
  const rem = n % 10;
  if (rem === 0) return tensMap[ten];
  return `${tensMap[ten]} y ${numberToSpanish(rem)}`;
}

function speakSpanish(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
}

type SpanishMainTab = 'plan' | 'words' | 'verbsTime' | 'practice' | 'classroom';
type WordsSubMode = 'vocab' | 'notebookVerbs' | 'daysMonths' | 'numbers';
type VerbsTimeSubMode = 'verbs' | 'grammar' | 'clocks';
type PracticeSubMode = 'kahoot' | 'quizzes';

export default function SpanishWorkspace({
  syncedBundle,
  learnerProfile,
  onOpenSync,
}: {
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  onOpenSync: () => void;
}) {
  const [currentChapter, setCurrentChapter] = useState<'chapter4' | 'chapter5'>('chapter5');
  const [activeTab, setActiveTab] = useState<SpanishMainTab>('plan');
  const [wordsMode, setWordsMode] = useState<WordsSubMode>('vocab');
  const [verbsTimeMode, setVerbsTimeMode] = useState<VerbsTimeSubMode>('verbs');
  const [practiceMode, setPracticeMode] = useState<PracticeSubMode>('kahoot');
  const [kahootTarget, setKahootTarget] = useState<{ label?: string; trigger: number }>({ trigger: 0 });

  const vocabData = currentChapter === 'chapter4' ? CHAPTER_4_VOCAB : CHAPTER_5_VOCAB;
  const verbData = currentChapter === 'chapter4' ? CHAPTER_4_VERBS : CHAPTER_5_VERBS;
  const quizData = currentChapter === 'chapter4' ? CHAPTER_4_QUIZ : CHAPTER_5_QUIZ;

  // Convert active Spanish questions & synced guide into KahootBlitzGame props
  const kahootQuestions: PracticeQuestion[] = useMemo(() => {
    const syncedQs = syncedBundle?.studyGuide?.practiceQuestions || [];
    const chQs: PracticeQuestion[] = quizData.slice(0, 20).map((q) => ({
      question: q.question,
      options: q.options,
      correctIndex: q.correctAnswer,
      explanation: q.explanation,
      topic: currentChapter === 'chapter4' ? 'Chapter 4 Vocab' : 'Chapter 5 Vocab',
    }));
    return [...syncedQs, ...chQs];
  }, [syncedBundle, quizData, currentChapter]);

  const kahootFlashcards: StudyFlashcard[] = useMemo(() => {
    const syncedCards = syncedBundle?.studyGuide?.flashcards || [];
    const chCards: StudyFlashcard[] = vocabData.map((v) => ({
      front: v.spanish,
      back: v.english,
      category: v.category,
    }));
    const notebookCards: StudyFlashcard[] = NOTEBOOK_RANDOM_WORDS.map((rw) => ({
      front: rw.spanish,
      back: rw.english,
      category: 'Notebook Verbs (Regular & Ir)',
    }));
    return [...syncedCards, ...chCards, ...notebookCards];
  }, [syncedBundle, vocabData]);

  const spanishNotes: StudyNoteSection[] = useMemo(() => {
    if (syncedBundle?.studyGuide?.notes?.length) {
      return syncedBundle.studyGuide.notes;
    }
    return [
      {
        title: currentChapter === 'chapter4' ? 'Chapter 4 Core Study Points' : 'Chapter 5 Core Study Points',
        topic: currentChapter === 'chapter4' ? 'Capítulo 4 (Page 105)' : 'Capítulo 5 (Page 129)',
        bullets:
          currentChapter === 'chapter4'
            ? [
                'Vocab page 105: time, school subjects, frequency, and classroom activities.',
                'Verb Crosses: Ser, Estar, Tener, Comer, and Escribir.',
                'Grammar: Tener que + infinitive vs. Hay que + infinitive.',
              ]
            : [
                'Vocab page 129: classroom objects, locations, feelings, and places.',
                'Interrogatives: ¿Qué?, ¿Cuándo?, ¿(A)dónde?, ¿Quién?, ¿Cómo?, ¿Por qué?, ¿Cuál?, ¿Cuántos?',
                'Contractions: al (a + el) and del (de + el) · Notebook Regular Verbs & Ir.',
              ],
      },
    ];
  }, [syncedBundle, currentChapter]);

  const pdfCount = (syncedBundle?.attachmentsMeta || []).filter(
    (a) => a.isPdf || a.mimeType === 'application/pdf' || a.title.toLowerCase().endsWith('.pdf')
  ).length;

  const launchKahoot = (topicOrPdf?: string, isPdf?: boolean) => {
    setActiveTab('practice');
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
      {/* Header & Chapter Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="text-xs text-amber-400 font-medium mb-1">
            Spartanburg Christian Academy · {currentChapter === 'chapter4' ? 'Capítulo 4' : 'Capítulo 5'}
            {syncedBundle ? ` · ${syncedBundle.courseName}` : ''}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white font-display">
            Español Study Studio
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Organized into 5 clean tabs: Study Plan checklist, Vocab &amp; Words, Verbs &amp; Clocks, Kahoot &amp; Chapter Quizzes, and PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setCurrentChapter('chapter4')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                currentChapter === 'chapter4' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Chapter 4
            </button>
            <button
              type="button"
              onClick={() => setCurrentChapter('chapter5')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                currentChapter === 'chapter5' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Chapter 5
            </button>
          </div>
        </div>
      </div>

      {/* Clean 5-Tab Bar */}
      <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 overflow-x-auto max-w-full w-fit">
        {(
          [
            { id: 'plan', label: 'Study Plan' },
            { id: 'words', label: 'Vocab & Words' },
            { id: 'verbsTime', label: 'Verbs, Grammar & Clocks' },
            { id: 'practice', label: 'Practice & Kahoot' },
            { id: 'classroom', label: `PDFs & Classroom (${pdfCount})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              activeTab === t.id ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'plan' && (
        <ClassStudyPlanView
          subjectTitle={currentChapter === 'chapter4' ? 'Spanish · Chapter 4' : 'Spanish · Chapter 5'}
          unitLabel={currentChapter === 'chapter4' ? 'CHAPTER 4 STUDY PLAN' : 'CHAPTER 5 STUDY PLAN'}
          summaryText={
            currentChapter === 'chapter4'
              ? 'Page 105 vocabulary, numbers 0–100, clock times, Ser/Estar/Tener/Comer/Escribir verb crosses, Tener que vs. Hay que, and 25 Easy + 25 Hard quizzes.'
              : 'Page 129 vocabulary, Interrogative words, Contractions (al / del), Verb Crosses (Ir, Estar, Contestar, Beber, Vivir), Days & Months, Notebook Verbs, and 25 Easy + 25 Hard quizzes.'
          }
          notes={spanishNotes}
          syncedBundle={syncedBundle}
          learnerProfile={learnerProfile}
          onStartKahoot={launchKahoot}
          onStudyTopicNotes={(ch) => {
            if (ch?.toLowerCase().includes('4')) setCurrentChapter('chapter4');
            if (ch?.toLowerCase().includes('5')) setCurrentChapter('chapter5');
            setActiveTab('words');
            setWordsMode('vocab');
          }}
          onOpenSync={onOpenSync}
          sections={[
            {
              number: 1,
              title: currentChapter === 'chapter4' ? 'Vocabulary (Page 105) + Audio' : 'Vocabulary (Page 129) + Audio',
              desc: 'Flip chapter flashcards with native audio, filter by category, or drill Days, Months & Numbers.',
              meta: `${vocabData.length} vocab · 19 Days/Months · 0–100`,
              onOpen: () => {
                setActiveTab('words');
                setWordsMode('vocab');
              },
            },
            {
              number: 2,
              title: 'Notebook Regular Verbs & Ir',
              desc: 'Targeted drill on the exact Regular Verbs & Ir words from your class notes (Choice or Type mode).',
              meta: `${NOTEBOOK_RANDOM_WORDS.length} notebook words`,
              onOpen: () => {
                setActiveTab('words');
                setWordsMode('notebookVerbs');
              },
            },
            {
              number: 3,
              title: 'Verb Crosses, Grammar & Clocks',
              desc:
                currentChapter === 'chapter4'
                  ? 'Ser, Estar, Tener, Comer, Escribir chart quiz, Tener que vs Hay que, and interactive clocks.'
                  : 'Ir, Estar, Contestar, Beber, Vivir chart quiz, Interrogatives, al/del, and interactive clocks.',
              meta: '5 verb charts + clock trainer',
              onOpen: () => {
                setActiveTab('verbsTime');
                setVerbsTimeMode('verbs');
              },
            },
            {
              number: 4,
              title: 'Kahoot Blitz & 25-Question Chapter Quizzes',
              desc: 'Play Kahoot Speed Blitz on any Spanish topic/PDF or complete Quiz 1 (25 Easy) & Quiz 2 (25 Hard).',
              meta: 'Kahoot + 2×25 quizzes',
              onOpen: () => {
                setActiveTab('practice');
                setPracticeMode('quizzes');
              },
            },
          ]}
        />
      )}

      {activeTab === 'words' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 w-fit">
            {(
              [
                { id: 'vocab', label: `Chapter Vocab (${vocabData.length})` },
                { id: 'notebookVerbs', label: `Notebook Verbs (${NOTEBOOK_RANDOM_WORDS.length})` },
                { id: 'daysMonths', label: 'Days & Months (19)' },
                { id: 'numbers', label: 'Numbers 0–100' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setWordsMode(m.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  wordsMode === m.id ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {wordsMode === 'vocab' && <VocabTab currentChapter={currentChapter} vocabData={vocabData} />}
          {wordsMode === 'notebookVerbs' && <NotebookVerbsTab />}
          {wordsMode === 'daysMonths' && <DaysMonthsTab />}
          {wordsMode === 'numbers' && <NumbersTab />}
        </div>
      )}

      {activeTab === 'verbsTime' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 w-fit">
            {(
              [
                { id: 'verbs', label: 'Verb Crosses & Chart Quiz' },
                { id: 'grammar', label: currentChapter === 'chapter4' ? 'Grammar: Tener que vs Hay que' : 'Interrogatives & al/del' },
                { id: 'clocks', label: 'Interactive Clocks & Time Quiz' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setVerbsTimeMode(m.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  verbsTimeMode === m.id ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {verbsTimeMode === 'verbs' && <VerbsTab verbData={verbData} />}
          {verbsTimeMode === 'grammar' && <GrammarTab currentChapter={currentChapter} />}
          {verbsTimeMode === 'clocks' && <ClocksTab />}
        </div>
      )}

      {activeTab === 'practice' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 w-fit">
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
              onClick={() => setPracticeMode('quizzes')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                practiceMode === 'quizzes' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              25 Easy &amp; 25 Hard Chapter Quizzes
            </button>
          </div>

          {practiceMode === 'kahoot' ? (
            <KahootBlitzGame
              subjectKey="spanish"
              subjectTitle={currentChapter === 'chapter4' ? 'Spanish Ch. 4' : 'Spanish Ch. 5'}
              questions={kahootQuestions}
              flashcards={kahootFlashcards}
              notes={spanishNotes}
              syncedBundle={syncedBundle}
              learnerProfile={learnerProfile}
              focusedTopic={kahootTarget.label}
              autoBuildTrigger={kahootTarget.trigger}
            />
          ) : (
            <QuizTab currentChapter={currentChapter} quizData={quizData} />
          )}
        </div>
      )}

      {activeTab === 'classroom' && (
        <ClassroomFeedView
          bundle={syncedBundle}
          subjectName="Spanish"
          onOpenSync={onOpenSync}
          onPlayPdfKahoot={(title) => launchKahoot(title, true)}
        />
      )}
    </div>
  );
}

function VocabTab({ currentChapter, vocabData }: { currentChapter: 'chapter4' | 'chapter5'; vocabData: VocabItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedCategory('All');
    setSearchTerm('');
    setFlippedCards({});
  }, [currentChapter]);

  const categories = ['All', ...Array.from(new Set(vocabData.map((v) => v.category)))];

  const filteredVocab = vocabData.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.spanish.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.english.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const toggleFlip = (id: string) => {
    setFlippedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">
            {currentChapter === 'chapter4' ? 'Chapter 4 Vocabulary (Page 105)' : 'Chapter 5 Vocabulary (Page 129 & Notes)'}
          </h3>
          <p className="text-xs text-slate-400">Click any card to flip or tap the speaker for Spanish audio.</p>
        </div>
        <input
          type="text"
          placeholder="Search vocab..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500 w-full md:w-64"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              selectedCategory === cat
                ? 'bg-amber-600 text-white'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVocab.map((item) => {
          const isFlipped = flippedCards[item.id] || false;
          return (
            <div
              key={item.id}
              onClick={() => toggleFlip(item.id)}
              className="h-44 rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between cursor-pointer hover:border-amber-500/50 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{item.category}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakSpanish(item.spanish);
                  }}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-amber-600 text-slate-300 hover:text-white transition"
                  title="Listen pronunciation"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <div className="text-center my-auto">
                {!isFlipped ? (
                  <h4 className="text-lg font-bold text-white group-hover:text-amber-300 transition">{item.spanish}</h4>
                ) : (
                  <h4 className="text-lg font-bold text-emerald-400">{item.english}</h4>
                )}
              </div>
              <div className="text-center text-[11px] text-slate-500">Tap card to flip</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NumbersTab() {
  const [testMode, setTestMode] = useState<boolean>(false);
  const [currentNum, setCurrentNum] = useState<number>(Math.floor(Math.random() * 100) + 1);
  const [userGuess, setUserGuess] = useState<string>('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const handleCheckNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const correctWord = numberToSpanish(currentNum).toLowerCase().trim();
    const cleanUser = userGuess.toLowerCase().trim();

    if (cleanUser === correctWord) {
      setFeedback('correct');
      setScore((s) => ({ correct: s.correct + 1, total: s.total + 1 }));
      speakSpanish(numberToSpanish(currentNum));
      setTimeout(() => {
        setFeedback(null);
        setUserGuess('');
        setCurrentNum(Math.floor(Math.random() * 100) + 1);
      }, 1400);
    } else {
      setFeedback('incorrect');
      setScore((s) => ({ ...s, total: s.total + 1 }));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white">Spanish Numbers 0 to 100</h3>
          <p className="text-xs text-slate-400">Master spelling and pronunciation.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTestMode(false)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${!testMode ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Reference Table
          </button>
          <button
            type="button"
            onClick={() => setTestMode(true)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${testMode ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Number Quiz Mode
          </button>
        </div>
      </div>

      {!testMode ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => (
              <div
                key={n}
                onClick={() => speakSpanish(numberToSpanish(n))}
                className="bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl p-3 text-center cursor-pointer transition"
              >
                <div className="text-xl font-bold text-amber-400 tabular-nums">{n}</div>
                <div className="text-xs text-slate-300 capitalize">{numberToSpanish(n)}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 max-w-xl mx-auto text-center">
          <div className="flex justify-between items-center mb-6 text-xs text-slate-400 tabular-nums">
            <span>Score: {score.correct} / {score.total}</span>
            <button
              type="button"
              onClick={() => { setCurrentNum(Math.floor(Math.random() * 100) + 1); setUserGuess(''); setFeedback(null); }}
              className="hover:text-white flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Skip
            </button>
          </div>
          <div className="text-6xl font-black text-amber-400 my-4 tabular-nums">{currentNum}</div>
          <button
            type="button"
            onClick={() => speakSpanish(numberToSpanish(currentNum))}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 mb-6"
          >
            <Volume2 className="w-4 h-4 text-amber-400" /> Listen
          </button>
          <form onSubmit={handleCheckNumber} className="space-y-4">
            <input
              type="text"
              placeholder="e.g. cuarenta y cinco"
              value={userGuess}
              onChange={(e) => setUserGuess(e.target.value)}
              disabled={feedback === 'correct'}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-lg text-white focus:outline-none focus:border-amber-500"
            />
            {feedback === 'correct' && (
              <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5" /> ¡Correcto! ({numberToSpanish(currentNum)})
              </div>
            )}
            {feedback === 'incorrect' && (
              <div className="flex items-center justify-center gap-2 text-rose-400 text-sm font-semibold">
                <XCircle className="w-5 h-5" /> Correct: {numberToSpanish(currentNum)}
              </div>
            )}
            <button type="submit" className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition">
              Check Answer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function ClocksTab() {
  const [hour, setHour] = useState<number>(3);
  const [minute, setMinute] = useState<number>(15);
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [quizMode, setQuizMode] = useState<boolean>(true);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);

  const generateRandomClock = () => {
    const randomH = Math.floor(Math.random() * 12) + 1;
    const mins = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    const randomM = mins[Math.floor(Math.random() * mins.length)];
    setHour(randomH);
    setMinute(randomM);
    setUserAnswer('');
    setFeedback(null);
  };

  useEffect(() => {
    if (quizMode) generateRandomClock();
  }, [quizMode]);

  const getSpanishTimes = (h: number, m: number): string[] => {
    const results: string[] = [];
    if (m === 0) {
      results.push(h === 1 ? 'es la una en punto' : `son las ${numberToSpanish(h)} en punto`);
      results.push(h === 1 ? 'es la una' : `son las ${numberToSpanish(h)}`);
    } else if (m === 15) {
      results.push(h === 1 ? 'es la una y cuarto' : `son las ${numberToSpanish(h)} y cuarto`);
      results.push(h === 1 ? 'es la una y quince' : `son las ${numberToSpanish(h)} y quince`);
    } else if (m === 30) {
      results.push(h === 1 ? 'es la una y media' : `son las ${numberToSpanish(h)} y media`);
      results.push(h === 1 ? 'es la una y treinta' : `son las ${numberToSpanish(h)} y treinta`);
    } else if (m > 30) {
      const nextH = h === 12 ? 1 : h + 1;
      const diff = 60 - m;
      if (diff === 15) {
        results.push(nextH === 1 ? 'es la una menos cuarto' : `son las ${numberToSpanish(nextH)} menos cuarto`);
      } else {
        results.push(nextH === 1 ? `es la una menos ${numberToSpanish(diff)}` : `son las ${numberToSpanish(nextH)} menos ${numberToSpanish(diff)}`);
      }
      results.push(h === 1 ? `es la una y ${numberToSpanish(m)}` : `son las ${numberToSpanish(h)} y ${numberToSpanish(m)}`);
    } else {
      results.push(h === 1 ? `es la una y ${numberToSpanish(m)}` : `son las ${numberToSpanish(h)} y ${numberToSpanish(m)}`);
    }
    return results;
  };

  const handleCheckClock = (e: React.FormEvent) => {
    e.preventDefault();
    const possibleAnswers = getSpanishTimes(hour, minute).map((s) => s.toLowerCase().trim());
    const cleanUser = userAnswer.toLowerCase().trim().replace(/\s+/g, ' ');
    const isMatch = possibleAnswers.some((ans) => cleanUser === ans || cleanUser.includes(ans));

    if (isMatch) {
      setFeedback('correct');
      setScore((s) => ({ correct: s.correct + 1, total: s.total + 1 }));
      speakSpanish(getSpanishTimes(hour, minute)[0]);
      setTimeout(() => generateRandomClock(), 1600);
    } else {
      setFeedback('incorrect');
      setScore((s) => ({ ...s, total: s.total + 1 }));
    }
  };

  const minuteAngle = minute * 6;
  const hourAngle = (hour % 12) * 30 + (minute / 60) * 30;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white">Interactive Clock &amp; Time Quiz</h3>
          <p className="text-xs text-slate-400">Practice telling time in Spanish.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setQuizMode(false)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${!quizMode ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Clock Explorer
          </button>
          <button
            type="button"
            onClick={() => setQuizMode(true)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${quizMode ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Random Clock Quiz
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 flex flex-col items-center justify-center">
          <div className="relative w-64 h-64 rounded-full bg-slate-950 border-4 border-amber-500/40 flex items-center justify-center">
            {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num) => {
              const angle = num * 30 * (Math.PI / 180);
              const r = 90;
              const x = 128 + r * Math.sin(angle) - 12;
              const y = 128 - r * Math.cos(angle) - 12;
              return (
                <div key={num} className="absolute w-6 h-6 flex items-center justify-center text-xs font-bold text-amber-300" style={{ left: `${x}px`, top: `${y}px` }}>
                  {num}
                </div>
              );
            })}
            <div className="absolute w-1.5 h-16 bg-amber-400 rounded-full origin-bottom bottom-1/2 left-[125px] transition-transform duration-500" style={{ transform: `rotate(${hourAngle}deg)` }} />
            <div className="absolute w-1 h-22 bg-rose-400 rounded-full origin-bottom bottom-1/2 left-[127px] transition-transform duration-500" style={{ transform: `rotate(${minuteAngle}deg)` }} />
            <div className="absolute w-4 h-4 rounded-full bg-white border-2 border-slate-900" />
          </div>
          <div className="mt-5 text-sm font-bold text-slate-300 tabular-nums">
            Digital: <span className="text-amber-400">{String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8">
          {quizMode ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs text-slate-400 tabular-nums">
                <span>Score: {score.correct} / {score.total}</span>
                <button type="button" onClick={generateRandomClock} className="hover:text-white flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5" /> New Clock
                </button>
              </div>
              <h4 className="text-base font-bold text-white">What time is shown in Spanish?</h4>
              <form onSubmit={handleCheckClock} className="space-y-3">
                <input
                  type="text"
                  placeholder="e.g. son las tres y cuarto"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  disabled={feedback === 'correct'}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-500"
                />
                {feedback === 'correct' && (
                  <div className="text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> ¡Correcto! ({getSpanishTimes(hour, minute)[0]})
                  </div>
                )}
                {feedback === 'incorrect' && (
                  <div className="text-rose-400 text-xs font-semibold flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" /> Correct: {getSpanishTimes(hour, minute)[0]}
                  </div>
                )}
                <button type="submit" className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition">
                  Check Spanish Time
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              <h4 className="text-base font-bold text-white">Manual Time Explorer</h4>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Hour ({hour})</label>
                <input type="range" min="1" max="12" value={hour} onChange={(e) => setHour(Number(e.target.value))} className="w-full accent-amber-500" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Minute ({minute})</label>
                <input type="range" min="0" max="55" step="5" value={minute} onChange={(e) => setMinute(Number(e.target.value))} className="w-full accent-rose-500" />
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                <div className="text-lg font-bold text-amber-300 capitalize">{getSpanishTimes(hour, minute)[0]}</div>
                <button
                  type="button"
                  onClick={() => speakSpanish(getSpanishTimes(hour, minute)[0])}
                  className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-600 text-xs text-slate-200 transition"
                >
                  <Volume2 className="w-4 h-4" /> Listen
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function VerbsTab({ verbData }: { verbData: VerbConjugation[] }) {
  const [selectedVerb, setSelectedVerb] = useState<string>(verbData[0].verb);
  const [chartQuizMode, setChartQuizMode] = useState<boolean>(false);
  const [userChartInputs, setUserChartInputs] = useState<Record<string, string>>({});
  const [chartChecked, setChartChecked] = useState<boolean>(false);
  const [chartScore, setChartScore] = useState<number>(0);

  useEffect(() => {
    setSelectedVerb(verbData[0].verb);
    resetChartQuiz();
  }, [verbData]);

  const verb = verbData.find((v) => v.verb === selectedVerb) || verbData[0];

  const pronounsList = [
    { key: 'yo', label: 'yo (I)' },
    { key: 'tu', label: 'tú (you informal)' },
    { key: 'el', label: 'él / ella / usted' },
    { key: 'nosotros', label: 'nosotros / nosotras' },
    { key: 'ellos', label: 'ellos / ellas / ustedes' },
  ];

  const handleCheckChart = (e: React.FormEvent) => {
    e.preventDefault();
    let correctCount = 0;
    pronounsList.forEach((p) => {
      const userVal = (userChartInputs[p.key] || '').toLowerCase().trim();
      const expectedVal = (verb.forms as any)[p.key].toLowerCase().trim();
      if (userVal === expectedVal) correctCount++;
    });
    setChartScore(correctCount);
    setChartChecked(true);
  };

  const resetChartQuiz = () => {
    setUserChartInputs({});
    setChartChecked(false);
    setChartScore(0);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Verb Crosses &amp; Chart Quiz</h3>
          <p className="text-xs text-slate-400">Study conjugation charts or fill out the chart for each verb.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setChartQuizMode(false); resetChartQuiz(); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${!chartQuizMode ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Study Chart Table
          </button>
          <button
            type="button"
            onClick={() => { setChartQuizMode(true); resetChartQuiz(); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${chartQuizMode ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Quiz This Chart
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {verbData.map((v) => (
          <button
            key={v.verb}
            type="button"
            onClick={() => { setSelectedVerb(v.verb); resetChartQuiz(); }}
            className={`px-4 py-2 rounded-xl text-sm font-bold capitalize transition ${
              selectedVerb === v.verb ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            {v.verb} <span className="text-xs font-normal opacity-75">({v.type})</span>
          </button>
        ))}
      </div>

      {!chartQuizMode ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h4 className="text-xl font-bold text-white capitalize flex items-center gap-3">
                Verb Chart: {verb.verb}
                <button
                  type="button"
                  onClick={() => speakSpanish(`${verb.verb}, yo ${verb.forms.yo}, tú ${verb.forms.tu}, él ${verb.forms.el}, nosotros ${verb.forms.nosotros}, ellos ${verb.forms.ellos}`)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-amber-600 text-slate-300 hover:text-white transition"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </h4>
              <p className="text-xs text-amber-400 mt-1">{verb.meaning} · {verb.type}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between"><span className="text-xs text-slate-400">yo (I)</span><span className="font-bold text-amber-300">{verb.forms.yo}</span></div>
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between"><span className="text-xs text-slate-400">tú (you informal)</span><span className="font-bold text-amber-300">{verb.forms.tu}</span></div>
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between"><span className="text-xs text-slate-400">él / ella / usted</span><span className="font-bold text-amber-300">{verb.forms.el}</span></div>
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between"><span className="text-xs text-slate-400">nosotros / nosotras</span><span className="font-bold text-amber-300">{verb.forms.nosotros}</span></div>
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between"><span className="text-xs text-slate-400">ellos / ellas / ustedes</span><span className="font-bold text-amber-300">{verb.forms.ellos}</span></div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h4 className="text-lg font-bold text-white capitalize">Quiz Chart: {verb.verb} ({verb.meaning})</h4>
              <p className="text-xs text-slate-400">Capitalization is accepted.</p>
            </div>
            {chartChecked && <span className="text-xs font-bold text-amber-400 tabular-nums">Score: {chartScore} / 5</span>}
          </div>
          <form onSubmit={handleCheckChart} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pronounsList.map((p) => {
                const userVal = userChartInputs[p.key] || '';
                const expectedVal = (verb.forms as any)[p.key];
                const isCorrect = chartChecked && userVal.toLowerCase().trim() === expectedVal.toLowerCase();
                return (
                  <div key={p.key} className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <label className="text-xs text-slate-400 block mb-1.5">{p.label}</label>
                    <input
                      type="text"
                      placeholder="conjugation..."
                      value={userVal}
                      onChange={(e) => setUserChartInputs((prev) => ({ ...prev, [p.key]: e.target.value }))}
                      disabled={chartChecked}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                    {chartChecked && !isCorrect && <span className="text-[11px] text-emerald-400 mt-1 block">Correct: {expectedVal}</span>}
                    {chartChecked && isCorrect && <span className="text-[11px] text-emerald-400 mt-1 block">Correct</span>}
                  </div>
                );
              })}
            </div>
            {!chartChecked ? (
              <button type="submit" className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition">
                Check Chart Answers
              </button>
            ) : (
              <button type="button" onClick={resetChartQuiz} className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4" /> Try Again
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

function GrammarTab({ currentChapter }: { currentChapter: 'chapter4' | 'chapter5' }) {
  const isCh4 = currentChapter === 'chapter4';
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <h3 className="text-xl font-bold text-white">{isCh4 ? 'Chapter 4 Grammar Focus' : 'Chapter 5 Grammar Focus'}</h3>
      {isCh4 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3 text-xs text-slate-300">
            <h4 className="text-base font-bold text-white">Tener que vs. Hay que</h4>
            <p><strong className="text-amber-400">Tener que + infinitive:</strong> Specific person having to do something (Yo tengo que estudiar).</p>
            <p><strong className="text-emerald-400">Hay que + infinitive:</strong> Impersonal rule / one must (Hay que tomar apuntes).</p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3 text-xs text-slate-300">
            <h4 className="text-base font-bold text-white">Telehistorias (Pages 89, 94, 99)</h4>
            <p>Review conversations involving class schedules and teacher interactions.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-2 text-xs text-slate-300">
            <h4 className="text-base font-bold text-white mb-2">Interrogative Words</h4>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿Qué? / que</span><span className="text-amber-400">What / that</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿Cuándo?</span><span className="text-amber-400">When</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿(A)dónde?</span><span className="text-amber-400">(To) Where</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿Quién?</span><span className="text-amber-400">Who</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿Cómo?</span><span className="text-amber-400">How</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿Por qué? / Porque</span><span className="text-amber-400">Why / Because</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-800"><span>¿Cuál?</span><span className="text-amber-400">Which</span></div>
            <div className="flex justify-between py-1.5"><span>¿Cuántos(as)?</span><span className="text-amber-400">How many / How much</span></div>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3 text-xs text-slate-300">
            <h4 className="text-base font-bold text-white">Contractions: al &amp; del</h4>
            <p><strong className="text-emerald-400">al (a + el):</strong> Voy al gimnasio.</p>
            <p><strong className="text-amber-400">del (de + el):</strong> La oficina del director.</p>
            <p><strong className="text-rose-400">Questions (p. 117):</strong> Put the conjugated verb before the subject.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function QuizTab({ currentChapter, quizData }: { currentChapter: 'chapter4' | 'chapter5'; quizData: Question[] }) {
  const [mode, setMode] = useState<'select' | 'active' | 'results'>('select');
  const [quizType, setQuizType] = useState<'easy' | 'hard'>('easy');
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number>(0);

  useEffect(() => {
    setMode('select');
  }, [currentChapter]);

  const easyCount = quizData.filter((q) => q.type === 'easy').length;
  const hardCount = quizData.filter((q) => q.type === 'hard').length;

  const startQuiz = (type: 'easy' | 'hard') => {
    const filtered = quizData.filter((q) => q.type === type);
    const ordered = shuffleOrder ? [...filtered].sort(() => Math.random() - 0.5) : filtered;
    setQuizType(type);
    setActiveQuestions(ordered);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setScore(0);
    setMode('active');
  };

  const handleSubmitQuiz = () => {
    let correctCount = 0;
    activeQuestions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctAnswer) correctCount++;
    });
    setScore(correctCount);
    setMode('results');
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="text-center">
        <h3 className="text-xl font-bold text-white">{currentChapter === 'chapter4' ? 'Chapter 4 Vocab Quizzes' : 'Chapter 5 Vocab Quizzes'}</h3>
        <p className="text-xs text-slate-400">2 Vocab Quizzes: 25 Easy Vocab and 25 Hard Vocab.</p>
      </div>

      {mode === 'select' && (
        <div className="space-y-5">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShuffleOrder((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                shuffleOrder ? 'bg-amber-600/20 border-amber-500 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" /> {shuffleOrder ? 'Randomize Order: ON' : 'Randomize Order: OFF'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <button type="button" onClick={() => startQuiz('easy')} className="rounded-2xl bg-slate-900 border border-slate-800 p-7 text-center hover:border-emerald-500/60 transition">
              <div className="text-2xl font-extrabold text-emerald-400 mb-2 tabular-nums">{easyCount}</div>
              <div className="text-lg font-bold text-white mb-2">25 Easy Vocab</div>
              <div className="text-xs text-slate-400 mb-4">Core chapter vocabulary recognition.</div>
              <span className="inline-block px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold text-xs">Start Easy Quiz</span>
            </button>
            <button type="button" onClick={() => startQuiz('hard')} className="rounded-2xl bg-slate-900 border border-slate-800 p-7 text-center hover:border-rose-500/60 transition">
              <div className="text-2xl font-extrabold text-rose-400 mb-2 tabular-nums">{hardCount}</div>
              <div className="text-lg font-bold text-white mb-2">25 Hard Vocab</div>
              <div className="text-xs text-slate-400 mb-4">English-to-Spanish recall, prepositions, &amp; phrases.</div>
              <span className="inline-block px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold text-xs">Start Hard Quiz</span>
            </button>
          </div>
        </div>
      )}

      {mode === 'active' && activeQuestions.length > 0 && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3 tabular-nums">
            <span>Question {currentIndex + 1} of {activeQuestions.length}</span>
            <span>{quizType === 'easy' ? '25 Easy Vocab' : '25 Hard Vocab'}</span>
          </div>
          <h4 className="text-lg font-bold text-white">{activeQuestions[currentIndex].question}</h4>
          <div className="space-y-2.5">
            {activeQuestions[currentIndex].options.map((opt, idx) => {
              const isSelected = selectedAnswers[activeQuestions[currentIndex].id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedAnswers((prev) => ({ ...prev, [activeQuestions[currentIndex].id]: idx }))}
                  className={`w-full text-left p-4 rounded-xl border transition flex items-center gap-3 ${
                    isSelected ? 'border-amber-500 bg-amber-950/30 text-white font-medium' : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full border border-slate-700 flex items-center justify-center text-xs">{String.fromCharCode(65 + idx)}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button type="button" onClick={() => setCurrentIndex((p) => Math.max(0, p - 1))} disabled={currentIndex === 0} className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-50 text-xs font-semibold text-slate-200">Previous</button>
            <button type="button" onClick={() => setMode('select')} className="text-xs text-slate-400 hover:text-white">Exit</button>
            {currentIndex < activeQuestions.length - 1 ? (
              <button type="button" onClick={() => setCurrentIndex((p) => p + 1)} className="px-5 py-2 rounded-xl bg-amber-600 text-xs font-semibold text-white">Next</button>
            ) : (
              <button type="button" onClick={handleSubmitQuiz} className="px-5 py-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white flex items-center gap-1.5">
                <Check className="w-4 h-4" /> Submit Quiz
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'results' && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 text-center space-y-5">
          <h4 className="text-2xl font-bold text-white">Quiz Complete</h4>
          <p className="text-sm text-slate-300 tabular-nums">
            Score: <span className="text-amber-400 font-bold">{score}</span> / {activeQuestions.length} ({Math.round((score / activeQuestions.length) * 100)}%)
          </p>
          <div className="text-left space-y-3 max-h-96 overflow-y-auto pr-1">
            {activeQuestions.map((q, i) => {
              const userAns = selectedAnswers[q.id];
              const isCorrect = userAns === q.correctAnswer;
              return (
                <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-rose-500/40 bg-rose-950/10'}`}>
                  <div className="text-xs font-bold text-white mb-1">Q{i + 1}: {q.question}</div>
                  <p className="text-xs text-slate-300">
                    Your answer: {userAns !== undefined ? q.options[userAns] : 'None'}
                    {!isCorrect && <span className="block text-emerald-400 mt-1">Correct: {q.options[q.correctAnswer]}</span>}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">{q.explanation}</p>
                </div>
              );
            })}
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={() => startQuiz(quizType)} className="px-5 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-semibold">Retake</button>
            <button type="button" onClick={() => setMode('select')} className="px-5 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold">Choose Other Quiz</button>
          </div>
        </div>
      )}
    </div>
  );
}

function NotebookVerbsTab() {
  const [viewMode, setViewMode] = useState<'test' | 'list'>('test');
  const [answerFormat, setAnswerFormat] = useState<'choice' | 'type'>('choice');
  const [direction, setDirection] = useState<'en-es' | 'es-en' | 'mixed'>('en-es');
  const [deck, setDeck] = useState<Array<{ item: RandomWordItem; askSpanish: boolean; options: string[] }>>([]);
  const [index, setIndex] = useState<number>(0);
  const [typedGuess, setTypedGuess] = useState<string>('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });
  const [roundFinished, setRoundFinished] = useState<boolean>(false);

  const buildDeck = (dir: 'en-es' | 'es-en' | 'mixed') => {
    const shuffled = [...NOTEBOOK_RANDOM_WORDS].sort(() => Math.random() - 0.5);
    return shuffled.map((item) => {
      const askSpanish = dir === 'en-es' ? true : dir === 'es-en' ? false : Math.random() < 0.5;
      const correctStr = askSpanish ? item.spanish : item.english;
      const distractors = NOTEBOOK_RANDOM_WORDS
        .filter((other) => other.id !== item.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((other) => (askSpanish ? other.spanish : other.english));
      const options = [correctStr, ...distractors].sort(() => Math.random() - 0.5);
      return { item, askSpanish, options };
    });
  };

  const startNewRound = (dir: 'en-es' | 'es-en' | 'mixed' = direction) => {
    setDeck(buildDeck(dir));
    setIndex(0);
    setTypedGuess('');
    setSelectedChoice(null);
    setFeedback(null);
    setScore({ correct: 0, total: 0 });
    setRoundFinished(false);
  };

  useEffect(() => {
    startNewRound(direction);
  }, [direction]);

  const currentCard = deck[index];

  const normalizeText = (s: string) =>
    s.toLowerCase().trim().replace(/\(going\)/g, '').replace(/\s+/g, ' ').replace(/ñ/g, 'n');

  const checkTypedAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || feedback !== null) return;
    const expectedRaw = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
    const userClean = normalizeText(typedGuess);
    const expectedClean = normalizeText(expectedRaw);
    const acceptedMatches = [expectedClean];
    if (!currentCard.askSpanish && currentCard.item.id === 'rw11') {
      acceptedMatches.push('go', 'going', 'to go');
    } else if (!currentCard.askSpanish) {
      acceptedMatches.push(`to ${expectedClean}`);
    }
    const isMatch = acceptedMatches.includes(userClean);
    setFeedback(isMatch ? 'correct' : 'incorrect');
    setScore((s) => ({ correct: s.correct + (isMatch ? 1 : 0), total: s.total + 1 }));
    speakSpanish(currentCard.item.spanish);
  };

  const handleChoiceSelect = (option: string) => {
    if (!currentCard || feedback !== null) return;
    const expected = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
    const isMatch = option === expected;
    setSelectedChoice(option);
    setFeedback(isMatch ? 'correct' : 'incorrect');
    setScore((s) => ({ correct: s.correct + (isMatch ? 1 : 0), total: s.total + 1 }));
    speakSpanish(currentCard.item.spanish);
  };

  const handleNextWord = () => {
    if (index + 1 >= deck.length) {
      setRoundFinished(true);
    } else {
      setIndex((i) => i + 1);
      setTypedGuess('');
      setSelectedChoice(null);
      setFeedback(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Notebook Regular Verbs &amp; Ir Practice</h3>
          <p className="text-xs text-slate-400">Regular Verbs (&ldquo;Know&rdquo;) &amp; Ir list directly from your notes.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setViewMode('test')} className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${viewMode === 'test' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}>Practice Test</button>
          <button type="button" onClick={() => setViewMode('list')} className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${viewMode === 'list' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}>Word List ({NOTEBOOK_RANDOM_WORDS.length})</button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {NOTEBOOK_RANDOM_WORDS.map((word) => (
            <div key={word.id} onClick={() => speakSpanish(word.spanish)} className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-xl p-4 flex items-center justify-between cursor-pointer transition">
              <div>
                <div className="text-sm font-bold text-white">{word.english} → <span className="text-amber-400">{word.spanish}</span></div>
                <div className="text-[11px] text-slate-500 mt-0.5">{word.note}</div>
              </div>
              <Volume2 className="w-4 h-4 text-slate-400" />
            </div>
          ))}
        </div>
      ) : roundFinished ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center max-w-xl mx-auto space-y-5">
          <h4 className="text-2xl font-bold text-white">Round Complete</h4>
          <p className="text-sm text-slate-300 tabular-nums">Score: {score.correct} / {score.total}</p>
          <button type="button" onClick={() => startNewRound()} className="px-6 py-2.5 rounded-xl bg-amber-600 text-white font-semibold text-xs">Shuffle &amp; Test Again</button>
        </div>
      ) : currentCard ? (
        <div className="space-y-4 max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setDirection('en-es')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${direction === 'en-es' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400'}`}>English → Spanish</button>
              <button type="button" onClick={() => setDirection('es-en')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${direction === 'es-en' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400'}`}>Spanish → English</button>
              <button type="button" onClick={() => setDirection('mixed')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${direction === 'mixed' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400'}`}>Mixed</button>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => { setAnswerFormat('choice'); setFeedback(null); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${answerFormat === 'choice' ? 'bg-slate-800 text-white' : 'bg-slate-950 text-slate-400'}`}>Choice</button>
              <button type="button" onClick={() => { setAnswerFormat('type'); setFeedback(null); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${answerFormat === 'type' ? 'bg-slate-800 text-white' : 'bg-slate-950 text-slate-400'}`}>Type</button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>Word {index + 1} of {deck.length} · Score: {score.correct}/{score.total}</span>
              <button type="button" onClick={() => startNewRound()} className="hover:text-white flex items-center gap-1"><Shuffle className="w-3.5 h-3.5" /> Reshuffle</button>
            </div>
            <div className="text-center">
              <span className="text-xs text-slate-400">{currentCard.askSpanish ? 'Translate to Spanish' : 'Translate to English'}</span>
              <div className="text-4xl font-black text-white my-3">{currentCard.askSpanish ? currentCard.item.english : currentCard.item.spanish}</div>
            </div>
            {answerFormat === 'choice' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentCard.options.map((opt) => {
                  const expected = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
                  const isSelected = selectedChoice === opt;
                  const isCorrectOpt = opt === expected;
                  let cls = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-amber-500/60';
                  if (feedback !== null) {
                    if (isCorrectOpt) cls = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold';
                    else if (isSelected) cls = 'border-rose-500 bg-rose-950/30 text-rose-300';
                  }
                  return (
                    <button key={opt} type="button" disabled={feedback !== null} onClick={() => handleChoiceSelect(opt)} className={`p-4 rounded-xl border text-sm font-semibold transition ${cls}`}>{opt}</button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={checkTypedAnswer} className="space-y-3">
                <input type="text" placeholder="Type answer..." value={typedGuess} onChange={(e) => setTypedGuess(e.target.value)} disabled={feedback !== null} className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-lg text-white focus:outline-none focus:border-amber-500" />
                {feedback === null && <button type="submit" className="w-full py-3 rounded-xl bg-amber-600 text-white font-semibold text-sm">Check Answer</button>}
              </form>
            )}
            {feedback !== null && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className={`text-center text-sm font-semibold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {currentCard.item.english} = {currentCard.item.spanish}
                </div>
                <button type="button" onClick={handleNextWord} className="w-full py-3 rounded-xl bg-amber-600 text-white font-semibold text-sm">
                  {index + 1 >= deck.length ? 'Finish Round' : 'Next Word'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DaysMonthsTab() {
  const [testType, setTestType] = useState<'days' | 'months' | 'both'>('both');
  const [viewMode, setViewMode] = useState<'test' | 'study'>('test');
  const [answerFormat, setAnswerFormat] = useState<'choice' | 'type'>('choice');
  const [deck, setDeck] = useState<Array<{ item: DayMonthItem; askSpanish: boolean; options: string[] }>>([]);
  const [index, setIndex] = useState<number>(0);
  const [typedGuess, setTypedGuess] = useState<string>('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });
  const [roundFinished, setRoundFinished] = useState<boolean>(false);

  const getSourcePool = (type: 'days' | 'months' | 'both') => {
    if (type === 'days') return DAYS_OF_WEEK;
    if (type === 'months') return MONTHS_OF_YEAR;
    return [...DAYS_OF_WEEK, ...MONTHS_OF_YEAR];
  };

  const buildDeck = (type: 'days' | 'months' | 'both') => {
    const pool = getSourcePool(type);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.map((item) => {
      const askSpanish = true;
      const distractors = pool
        .filter((other) => other.id !== item.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((other) => other.spanish);
      const options = [item.spanish, ...distractors].sort(() => Math.random() - 0.5);
      return { item, askSpanish, options };
    });
  };

  const startNewRound = (type: 'days' | 'months' | 'both' = testType) => {
    setDeck(buildDeck(type));
    setIndex(0);
    setTypedGuess('');
    setSelectedChoice(null);
    setFeedback(null);
    setScore({ correct: 0, total: 0 });
    setRoundFinished(false);
  };

  useEffect(() => {
    startNewRound(testType);
  }, [testType]);

  const currentCard = deck[index];

  const normalizeText = (s: string) =>
    s.toLowerCase().trim().replace(/\s+/g, ' ').replace(/ñ/g, 'n').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o');

  const checkTypedAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || feedback !== null) return;
    const isMatch = normalizeText(typedGuess) === normalizeText(currentCard.item.spanish);
    setFeedback(isMatch ? 'correct' : 'incorrect');
    setScore((s) => ({ correct: s.correct + (isMatch ? 1 : 0), total: s.total + 1 }));
    speakSpanish(currentCard.item.spanish);
  };

  const handleChoiceSelect = (option: string) => {
    if (!currentCard || feedback !== null) return;
    const isMatch = option === currentCard.item.spanish;
    setSelectedChoice(option);
    setFeedback(isMatch ? 'correct' : 'incorrect');
    setScore((s) => ({ correct: s.correct + (isMatch ? 1 : 0), total: s.total + 1 }));
    speakSpanish(currentCard.item.spanish);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Days of the Week &amp; Months of the Year</h3>
          <p className="text-xs text-slate-400">Study and test on Spanish days and months.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setViewMode('test')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${viewMode === 'test' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}>Test Mode</button>
          <button type="button" onClick={() => setViewMode('study')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${viewMode === 'study' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}>Reference Lists</button>
        </div>
      </div>

      {viewMode === 'study' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-2">
            <h4 className="font-bold text-white text-sm mb-3">Days of the Week</h4>
            {DAYS_OF_WEEK.map((d) => (
              <div key={d.id} onClick={() => speakSpanish(d.spanish)} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex justify-between cursor-pointer hover:border-amber-500">
                <span className="font-bold text-white capitalize text-sm">{d.spanish}</span>
                <span className="text-xs text-slate-400">{d.english}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-2">
            <h4 className="font-bold text-white text-sm mb-3">Months of the Year</h4>
            {MONTHS_OF_YEAR.map((m) => (
              <div key={m.id} onClick={() => speakSpanish(m.spanish)} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex justify-between cursor-pointer hover:border-amber-500">
                <span className="font-bold text-white capitalize text-sm">{m.spanish}</span>
                <span className="text-xs text-slate-400">{m.english}</span>
              </div>
            ))}
          </div>
        </div>
      ) : roundFinished ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center max-w-xl mx-auto space-y-5">
          <h4 className="text-2xl font-bold text-white">Round Complete</h4>
          <p className="text-sm text-slate-300 tabular-nums">Score: {score.correct} / {score.total}</p>
          <button type="button" onClick={() => startNewRound(testType)} className="px-6 py-2.5 rounded-xl bg-amber-600 text-white font-semibold text-xs">Test Again</button>
        </div>
      ) : currentCard ? (
        <div className="space-y-4 max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setTestType('days')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${testType === 'days' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400'}`}>Days (7)</button>
              <button type="button" onClick={() => setTestType('months')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${testType === 'months' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400'}`}>Months (12)</button>
              <button type="button" onClick={() => setTestType('both')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${testType === 'both' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400'}`}>Both (19)</button>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => { setAnswerFormat('choice'); setFeedback(null); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${answerFormat === 'choice' ? 'bg-slate-800 text-white' : 'bg-slate-950 text-slate-400'}`}>Choice</button>
              <button type="button" onClick={() => { setAnswerFormat('type'); setFeedback(null); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${answerFormat === 'type' ? 'bg-slate-800 text-white' : 'bg-slate-950 text-slate-400'}`}>Type</button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>{currentCard.item.type === 'day' ? 'Day' : 'Month'} · {index + 1} of {deck.length} · Score: {score.correct}/{score.total}</span>
              <button type="button" onClick={() => startNewRound(testType)} className="hover:text-white flex items-center gap-1"><Shuffle className="w-3.5 h-3.5" /> Restart</button>
            </div>
            <div className="text-center">
              <span className="text-xs text-slate-400">Translate to Spanish</span>
              <div className="text-4xl font-black text-white my-3">{currentCard.item.english}</div>
            </div>
            {answerFormat === 'choice' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentCard.options.map((opt) => {
                  const isSelected = selectedChoice === opt;
                  const isCorrectOpt = opt === currentCard.item.spanish;
                  let cls = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-amber-500/60 capitalize';
                  if (feedback !== null) {
                    if (isCorrectOpt) cls = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold capitalize';
                    else if (isSelected) cls = 'border-rose-500 bg-rose-950/30 text-rose-300 capitalize';
                  }
                  return (
                    <button key={opt} type="button" disabled={feedback !== null} onClick={() => handleChoiceSelect(opt)} className={`p-4 rounded-xl border text-sm font-semibold transition ${cls}`}>{opt}</button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={checkTypedAnswer} className="space-y-3">
                <input type="text" placeholder="Type Spanish (e.g. lunes)..." value={typedGuess} onChange={(e) => setTypedGuess(e.target.value)} disabled={feedback !== null} className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-lg text-white focus:outline-none focus:border-amber-500" />
                {feedback === null && <button type="submit" className="w-full py-3 rounded-xl bg-amber-600 text-white font-semibold text-sm">Check Answer</button>}
              </form>
            )}
            {feedback !== null && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className={`text-center text-sm font-semibold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {currentCard.item.english} = <span className="capitalize">{currentCard.item.spanish}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (index + 1 >= deck.length) setRoundFinished(true);
                    else {
                      setIndex((i) => i + 1);
                      setTypedGuess('');
                      setSelectedChoice(null);
                      setFeedback(null);
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-amber-600 text-white font-semibold text-sm"
                >
                  {index + 1 >= deck.length ? 'Finish Round' : 'Next Item'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

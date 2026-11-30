/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Clock,
  Hash,
  Award,
  Sparkles,
  Volume2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  BookmarkCheck,
  FileText,
  ArrowRight,
  Check,
  Layers,
  GraduationCap,
  Shuffle,
  Calendar,
  HelpCircle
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
  INTERROGATIVE_WORDS,
  InterrogativeItem
} from './data/chapters';

// Helper to convert number 0-100 to Spanish word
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
    60: 'sesenta', 70: 'setenta', 80: 'ochenta', 90: 'noventa'
  };
  const ten = Math.floor(n / 10) * 10;
  const rem = n % 10;
  if (rem === 0) return tensMap[ten];
  return `${tensMap[ten]} y ${numberToSpanish(rem)}`;
}

function speakSpanish(text: string) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
}

export default function App() {
  const [currentChapter, setCurrentChapter] = useState<'chapter4' | 'chapter5'>('chapter5');
  const [activeTab, setActiveTab] = useState<'overview' | 'vocab' | 'numbers' | 'clocks' | 'verbs' | 'grammar' | 'grammarQuiz' | 'randomWords' | 'daysMonths' | 'interrogatives' | 'customVocabQuiz' | 'megaExam' | 'quiz'>('overview');

  const vocabData = currentChapter === 'chapter4' ? CHAPTER_4_VOCAB : CHAPTER_5_VOCAB;
  const verbData = currentChapter === 'chapter4' ? CHAPTER_4_VERBS : CHAPTER_5_VERBS;
  const quizData = currentChapter === 'chapter4' ? CHAPTER_4_QUIZ : CHAPTER_5_QUIZ;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center justify-between md:justify-start space-x-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-white flex items-center gap-2">
                Español Study Hub <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {currentChapter === 'chapter4' ? 'Capítulo 4' : 'Capítulo 5'}
                </span>
              </h1>
              <p className="text-xs text-slate-400">Switch chapters instantly to study vocab, verbs & quizzes</p>
            </div>
          </div>

          {/* Chapter Selector */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setCurrentChapter('chapter4')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                currentChapter === 'chapter4'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Chapter 4
            </button>
            <button
              onClick={() => setCurrentChapter('chapter5')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                currentChapter === 'chapter5'
                  ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Chapter 5
            </button>
          </div>
        </div>

        {/* Quick Nav Tabs */}
        <nav className="hidden xl:flex items-center space-x-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
          <NavLink active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<BookOpen className="w-4 h-4" />} label="Overview" />
          <NavLink active={activeTab === 'vocab'} onClick={() => setActiveTab('vocab')} icon={<Layers className="w-4 h-4" />} label="Vocab" />
          <NavLink active={activeTab === 'numbers'} onClick={() => setActiveTab('numbers')} icon={<Hash className="w-4 h-4" />} label="Numbers" />
          <NavLink active={activeTab === 'clocks'} onClick={() => setActiveTab('clocks')} icon={<Clock className="w-4 h-4" />} label="Clocks" />
          <NavLink active={activeTab === 'verbs'} onClick={() => setActiveTab('verbs')} icon={<BookmarkCheck className="w-4 h-4" />} label="Verb Charts" />
          <NavLink active={activeTab === 'grammar'} onClick={() => setActiveTab('grammar')} icon={<FileText className="w-4 h-4" />} label="Grammar" />
          <NavLink active={activeTab === 'grammarQuiz'} onClick={() => setActiveTab('grammarQuiz')} icon={<Award className="w-4 h-4" />} label="Grammar Quiz" highlight />
          <NavLink active={activeTab === 'randomWords'} onClick={() => setActiveTab('randomWords')} icon={<Shuffle className="w-4 h-4" />} label="Random Words" />
          <NavLink active={activeTab === 'daysMonths'} onClick={() => setActiveTab('daysMonths')} icon={<Calendar className="w-4 h-4" />} label="Days & Months" />
          <NavLink active={activeTab === 'interrogatives'} onClick={() => setActiveTab('interrogatives')} icon={<HelpCircle className="w-4 h-4" />} label="Interrogatives" />
          <NavLink active={activeTab === 'customVocabQuiz'} onClick={() => setActiveTab('customVocabQuiz')} icon={<Layers className="w-4 h-4" />} label="Custom Vocab Quiz" />
          <NavLink active={activeTab === 'megaExam'} onClick={() => setActiveTab('megaExam')} icon={<Award className="w-4 h-4" />} label="Massive Exam (All)" highlight />
          <NavLink active={activeTab === 'quiz'} onClick={() => setActiveTab('quiz')} icon={<Award className="w-4 h-4" />} label="Vocab Quizzes" />
        </nav>
      </header>

      {/* Mobile Subheader Nav */}
      <div className="xl:hidden flex overflow-x-auto space-x-2 bg-slate-900 border-b border-slate-800 p-2 scrollbar-none">
        <MobileNavLink active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
        <MobileNavLink active={activeTab === 'vocab'} onClick={() => setActiveTab('vocab')} label="Vocab" />
        <MobileNavLink active={activeTab === 'numbers'} onClick={() => setActiveTab('numbers')} label="Numbers" />
        <MobileNavLink active={activeTab === 'clocks'} onClick={() => setActiveTab('clocks')} label="Clocks" />
        <MobileNavLink active={activeTab === 'verbs'} onClick={() => setActiveTab('verbs')} label="Verbs" />
        <MobileNavLink active={activeTab === 'grammar'} onClick={() => setActiveTab('grammar')} label="Grammar" />
        <MobileNavLink active={activeTab === 'grammarQuiz'} onClick={() => setActiveTab('grammarQuiz')} label="Grammar Quiz" />
        <MobileNavLink active={activeTab === 'randomWords'} onClick={() => setActiveTab('randomWords')} label="Random Words" />
        <MobileNavLink active={activeTab === 'daysMonths'} onClick={() => setActiveTab('daysMonths')} label="Days & Months" />
        <MobileNavLink active={activeTab === 'interrogatives'} onClick={() => setActiveTab('interrogatives')} label="Interrogatives" />
        <MobileNavLink active={activeTab === 'customVocabQuiz'} onClick={() => setActiveTab('customVocabQuiz')} label="Custom Vocab" />
        <MobileNavLink active={activeTab === 'megaExam'} onClick={() => setActiveTab('megaExam')} label="Massive Exam" />
        <MobileNavLink active={activeTab === 'quiz'} onClick={() => setActiveTab('quiz')} label="Vocab Quizzes" />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'overview' && <OverviewTab currentChapter={currentChapter} setActiveTab={setActiveTab} vocabCount={vocabData.length} />}
        {activeTab === 'vocab' && <VocabTab currentChapter={currentChapter} vocabData={vocabData} />}
        {activeTab === 'numbers' && <NumbersTab />}
        {activeTab === 'clocks' && <ClocksTab />}
        {activeTab === 'verbs' && <VerbsTab verbData={verbData} />}
        {activeTab === 'grammar' && <GrammarTab currentChapter={currentChapter} />}
        {activeTab === 'grammarQuiz' && <GrammarQuizTab />}
        {activeTab === 'randomWords' && <RandomWordsTab />}
        {activeTab === 'daysMonths' && <DaysMonthsTab />}
        {activeTab === 'interrogatives' && <InterrogativeTab />}
        {activeTab === 'customVocabQuiz' && <CustomVocabQuizTab />}
        {activeTab === 'megaExam' && <MegaExamTab />}
        {activeTab === 'quiz' && <QuizTab currentChapter={currentChapter} quizData={quizData} />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/50 py-4 text-center text-xs text-slate-500">
        Español Study Hub • {currentChapter === 'chapter4' ? 'Capítulo 4 Profile Active' : 'Capítulo 5 Profile Active'} • Built with audio & quizzes
      </footer>
    </div>
  );
}

function NavLink({ active, onClick, icon, label, highlight }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; highlight?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
        active
          ? highlight
            ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md shadow-rose-600/30'
            : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
          : highlight
          ? 'text-rose-400 hover:bg-rose-950/40 hover:text-rose-300'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function MobileNavLink({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
        active ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  );
}

// --- OVERVIEW TAB ---
function OverviewTab({ currentChapter, setActiveTab, vocabCount }: { currentChapter: 'chapter4' | 'chapter5'; setActiveTab: (tab: any) => void; vocabCount: number }) {
  const isCh4 = currentChapter === 'chapter4';

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Banner */}
      <div className={`relative overflow-hidden rounded-3xl p-8 border shadow-2xl ${
        isCh4
          ? 'bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 border-indigo-500/30'
          : 'bg-gradient-to-r from-rose-950 via-pink-950 to-slate-900 border-rose-500/30'
      }`}>
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white border border-white/20 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Active Profile: {isCh4 ? 'Capítulo 4' : 'Capítulo 5'}
          </div>
          <h2 className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight mb-4">
            {isCh4 ? '¡Hola! Ready to master Chapter 4?' : '¡Hola! Ready to master Chapter 5?'}
          </h2>
          <p className="text-slate-300 text-sm lg:text-base leading-relaxed mb-6">
            {isCh4
              ? 'Covering Vocab page 105, numbers 0–100, clocks, verb crosses (Ser, Estar, Tener, Comer, Escribir), Tener que vs Hay que, and 25 Easy + 25 Hard Vocab Quizzes.'
              : 'Covering Vocab page 129 (Classroom objects, places, locations, feelings), Interrogative words, months & days, contractions (al, del), Verbs (Ir, Estar, Contestar, Beber, Vivir), and 25 Easy + 25 Hard Vocab Quizzes.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('quiz')}
              className={`px-6 py-3 rounded-xl font-semibold text-sm text-white shadow-lg transition flex items-center gap-2 ${
                isCh4 ? 'bg-gradient-to-r from-rose-600 to-pink-600 shadow-rose-600/30' : 'bg-gradient-to-r from-indigo-600 to-purple-600 shadow-indigo-600/30'
              }`}
            >
              <Award className="w-4 h-4" /> Take Vocab Quizzes (25 Easy & 25 Hard)
            </button>
            <button
              onClick={() => setActiveTab('verbs')}
              className="px-6 py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm hover:bg-slate-700 transition flex items-center gap-2"
            >
              <BookmarkCheck className="w-4 h-4" /> Practice Verb Charts
            </button>
          </div>
        </div>
      </div>

      {/* Checklist Grid */}
      <div>
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <BookmarkCheck className="w-5 h-5 text-indigo-400" /> {isCh4 ? 'Chapter 4' : 'Chapter 5'} Study Checklist
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ChecklistCard
            title={isCh4 ? "Vocabulary (Page 105)" : "Vocabulary (Page 129)"}
            desc={isCh4 ? "Time, frequency, school subjects, classroom activities & other words." : "Classroom objects, places, locations, feelings, interrogatives, months & days."}
            icon={<BookOpen className="w-5 h-5 text-indigo-400" />}
            onClick={() => setActiveTab('vocab')}
            count={`${vocabCount} Terms`}
          />
          <ChecklistCard
            title="Numbers 0 to 100"
            desc="Practice Spanish numbers, spelling, and digit-to-word conversions."
            icon={<Hash className="w-5 h-5 text-emerald-400" />}
            onClick={() => setActiveTab('numbers')}
            count="0 - 100 Trainer"
          />
          <ChecklistCard
            title="Telling Time & Clocks"
            desc="Practice random clock times (y cuarto, y media, menos) and schedules."
            icon={<Clock className="w-5 h-5 text-amber-400" />}
            onClick={() => setActiveTab('clocks')}
            count="Interactive Clock"
          />
          <ChecklistCard
            title="Verb Crosses & Chart Quiz"
            desc={isCh4 ? "Ser, Estar, Tener, Comer, Escribir." : "Ir, Estar, Contestar, Beber, Vivir with chart quiz."}
            icon={<BookmarkCheck className="w-5 h-5 text-rose-400" />}
            onClick={() => setActiveTab('verbs')}
            count="Chart Quiz Mode"
          />
          <ChecklistCard
            title={isCh4 ? "Grammar: Tener que vs Hay que" : "Grammar: Interrogatives & Contractions"}
            desc={isCh4 ? "Tener que vs Hay que rules." : "Interrogative words (¿dónde?, ¿cuándo?) and al / del contractions."}
            icon={<FileText className="w-5 h-5 text-purple-400" />}
            onClick={() => setActiveTab('grammar')}
            count="Rules & Practice"
          />
          <ChecklistCard
            title="Random Words Test (Notebook)"
            desc="Get tested randomly on the Regular Verbs & Ir list from your notes (Teach, Need, Arrive, Use, etc.)."
            icon={<Shuffle className="w-5 h-5 text-cyan-400" />}
            onClick={() => setActiveTab('randomWords')}
            count={`${NOTEBOOK_RANDOM_WORDS.length} Words`}
          />
          <ChecklistCard
            title="Days & Months Test"
            desc="Test yourself on days of the week and months of the year (lunes, martes, enero, febrero...)."
            icon={<Calendar className="w-5 h-5 text-indigo-400" />}
            onClick={() => setActiveTab('daysMonths')}
            count="19 Items"
          />
          <ChecklistCard
            title="2 Vocab Quizzes (25 Easy & 25 Hard)"
            desc="Quiz 1: 25 Easy Vocab and Quiz 2: 25 Hard Vocab with explanations."
            icon={<Award className="w-5 h-5 text-pink-400" />}
            onClick={() => setActiveTab('quiz')}
            count="2 Quizzes • 25 Each"
            highlight
          />
        </div>
      </div>
    </div>
  );
}

function ChecklistCard({ title, desc, icon, onClick, count, highlight }: { title: string; desc: string; icon: React.ReactNode; onClick: () => void; count: string; highlight?: boolean }) {
  return (
    <div
      onClick={onClick}
      className={`group relative rounded-2xl p-6 bg-slate-900 border transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-xl ${
        highlight
          ? 'border-rose-500/40 hover:border-rose-500 bg-gradient-to-b from-slate-900 to-rose-950/20'
          : 'border-slate-800 hover:border-indigo-500/50'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center group-hover:scale-110 transition">
          {icon}
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
          {count}
        </span>
      </div>
      <h4 className="font-bold text-white text-base mb-1 group-hover:text-indigo-300 transition">{title}</h4>
      <p className="text-xs text-slate-400 leading-relaxed mb-4">{desc}</p>
      <div className="flex items-center text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
        Study now <ArrowRight className="w-3.5 h-3.5 ml-1" />
      </div>
    </div>
  );
}

// --- VOCABULARY TAB ---
function VocabTab({ currentChapter, vocabData }: { currentChapter: 'chapter4' | 'chapter5'; vocabData: VocabItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  // Reset category filter & search when switching chapters
  useEffect(() => {
    setSelectedCategory('All');
    setSearchTerm('');
    setFlippedCards({});
  }, [currentChapter]);

  const categories = ['All', ...Array.from(new Set(vocabData.map(v => v.category)))];

  const filteredVocab = vocabData.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = item.spanish.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.english.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const toggleFlip = (id: string) => {
    setFlippedCards(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {currentChapter === 'chapter4' ? 'Chapter 4 Vocabulary (Page 105)' : 'Chapter 5 Vocabulary (Page 129 & Notes)'}
          </h2>
          <p className="text-xs text-slate-400">Click any card to flip between Spanish and English, or click the speaker to hear pronunciation.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search vocab..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 w-full md:w-64"
          />
        </div>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Vocab Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVocab.map((item) => {
          const isFlipped = flippedCards[item.id] || false;
          return (
            <div
              key={item.id}
              onClick={() => toggleFlip(item.id)}
              className="relative h-48 rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between cursor-pointer hover:border-indigo-500/50 transition group shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                  {item.category}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    speakSpanish(item.spanish);
                  }}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition"
                  title="Listen pronunciation"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-center my-auto">
                {!isFlipped ? (
                  <div>
                    <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition mb-1">{item.spanish}</h3>
                    <span className="text-xs text-slate-500">(Click to reveal English)</span>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-xl font-bold text-emerald-400 mb-1">{item.english}</h3>
                    <span className="text-xs text-slate-500">(Click to flip back)</span>
                  </div>
                )}
              </div>

              <div className="text-center text-[11px] text-slate-500">
                Tap card to flip
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- NUMBERS TAB ---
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
      setScore(s => ({ correct: s.correct + 1, total: s.total + 1 }));
      speakSpanish(numberToSpanish(currentNum));
      setTimeout(() => {
        setFeedback(null);
        setUserGuess('');
        setCurrentNum(Math.floor(Math.random() * 100) + 1);
      }, 1500);
    } else {
      setFeedback('incorrect');
      setScore(s => ({ ...s, total: s.total + 1 }));
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Spanish Numbers 0 to 100</h2>
          <p className="text-xs text-slate-400">Master spelling and pronunciation for counting, prices, and time.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTestMode(false)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${!testMode ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Reference Table
          </button>
          <button
            onClick={() => setTestMode(true)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${testMode ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Number Quiz Mode
          </button>
        </div>
      </div>

      {!testMode ? (
        <div className="space-y-6">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-3">Quick Number Lookup & Audio</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => (
                <div
                  key={n}
                  onClick={() => speakSpanish(numberToSpanish(n))}
                  className="bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-500 rounded-xl p-3 text-center cursor-pointer transition group"
                >
                  <div className="text-xl font-extrabold text-indigo-400 group-hover:text-white">{n}</div>
                  <div className="text-xs text-slate-300 capitalize">{numberToSpanish(n)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <h4 className="font-bold text-white mb-2 text-sm flex items-center gap-2">
                <Hash className="w-4 h-4 text-emerald-400" /> Rules for Numbers 16–29
              </h4>
              <ul className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <li>• <strong>16–19</strong>: dieciséis, diecisiete, dieciocho, diecinueve</li>
                <li>• <strong>21–29</strong>: veintiuno, veintidós, veintitrés... (single word!)</li>
                <li>• Note: 21 before masculine noun is <span className="text-indigo-300 font-semibold">veintiún</span>.</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <h4 className="font-bold text-white mb-2 text-sm flex items-center gap-2">
                <Hash className="w-4 h-4 text-emerald-400" /> Rules for 31–99
              </h4>
              <ul className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <li>• Tens use <span className="text-indigo-300 font-semibold">y</span> (and): e.g., 31 = treinta y uno.</li>
                <li>• 42 = cuarenta y dos.</li>
                <li>• 100 = cien.</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 max-w-xl mx-auto text-center shadow-2xl">
          <div className="flex justify-between items-center mb-6">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-emerald-400 border border-slate-700">
              Score: {score.correct} / {score.total}
            </span>
            <button
              onClick={() => { setCurrentNum(Math.floor(Math.random() * 100) + 1); setUserGuess(''); setFeedback(null); }}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Skip
            </button>
          </div>

          <div className="mb-8">
            <span className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Spell this number in Spanish:</span>
            <div className="text-6xl font-black text-indigo-400 my-4">{currentNum}</div>
            <button
              onClick={() => speakSpanish(numberToSpanish(currentNum))}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition"
            >
              <Volume2 className="w-4 h-4 text-indigo-400" /> Listen to pronunciation
            </button>
          </div>

          <form onSubmit={handleCheckNumber} className="space-y-4">
            <input
              type="text"
              placeholder="e.g. cuarenta y cinco"
              value={userGuess}
              onChange={(e) => setUserGuess(e.target.value)}
              disabled={feedback === 'correct'}
              className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-center text-lg font-medium text-white focus:outline-none transition ${
                feedback === 'correct' ? 'border-emerald-500 bg-emerald-950/20' :
                feedback === 'incorrect' ? 'border-rose-500 bg-rose-950/20' : 'border-slate-700 focus:border-indigo-500'
              }`}
              autoFocus
            />

            {feedback === 'correct' && (
              <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm font-semibold animate-bounce">
                <CheckCircle2 className="w-5 h-5" /> ¡Correcto! ({numberToSpanish(currentNum)})
              </div>
            )}
            {feedback === 'incorrect' && (
              <div className="flex items-center justify-center gap-2 text-rose-400 text-sm font-semibold">
                <XCircle className="w-5 h-5" /> Incorrect. Try again! (Correct: {numberToSpanish(currentNum)})
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/30 transition"
            >
              Check Answer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// --- CLOCKS TAB ---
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
    const possibleAnswers = getSpanishTimes(hour, minute).map(s => s.toLowerCase().trim());
    const cleanUser = userAnswer.toLowerCase().trim().replace(/\s+/g, ' ');
    const isMatch = possibleAnswers.some(ans => cleanUser === ans || cleanUser.includes(ans));

    if (isMatch) {
      setFeedback('correct');
      setScore(s => ({ correct: s.correct + 1, total: s.total + 1 }));
      speakSpanish(getSpanishTimes(hour, minute)[0]);
      setTimeout(() => {
        generateRandomClock();
      }, 1800);
    } else {
      setFeedback('incorrect');
      setScore(s => ({ ...s, total: s.total + 1 }));
    }
  };

  const minuteAngle = minute * 6;
  const hourAngle = (hour % 12) * 30 + (minute / 60) * 30;

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Interactive Clock & Time Quiz</h2>
          <p className="text-xs text-slate-400">Practice telling time in Spanish (e.g. "Son las tres y cuarto").</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setQuizMode(false)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${!quizMode ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Clock Explorer
          </button>
          <button
            onClick={() => setQuizMode(true)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${quizMode ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Random Clock Quiz
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 flex flex-col items-center justify-center shadow-xl">
          <div className="relative w-64 h-64 rounded-full bg-slate-950 border-4 border-indigo-500/40 shadow-inner flex items-center justify-center">
            {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num) => {
              const angle = (num * 30) * (Math.PI / 180);
              const r = 90;
              const x = 128 + r * Math.sin(angle) - 12;
              const y = 128 - r * Math.cos(angle) - 12;
              return (
                <div
                  key={num}
                  className="absolute w-6 h-6 flex items-center justify-center text-xs font-bold text-indigo-300"
                  style={{ left: `${x}px`, top: `${y}px` }}
                >
                  {num}
                </div>
              );
            })}
            <div
              className="absolute w-1.5 h-16 bg-indigo-400 rounded-full origin-bottom bottom-1/2 left-[125px] transition-transform duration-500 shadow-md"
              style={{ transform: `rotate(${hourAngle}deg)` }}
            ></div>
            <div
              className="absolute w-1 h-22 bg-rose-400 rounded-full origin-bottom bottom-1/2 left-[127px] transition-transform duration-500 shadow-md"
              style={{ transform: `rotate(${minuteAngle}deg)` }}
            ></div>
            <div className="absolute w-4 h-4 rounded-full bg-white border-2 border-slate-900 shadow"></div>
          </div>
          <div className="mt-6 text-center">
            <span className="text-sm font-bold text-slate-300">
              Digital Time: <span className="text-indigo-400">{String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}</span>
            </span>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-xl flex flex-col justify-between">
          {quizMode ? (
            <div>
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-amber-400 border border-slate-700">
                  Score: {score.correct} / {score.total}
                </span>
                <button
                  onClick={generateRandomClock}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> New Clock
                </button>
              </div>

              <h3 className="text-lg font-bold text-white mb-2">What time is shown on the clock in Spanish?</h3>
              <p className="text-xs text-slate-400 mb-6">Type "Es la una..." or "Son las...".</p>

              <form onSubmit={handleCheckClock} className="space-y-4">
                <input
                  type="text"
                  placeholder="e.g. son las tres y cuarto"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  disabled={feedback === 'correct'}
                  className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-white text-sm font-medium focus:outline-none transition ${
                    feedback === 'correct' ? 'border-emerald-500 bg-emerald-950/20' :
                    feedback === 'incorrect' ? 'border-rose-500 bg-rose-950/20' : 'border-slate-700 focus:border-indigo-500'
                  }`}
                  autoFocus
                />
                {feedback === 'correct' && (
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> ¡Correcto! ({getSpanishTimes(hour, minute)[0]})
                  </div>
                )}
                {feedback === 'incorrect' && (
                  <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold">
                    <XCircle className="w-4 h-4" /> Incorrect. Correct answer: <span className="text-white">{getSpanishTimes(hour, minute)[0]}</span>
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/30"
                >
                  Check Spanish Time
                </button>
              </form>
            </div>
          ) : (
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Manual Time Explorer</h3>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Hour ({hour}):</label>
                  <input
                    type="range"
                    min="1"
                    max="12"
                    value={hour}
                    onChange={(e) => setHour(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Minute ({minute}):</label>
                  <input
                    type="range"
                    min="0"
                    max="55"
                    step="5"
                    value={minute}
                    onChange={(e) => setMinute(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block mb-1">Spanish Translation:</span>
                <span className="text-lg font-bold text-indigo-300 capitalize">{getSpanishTimes(hour, minute)[0]}</span>
                <button
                  onClick={() => speakSpanish(getSpanishTimes(hour, minute)[0])}
                  className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-xs text-slate-200 transition mx-auto block"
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

// --- VERBS & CHART QUIZ TAB ---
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

  const verb = verbData.find(v => v.verb === selectedVerb) || verbData[0];

  const pronounsList = [
    { key: 'yo', label: 'yo (I)' },
    { key: 'tu', label: 'tú (you informal)' },
    { key: 'el', label: 'él / ella / usted' },
    { key: 'nosotros', label: 'nosotros / nosotras' },
    { key: 'ellos', label: 'ellos / ellas / ustedes' }
  ];

  const handleChartInputChange = (key: string, val: string) => {
    setUserChartInputs(prev => ({ ...prev, [key]: val }));
  };

  const handleCheckChart = (e: React.FormEvent) => {
    e.preventDefault();
    let correctCount = 0;
    pronounsList.forEach(p => {
      const userVal = (userChartInputs[p.key] || '').toLowerCase().trim();
      const expectedVal = (verb.forms as any)[p.key].toLowerCase().trim();
      if (userVal === expectedVal) {
        correctCount++;
      }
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
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Verb Crosses & Chart Quiz</h2>
          <p className="text-xs text-slate-400">Study conjugation charts or test yourself by filling out the chart for each verb.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setChartQuizMode(false); resetChartQuiz(); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${!chartQuizMode ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Study Chart Table
          </button>
          <button
            onClick={() => { setChartQuizMode(true); resetChartQuiz(); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${chartQuizMode ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
          >
            Quiz This Chart
          </button>
        </div>
      </div>

      {/* Verb Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {verbData.map((v) => (
          <button
            key={v.verb}
            onClick={() => { setSelectedVerb(v.verb); resetChartQuiz(); }}
            className={`px-4 py-2 rounded-xl text-sm font-bold capitalize transition ${
              selectedVerb === v.verb
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/30'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            {v.verb} <span className="text-xs font-normal opacity-75">({v.type})</span>
          </button>
        ))}
      </div>

      {!chartQuizMode ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-2xl font-extrabold text-white capitalize flex items-center gap-3">
                Verb Chart: {verb.verb}
                <button
                  onClick={() => speakSpanish(`${verb.verb}, yo ${verb.forms.yo}, tú ${verb.forms.tu}, él ${verb.forms.el}, nosotros ${verb.forms.nosotros}, ellos ${verb.forms.ellos}`)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition text-xs"
                  title="Pronounce all forms"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </h3>
              <p className="text-sm text-indigo-400 font-medium mt-1">{verb.meaning}</p>
            </div>
            <span className="mt-2 md:mt-0 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {verb.type}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ConjugationRow pronoun="yo (I)" form={verb.forms.yo} />
            <ConjugationRow pronoun="tú (you informal)" form={verb.forms.tu} />
            <ConjugationRow pronoun="él / ella / usted" form={verb.forms.el} />
            <ConjugationRow pronoun="nosotros / nosotras" form={verb.forms.nosotros} />
            <ConjugationRow pronoun="ellos / ellas / ustedes" form={verb.forms.ellos} />
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-xl font-bold text-white capitalize">
                Quiz Chart: <span className="text-indigo-400">{verb.verb}</span> ({verb.meaning})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Fill in all 5 pronoun conjugation forms (capitalization is accepted).</p>
            </div>
            {chartChecked && (
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold border ${chartScore === 5 ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/40' : 'bg-amber-950/40 text-amber-400 border-amber-500/40'}`}>
                Score: {chartScore} / 5 {chartScore === 5 ? '🎉 Perfect!' : ''}
              </span>
            )}
          </div>

          <form onSubmit={handleCheckChart} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pronounsList.map((p) => {
                const userVal = userChartInputs[p.key] || '';
                const expectedVal = (verb.forms as any)[p.key];
                const isCorrect = chartChecked && userVal.toLowerCase().trim() === expectedVal.toLowerCase();

                return (
                  <div key={p.key} className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
                    <label className="text-xs text-slate-400 mb-1.5 font-medium">{p.label}</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="conjugation..."
                        value={userVal}
                        onChange={(e) => handleChartInputChange(p.key, e.target.value)}
                        disabled={chartChecked}
                        className={`w-full px-3 py-2 rounded-lg bg-slate-900 border text-sm text-white focus:outline-none transition ${
                          chartChecked
                            ? isCorrect ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300' : 'border-rose-500 bg-rose-950/20 text-rose-300'
                            : 'border-slate-700 focus:border-indigo-500'
                        }`}
                      />
                      {chartChecked && (
                        <div className="absolute right-3 top-2.5">
                          {isCorrect ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <XCircle className="w-5 h-5 text-rose-400" />}
                        </div>
                      )}
                    </div>
                    {chartChecked && !isCorrect && (
                      <span className="text-[11px] text-emerald-400 mt-1">Correct: {expectedVal}</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 pt-2">
              {!chartChecked ? (
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/30"
                >
                  Check Chart Answers
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetChartQuiz}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Try Again
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ConjugationRow({ pronoun, form }: { pronoun: string; form: string }) {
  return (
    <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between">
      <span className="text-xs text-slate-400">{pronoun}</span>
      <span className="text-base font-extrabold text-indigo-300">{form}</span>
    </div>
  );
}

// --- GRAMMAR TAB ---
function GrammarTab({ currentChapter }: { currentChapter: 'chapter4' | 'chapter5' }) {
  const isCh4 = currentChapter === 'chapter4';

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white">{isCh4 ? 'Chapter 4 Grammar Focus' : 'Chapter 5 Grammar Focus'}</h2>
        <p className="text-xs text-slate-400">
          {isCh4 ? 'Tener que vs Hay que, telling time & Telehistorias.' : 'Interrogative words, contractions (al, del), and locations.'}
        </p>
      </div>

      {isCh4 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-400 font-bold">VS</div>
              <h3 className="text-lg font-bold text-white">Tener que vs. Hay que</h3>
            </div>
            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-indigo-400 text-sm block mb-1">1. Tener que + [infinitive]</strong>
                <p>Used for a <em>specific person</em> having to do something.</p>
                <p className="text-slate-400 mt-1 italic">Example: Yo <strong>tengo que</strong> estudiar.</p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-emerald-400 text-sm block mb-1">2. Hay que + [infinitive]</strong>
                <p>Used impersonally for general rules (one must).</p>
                <p className="text-slate-400 mt-1 italic">Example: <strong>Hay que</strong> tomar apuntes.</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-400 font-bold">📚</div>
              <h3 className="text-lg font-bold text-white">Telehistorias & Key Notes</h3>
            </div>
            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-rose-400 text-sm block mb-1">Telehistorias (Pages 89, 94, 99)</strong>
                <p>Review conversations involving class schedules and teacher interactions.</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold">?</div>
              <h3 className="text-lg font-bold text-white">Interrogative Words (Preguntas)</h3>
            </div>
            <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Qué? / que</span><span className="text-indigo-400 font-semibold">What / that</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Cuándo?</span><span className="text-indigo-400 font-semibold">When</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿(A)dónde?</span><span className="text-indigo-400 font-semibold">(To) Where</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Quién?</span><span className="text-indigo-400 font-semibold">Who</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Cómo?</span><span className="text-indigo-400 font-semibold">How</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Por qué? / Porque</span><span className="text-indigo-400 font-semibold">Why / Because</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Cuál?</span><span className="text-indigo-400 font-semibold">Which</span></div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between"><span>¿Cuántos(as)?</span><span className="text-indigo-400 font-semibold">How many / How much</span></div>
            </div>
          </div>

          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">+</div>
              <h3 className="text-lg font-bold text-white">Contractions: al & del</h3>
            </div>
            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-emerald-400 text-sm block mb-1">1. al (to the)</strong>
                <p>When <span className="text-white font-bold">a</span> is followed by <span className="text-white font-bold">el</span>, they combine into <span className="text-indigo-300 font-bold">al</span>.</p>
                <p className="text-slate-400 mt-1 italic">Example: Voy <strong>al</strong> gimnasio. (I go to the gym.)</p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-indigo-400 text-sm block mb-1">2. del (of / from the)</strong>
                <p>When <span className="text-white font-bold">de</span> is followed by <span className="text-white font-bold">el</span>, they combine into <span className="text-indigo-300 font-bold">del</span>.</p>
                <p className="text-slate-400 mt-1 italic">Example: La oficina <strong>del</strong> director.</p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-rose-400 text-sm block mb-1">3. Nota gramatical (p. 117)</strong>
                <p>Put the conjugated verb before the subject to ask a question.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- QUIZ TAB (2 Quizzes: 25 Easy Vocab & 25 Hard Vocab) ---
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

  const easyCount = quizData.filter(q => q.type === 'easy').length;
  const hardCount = quizData.filter(q => q.type === 'hard').length;

  const startQuiz = (type: 'easy' | 'hard') => {
    const filtered = quizData.filter(q => q.type === type);
    const ordered = shuffleOrder
      ? [...filtered].sort(() => Math.random() - 0.5)
      : filtered;
    setQuizType(type);
    setActiveQuestions(ordered);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setScore(0);
    setMode('active');
  };

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    setSelectedAnswers(prev => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = () => {
    let correctCount = 0;
    activeQuestions.forEach(q => {
      if (selectedAnswers[q.id] === q.correctAnswer) {
        correctCount++;
      }
    });
    setScore(correctCount);
    setMode('results');
  };

  const answeredCount = activeQuestions.filter(q => selectedAnswers[q.id] !== undefined).length;
  const progressPct = activeQuestions.length > 0 ? ((currentIndex + 1) / activeQuestions.length) * 100 : 0;

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">
          {currentChapter === 'chapter4' ? 'Chapter 4 Vocab Quizzes' : 'Chapter 5 Vocab Quizzes'}
        </h2>
        <p className="text-xs text-slate-400">2 Vocab Quizzes: 25 Easy Vocab and 25 Hard Vocab.</p>
      </div>

      {mode === 'select' && (
        <div className="space-y-5 mt-6">
          <div className="flex justify-center">
            <button
              onClick={() => setShuffleOrder(prev => !prev)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                shuffleOrder
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              {shuffleOrder ? 'Randomize Order: ON' : 'Randomize Order: OFF'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div
              onClick={() => startQuiz('easy')}
              className="rounded-3xl bg-slate-900 border border-slate-800 p-7 text-center cursor-pointer hover:border-emerald-500/60 transition shadow-xl group"
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 text-lg font-extrabold flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition">
                {easyCount}
              </div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-emerald-400 mb-1">Quiz 1</div>
              <h3 className="text-xl font-bold text-white mb-2">25 Easy Vocab</h3>
              <p className="text-xs text-slate-400 mb-5 leading-relaxed">
                Core chapter vocabulary recognition — classroom items, subjects, feelings, months, days, and key verbs.
              </p>
              <span className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs shadow-md shadow-emerald-600/30">
                Start Easy Vocab Quiz
              </span>
            </div>

            <div
              onClick={() => startQuiz('hard')}
              className="rounded-3xl bg-slate-900 border border-slate-800 p-7 text-center cursor-pointer hover:border-rose-500/60 transition shadow-xl group"
            >
              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 text-lg font-extrabold flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition">
                {hardCount}
              </div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-rose-400 mb-1">Quiz 2</div>
              <h3 className="text-xl font-bold text-white mb-2">25 Hard Vocab</h3>
              <p className="text-xs text-slate-400 mb-5 leading-relaxed">
                English-to-Spanish recall, location prepositions, multi-word phrases, tricky pairs, and irregular plurals.
              </p>
              <span className="inline-block px-5 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-xs shadow-md shadow-rose-600/30">
                Start Hard Vocab Quiz
              </span>
            </div>
          </div>
        </div>
      )}

      {mode === 'active' && activeQuestions.length > 0 && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
          <div className="space-y-3 pb-4 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-400">
                Question {currentIndex + 1} of {activeQuestions.length} ({answeredCount} answered)
              </span>
              <span className={`text-xs px-2.5 py-1 rounded-full capitalize border font-semibold ${
                quizType === 'easy'
                  ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-950/50 text-rose-300 border-rose-500/30'
              }`}>
                {quizType === 'easy' ? '25 Easy Vocab' : '25 Hard Vocab'}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${quizType === 'easy' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white mb-4">
              {activeQuestions[currentIndex].question}
            </h3>
            <div className="space-y-3">
              {activeQuestions[currentIndex].options.map((opt, idx) => {
                const isSelected = selectedAnswers[activeQuestions[currentIndex].id] === idx;
                return (
                  <div
                    key={idx}
                    onClick={() => handleSelectOption(activeQuestions[currentIndex].id, idx)}
                    className={`p-4 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-950/40 text-white font-medium'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${isSelected ? 'border-indigo-400 bg-indigo-600 text-white' : 'border-slate-700 text-slate-500'}`}>
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <span>{opt}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-200 transition"
            >
              Previous
            </button>
            <button
              onClick={() => setMode('select')}
              className="text-xs text-slate-500 hover:text-slate-300 transition"
            >
              Exit Quiz
            </button>
            {currentIndex < activeQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex(prev => prev + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition shadow-md shadow-indigo-600/30"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                className="px-6 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-xs font-semibold text-white transition shadow-md shadow-emerald-600/30 flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Submit Quiz
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'results' && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center mx-auto shadow-xl">
            <Award className="w-10 h-10 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">
              {quizType === 'easy' ? 'Easy Vocab Quiz Complete!' : 'Hard Vocab Quiz Complete!'}
            </h3>
            <p className="text-sm text-slate-400">
              You scored <span className="text-indigo-400 font-bold">{score}</span> out of <span className="text-white font-bold">{activeQuestions.length}</span> ({Math.round((score / activeQuestions.length) * 100)}%)
            </p>
          </div>
          <div className="text-left space-y-4 max-h-96 overflow-y-auto pr-2">
            <h4 className="font-bold text-white text-sm">Question Review & Explanations:</h4>
            {activeQuestions.map((q, i) => {
              const userAns = selectedAnswers[q.id];
              const isCorrect = userAns === q.correctAnswer;
              return (
                <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-rose-500/40 bg-rose-950/10'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                    <span className="text-xs font-bold text-white">Q{i + 1}: {q.question}</span>
                  </div>
                  <p className="text-xs text-slate-300 ml-6">
                    Your answer: <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>{userAns !== undefined ? q.options[userAns] : 'None'}</span>
                    {!isCorrect && <span className="block text-emerald-400 mt-1">Correct answer: {q.options[q.correctAnswer]}</span>}
                  </p>
                  <p className="text-[11px] text-slate-400 ml-6 mt-1 italic">Explanation: {q.explanation}</p>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => startQuiz(quizType)}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Retake This Quiz
            </button>
            <button
              onClick={() => setMode('select')}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
            >
              Choose Other Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- RANDOM WORDS TAB (Notebook Regular Verbs + Ir) ---
function RandomWordsTab() {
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
    s
      .toLowerCase()
      .trim()
      .replace(/\(going\)/g, '')
      .replace(/\s+/g, ' ')
      .replace(/ñ/g, 'n');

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
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Random Words Test (Notebook Verbs)</h2>
          <p className="text-xs text-slate-400">
            Practice and test yourself in random order on the Regular Verbs ("Know") &amp; Ir list from your notes.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('test')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'test' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Random Words Test
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'list' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Notebook Word List ({NOTEBOOK_RANDOM_WORDS.length})
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
            <h3 className="text-lg font-bold text-white">Regular Verbs ("Know") + Ir</h3>
            <span className="text-xs px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">
              {NOTEBOOK_RANDOM_WORDS.length} Words
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NOTEBOOK_RANDOM_WORDS.map((word) => (
              <div
                key={word.id}
                onClick={() => speakSpanish(word.spanish)}
                className="bg-slate-950 border border-slate-800 hover:border-indigo-500/50 rounded-xl p-4 flex items-center justify-between cursor-pointer transition group"
              >
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-indigo-300 transition">
                    {word.english} <span className="text-slate-500 font-normal mx-1">→</span>{' '}
                    <span className="text-cyan-400">{word.spanish}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{word.note}</div>
                </div>
                <button
                  type="button"
                  className="p-2 rounded-lg bg-slate-800 group-hover:bg-indigo-600 text-slate-300 group-hover:text-white transition"
                  title="Pronounce"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">Random Words Round Complete!</h3>
            <p className="text-sm text-slate-400">
              You got <span className="text-cyan-400 font-bold">{score.correct}</span> out of{' '}
              <span className="text-white font-bold">{score.total}</span> ({Math.round((score.correct / Math.max(1, score.total)) * 100)}%)
            </p>
          </div>
          <button
            onClick={() => startNewRound()}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
          >
            <Shuffle className="w-4 h-4" /> Shuffle &amp; Test Again
          </button>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-4 max-w-2xl mx-auto">
            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setDirection('en-es'); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    direction === 'en-es' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  English → Spanish
                </button>
                <button
                  onClick={() => { setDirection('es-en'); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    direction === 'es-en' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Spanish → English
                </button>
                <button
                  onClick={() => { setDirection('mixed'); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    direction === 'mixed' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Mixed
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setAnswerFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    answerFormat === 'choice' ? 'bg-cyan-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Multiple Choice
                </button>
                <button
                  onClick={() => { setAnswerFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    answerFormat === 'type' ? 'bg-cyan-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Type Word
                </button>
              </div>
            </div>

            {/* Test Card */}
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-cyan-400 border border-slate-700">
                  Word {index + 1} of {deck.length} • Score: {score.correct}/{score.total}
                </span>
                <button
                  onClick={() => startNewRound()}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Reshuffle
                </button>
              </div>

              <div className="text-center py-2">
                <span className="text-[11px] uppercase tracking-widest font-semibold text-slate-500">
                  {currentCard.askSpanish ? 'Translate to Spanish' : 'Translate to English'}
                </span>
                <div className="text-4xl font-black text-white my-3">
                  {currentCard.askSpanish ? currentCard.item.english : currentCard.item.spanish}
                </div>
                {!currentCard.askSpanish && (
                  <button
                    type="button"
                    onClick={() => speakSpanish(currentCard.item.spanish)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-xs text-slate-300 hover:text-white transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen
                  </button>
                )}
              </div>

              {answerFormat === 'choice' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentCard.options.map((opt) => {
                    const expected = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
                    const isSelected = selectedChoice === opt;
                    const isCorrectOpt = opt === expected;

                    let cardStyle = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-indigo-500/60';
                    if (feedback !== null) {
                      if (isCorrectOpt) {
                        cardStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold';
                      } else if (isSelected) {
                        cardStyle = 'border-rose-500 bg-rose-950/30 text-rose-300';
                      } else {
                        cardStyle = 'border-slate-800/60 bg-slate-950/50 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={feedback !== null}
                        onClick={() => handleChoiceSelect(opt)}
                        className={`p-4 rounded-xl border text-center text-sm font-semibold transition ${cardStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={checkTypedAnswer} className="space-y-4">
                  <input
                    type="text"
                    placeholder={currentCard.askSpanish ? 'Type Spanish verb...' : 'Type English meaning...'}
                    value={typedGuess}
                    onChange={(e) => setTypedGuess(e.target.value)}
                    disabled={feedback !== null}
                    className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-center text-lg font-medium text-white focus:outline-none transition ${
                      feedback === 'correct'
                        ? 'border-emerald-500 bg-emerald-950/20'
                        : feedback === 'incorrect'
                        ? 'border-rose-500 bg-rose-950/20'
                        : 'border-slate-700 focus:border-indigo-500'
                    }`}
                    autoFocus
                  />
                  {feedback === null && (
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/30"
                    >
                      Check Answer
                    </button>
                  )}
                </form>
              )}

              {feedback !== null && (
                <div className="space-y-4 pt-2 border-t border-slate-800">
                  <div className={`flex items-center justify-center gap-2 text-sm font-semibold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {feedback === 'correct' ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" /> ¡Correcto! {currentCard.item.english} = {currentCard.item.spanish}
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5" /> Answer: <span className="text-white">{currentCard.item.english} = {currentCard.item.spanish}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextWord}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:opacity-90 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg"
                  >
                    {index + 1 >= deck.length ? 'Finish Round' : 'Next Random Word'} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}

// --- DAYS & MONTHS TAB ---
function DaysMonthsTab() {
  const [testType, setTestType] = useState<'days' | 'months' | 'both'>('both');
  const [viewMode, setViewMode] = useState<'test' | 'study'>('test');
  const [answerFormat, setAnswerFormat] = useState<'choice' | 'type'>('choice');
  const [direction, setDirection] = useState<'en-es' | 'es-en' | 'mixed'>('en-es');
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

  const buildDeck = (type: 'days' | 'months' | 'both', dir: 'en-es' | 'es-en' | 'mixed') => {
    const pool = getSourcePool(type);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.map((item) => {
      const askSpanish = dir === 'en-es' ? true : dir === 'es-en' ? false : Math.random() < 0.5;
      const correctStr = askSpanish ? item.spanish : item.english;
      const distractors = pool
        .filter((other) => other.id !== item.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((other) => (askSpanish ? other.spanish : other.english));
      const options = [correctStr, ...distractors].sort(() => Math.random() - 0.5);
      return { item, askSpanish, options };
    });
  };

  const startNewRound = (type: 'days' | 'months' | 'both' = testType, dir: 'en-es' | 'es-en' | 'mixed' = direction) => {
    setDeck(buildDeck(type, dir));
    setIndex(0);
    setTypedGuess('');
    setSelectedChoice(null);
    setFeedback(null);
    setScore({ correct: 0, total: 0 });
    setRoundFinished(false);
  };

  useEffect(() => {
    startNewRound(testType, direction);
  }, [testType, direction]);

  const currentCard = deck[index];

  const normalizeText = (s: string) =>
    s.toLowerCase().trim().replace(/\s+/g, ' ').replace(/ñ/g, 'n').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o');

  const checkTypedAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || feedback !== null) return;

    const expectedRaw = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
    const userClean = normalizeText(typedGuess);
    const expectedClean = normalizeText(expectedRaw);

    const acceptedMatches = [expectedClean];
    if (!currentCard.askSpanish) {
      acceptedMatches.push(expectedClean);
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
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Days of the Week &amp; Months of the Year</h2>
          <p className="text-xs text-slate-400">
            Study and test on Spanish days (lunes, martes...) and months (enero, febrero...).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('test')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'test' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Test Mode
          </button>
          <button
            onClick={() => setViewMode('study')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'study' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Study Reference Lists
          </button>
        </div>
      </div>

      {viewMode === 'study' ? (
        <div className="space-y-6">
          {/* Days of Week */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-400" /> Days of the Week (Días de la semana)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {DAYS_OF_WEEK.map((d) => (
                <div
                  key={d.id}
                  onClick={() => speakSpanish(d.spanish)}
                  className="bg-slate-950 border border-slate-800 hover:border-indigo-500 rounded-xl p-3 flex items-center justify-between cursor-pointer transition group"
                >
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-indigo-300 capitalize">{d.spanish}</div>
                    <div className="text-xs text-slate-400">{d.english}</div>
                  </div>
                  <Volume2 className="w-4 h-4 text-slate-500 group-hover:text-indigo-400" />
                </div>
              ))}
            </div>
          </div>

          {/* Months of Year */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-400" /> Months of the Year (Meses del año)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {MONTHS_OF_YEAR.map((m) => (
                <div
                  key={m.id}
                  onClick={() => speakSpanish(m.spanish)}
                  className="bg-slate-950 border border-slate-800 hover:border-emerald-500 rounded-xl p-3 flex items-center justify-between cursor-pointer transition group"
                >
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-emerald-300 capitalize">{m.spanish}</div>
                    <div className="text-xs text-slate-400">{m.english}</div>
                  </div>
                  <Volume2 className="w-4 h-4 text-slate-500 group-hover:text-emerald-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">Test Round Complete!</h3>
            <p className="text-sm text-slate-400">
              Score: <span className="text-indigo-400 font-bold">{score.correct}</span> /{' '}
              <span className="text-white font-bold">{score.total}</span> ({Math.round((score.correct / Math.max(1, score.total)) * 100)}%)
            </p>
          </div>
          <button
            onClick={() => startNewRound(testType, direction)}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
          >
            <Shuffle className="w-4 h-4" /> Test Again
          </button>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-4 max-w-2xl mx-auto">
            {/* Options Bar: Category & Format & Direction */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setTestType('days')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    testType === 'days' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Days Only (7)
                </button>
                <button
                  onClick={() => setTestType('months')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    testType === 'months' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Months Only (12)
                </button>
                <button
                  onClick={() => setTestType('both')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    testType === 'both' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Both (19)
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setAnswerFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    answerFormat === 'choice' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Multiple Choice
                </button>
                <button
                  onClick={() => { setAnswerFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    answerFormat === 'type' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Type Word
                </button>
              </div>
            </div>

            {/* Test Card */}
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-emerald-400 border border-slate-700">
                  {currentCard.item.type === 'day' ? 'Day of Week' : 'Month of Year'} • {index + 1} of {deck.length} • Score: {score.correct}/{score.total}
                </span>
                <button
                  onClick={() => startNewRound(testType, direction)}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Restart
                </button>
              </div>

              <div className="text-center py-2">
                <span className="text-[11px] uppercase tracking-widest font-semibold text-slate-500">
                  {currentCard.askSpanish ? 'Translate to Spanish' : 'Translate to English'}
                </span>
                <div className="text-4xl font-black text-white my-3 capitalize">
                  {currentCard.askSpanish ? currentCard.item.english : currentCard.item.spanish}
                </div>
                {!currentCard.askSpanish && (
                  <button
                    type="button"
                    onClick={() => speakSpanish(currentCard.item.spanish)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-xs text-slate-300 hover:text-white transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen
                  </button>
                )}
              </div>

              {answerFormat === 'choice' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentCard.options.map((opt) => {
                    const expected = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
                    const isSelected = selectedChoice === opt;
                    const isCorrectOpt = opt === expected;

                    let cardStyle = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-emerald-500/60 capitalize';
                    if (feedback !== null) {
                      if (isCorrectOpt) {
                        cardStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold capitalize';
                      } else if (isSelected) {
                        cardStyle = 'border-rose-500 bg-rose-950/30 text-rose-300 capitalize';
                      } else {
                        cardStyle = 'border-slate-800/60 bg-slate-950/50 text-slate-500 capitalize';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={feedback !== null}
                        onClick={() => handleChoiceSelect(opt)}
                        className={`p-4 rounded-xl border text-center text-sm font-semibold transition ${cardStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={checkTypedAnswer} className="space-y-4">
                  <input
                    type="text"
                    placeholder={currentCard.askSpanish ? 'Type Spanish (e.g. lunes)...' : 'Type English (e.g. Monday)...'}
                    value={typedGuess}
                    onChange={(e) => setTypedGuess(e.target.value)}
                    disabled={feedback !== null}
                    className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-center text-lg font-medium text-white focus:outline-none transition ${
                      feedback === 'correct'
                        ? 'border-emerald-500 bg-emerald-950/20'
                        : feedback === 'incorrect'
                        ? 'border-rose-500 bg-rose-950/20'
                        : 'border-slate-700 focus:border-indigo-500'
                    }`}
                    autoFocus
                  />
                  {feedback === null && (
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition shadow-lg shadow-emerald-600/30"
                    >
                      Check Answer
                    </button>
                  )}
                </form>
              )}

              {feedback !== null && (
                <div className="space-y-4 pt-2 border-t border-slate-800">
                  <div className={`flex items-center justify-center gap-2 text-sm font-semibold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {feedback === 'correct' ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" /> ¡Correcto! {currentCard.item.english} = <span className="capitalize">{currentCard.item.spanish}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5" /> Answer: <span className="text-white capitalize">{currentCard.item.english} = {currentCard.item.spanish}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextWord}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:opacity-90 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg"
                  >
                    {index + 1 >= deck.length ? 'Finish Round' : 'Next Item'} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}

// --- CUSTOM VOCAB QUIZ MAKER TAB ---
function CustomVocabQuizTab() {
  const [selectedChapter, setSelectedChapter] = useState<'all' | 'chapter4' | 'chapter5'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [direction, setDirection] = useState<'en-es' | 'es-en' | 'mixed'>('en-es');
  
  const [quizState, setQuizState] = useState<'config' | 'active' | 'results'>('config');
  const [questions, setQuestions] = useState<Array<{ id: string; question: string; options: string[]; correctAnswer: number; explanation: string }>>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number>(0);

  const allVocab = [
    ...CHAPTER_4_VOCAB.map(v => ({ ...v, chapter: 'Chapter 4' })),
    ...CHAPTER_5_VOCAB.map(v => ({ ...v, chapter: 'Chapter 5' }))
  ];

  const availableCategories = ['All', ...Array.from(new Set(allVocab.map(v => v.category)))];

  const startCustomQuiz = () => {
    let pool = allVocab;
    if (selectedChapter === 'chapter4') pool = pool.filter(v => v.chapter === 'Chapter 4');
    if (selectedChapter === 'chapter5') pool = pool.filter(v => v.chapter === 'Chapter 5');
    if (selectedCategory !== 'All') pool = pool.filter(v => v.category === selectedCategory);

    const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
    const sliceCount = questionCount === -1 ? shuffledPool.length : Math.min(questionCount, shuffledPool.length);
    const selectedItems = shuffledPool.slice(0, Math.max(5, sliceCount));

    const generated = selectedItems.map((item, idx) => {
      const askSpanish = direction === 'en-es' ? true : direction === 'es-en' ? false : Math.random() < 0.5;
      const qText = askSpanish ? `What is the Spanish for "${item.english}"?` : `What does "${item.spanish}" mean in English?`;
      const correctOpt = askSpanish ? item.spanish : item.english;

      const distractors = allVocab
        .filter(v => v.id !== item.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(v => askSpanish ? v.spanish : v.english);

      const options = [correctOpt, ...distractors].sort(() => Math.random() - 0.5);
      const correctAnswer = options.indexOf(correctOpt);

      return {
        id: item.id + '-' + idx,
        question: qText,
        options,
        correctAnswer,
        explanation: `${item.spanish} means ${item.english} (${item.category}).`
      };
    });

    setQuestions(generated);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setScore(0);
    setQuizState('active');
  };

  const handleSubmitQuiz = () => {
    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) correctCount++;
    });
    setScore(correctCount);
    setQuizState('results');
  };

  const progressPct = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;
  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Custom Vocabulary Quiz Maker</h2>
        <p className="text-xs text-slate-400">Tailor your vocab quiz by chapter, category, direction, and question count.</p>
      </div>

      {quizState === 'config' && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-xl space-y-6">
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">1. Select Chapter Scope:</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { key: 'all', label: 'All Chapters' },
                  { key: 'chapter4', label: 'Chapter 4' },
                  { key: 'chapter5', label: 'Chapter 5' }
                ].map(c => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setSelectedChapter(c.key as any)}
                    className={`py-3 rounded-xl border text-xs font-semibold transition ${
                      selectedChapter === c.key ? 'bg-indigo-600 border-indigo-500 text-white shadow' : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">2. Select Vocab Category:</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {availableCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">3. Question Count:</label>
                <div className="grid grid-cols-4 gap-2">
                  {[10, 20, 30, -1].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setQuestionCount(n)}
                      className={`py-2 rounded-xl border text-xs font-semibold transition ${
                        questionCount === n ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {n === -1 ? 'All' : n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">4. Translation Direction:</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'en-es', label: 'EN → ES' },
                    { key: 'es-en', label: 'ES → EN' },
                    { key: 'mixed', label: 'Mixed' }
                  ].map(d => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setDirection(d.key as any)}
                      className={`py-2 rounded-xl border text-xs font-semibold transition ${
                        direction === d.key ? 'bg-purple-600 border-purple-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={startCustomQuiz}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-rose-600 hover:opacity-90 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> Start Custom Vocab Quiz
          </button>
        </div>
      )}

      {quizState === 'active' && questions.length > 0 && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
          <div className="space-y-3 pb-4 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-400">
                Question {currentIndex + 1} of {questions.length} ({answeredCount} answered)
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
                Custom Vocab Quiz
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white mb-4">{questions[currentIndex].question}</h3>
            <div className="space-y-3">
              {questions[currentIndex].options.map((opt, idx) => {
                const isSelected = selectedAnswers[currentIndex] === idx;
                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedAnswers(prev => ({ ...prev, [currentIndex]: idx }))}
                    className={`p-4 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                      isSelected ? 'border-indigo-500 bg-indigo-950/40 text-white font-medium' : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${isSelected ? 'border-indigo-400 bg-indigo-600 text-white' : 'border-slate-700 text-slate-500'}`}>
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <span>{opt}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-200 transition"
            >
              Previous
            </button>
            <button
              onClick={() => setQuizState('config')}
              className="text-xs text-slate-500 hover:text-slate-300 transition"
            >
              Configure New Quiz
            </button>
            {currentIndex < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex(prev => prev + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition shadow-md shadow-indigo-600/30"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                className="px-6 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-xs font-semibold text-white transition shadow-md shadow-emerald-600/30 flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Submit Quiz
              </button>
            )}
          </div>
        </div>
      )}

      {quizState === 'results' && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center mx-auto shadow-xl">
            <Award className="w-10 h-10 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">Custom Quiz Complete!</h3>
            <p className="text-sm text-slate-400">
              You scored <span className="text-indigo-400 font-bold">{score}</span> out of <span className="text-white font-bold">{questions.length}</span> ({Math.round((score / questions.length) * 100)}%)
            </p>
          </div>
          <div className="text-left space-y-4 max-h-96 overflow-y-auto pr-2">
            <h4 className="font-bold text-white text-sm">Review Answers:</h4>
            {questions.map((q, i) => {
              const userAns = selectedAnswers[i];
              const isCorrect = userAns === q.correctAnswer;
              return (
                <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-rose-500/40 bg-rose-950/10'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                    <span className="text-xs font-bold text-white">Q{i + 1}: {q.question}</span>
                  </div>
                  <p className="text-xs text-slate-300 ml-6">
                    Your answer: <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>{userAns !== undefined ? q.options[userAns] : 'None'}</span>
                    {!isCorrect && <span className="block text-emerald-400 mt-1">Correct answer: {q.options[q.correctAnswer]}</span>}
                  </p>
                  <p className="text-[11px] text-slate-400 ml-6 mt-1 italic">{q.explanation}</p>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => startCustomQuiz()}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Retake With Same Settings
            </button>
            <button
              onClick={() => setQuizState('config')}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
            >
              Change Quiz Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- MEGA EXAM TAB (Massive Everything Exam with Sections & Fullscreen Lockdown) ---
function MegaExamTab() {
  const [examState, setExamState] = useState<'intro' | 'active' | 'results'>('intro');
  const [examQuestions, setExamQuestions] = useState<Array<{ id: string; sectionTitle: string; question: string; options: string[]; correctAnswer: number; explanation: string }>>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number>(0);

  const generateMegaExam = () => {
    const list: Array<{ id: string; sectionTitle: string; question: string; options: string[]; correctAnswer: number; explanation: string }> = [];

    // SECTION 1: Chapter 5 Vocabulary Matching (EVERY single Ch5 vocab item)
    const ch5Vocab = [...CHAPTER_5_VOCAB].sort(() => Math.random() - 0.5);
    ch5Vocab.forEach((v, idx) => {
      const askSpanish = Math.random() < 0.5;
      const correctOpt = askSpanish ? v.spanish : v.english;
      const distractors = CHAPTER_5_VOCAB
        .filter(x => x.id !== v.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => askSpanish ? x.spanish : x.english);
      const options = [correctOpt, ...distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec1-' + idx,
        sectionTitle: 'Section 1: Chapter 5 Vocabulary Matching',
        question: askSpanish ? `[Matching] What is the Spanish translation for "${v.english}"?` : `[Matching] What does "${v.spanish}" mean in English?`,
        options,
        correctAnswer: options.indexOf(correctOpt),
        explanation: `${v.spanish} means ${v.english} (${v.category}).`
      });
    });

    // SECTION 2: Chapter 5 Verb Charts (Fill-in-the-Blank) (Every Ch5 verb x every pronoun)
    const ch5Verbs = [...CHAPTER_5_VERBS];
    const pronouns = ['yo', 'tu', 'el', 'nosotros', 'ellos'] as const;
    let verbIdx = 0;
    ch5Verbs.forEach((v) => {
      pronouns.forEach((p) => {
        const correctForm = v.forms[p];
        const distractors = ch5Verbs
          .flatMap(other => Object.values(other.forms))
          .filter(f => f !== correctForm)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const options = [correctForm, ...distractors].sort(() => Math.random() - 0.5);
        list.push({
          id: 'sec2-' + verbIdx++,
          sectionTitle: 'Section 2: Chapter 5 Verb Charts (All Conjugations)',
          question: `[Chart Fill-in] Chapter 5 Verb "${v.verb}" (${v.meaning}) for pronoun "${p}": ___`,
          options,
          correctAnswer: options.indexOf(correctForm),
          explanation: `For Chapter 5 verb "${v.verb}", the "${p}" form is "${correctForm}".`
        });
      });
    });

    // SECTION 3: Chapter 5 Grammar (Fill-in-the-Blank)
    const grammarQuestions = [
      {
        q: '[Grammar Fill-in] Yo ___ que estudiar para el examen.',
        correct: 'tengo',
        distractors: ['hay', 'es', 'voy'],
        exp: 'Specific person obligation uses "tener que" -> tengo que.'
      },
      {
        q: '[Grammar Fill-in] ___ que tomar apuntes en clase.',
        correct: 'Hay',
        distractors: ['Tengo', 'Estoy', 'Voy'],
        exp: 'Impersonal obligation uses "hay que".'
      },
      {
        q: '[Grammar Fill-in] Voy ___ gimnasio con mis amigos.',
        correct: 'al',
        distractors: ['del', 'a la', 'en el'],
        exp: 'Preposition "a" + "el" combine into "al".'
      },
      {
        q: '[Grammar Fill-in] El cuaderno es ___ profesor.',
        correct: 'del',
        distractors: ['al', 'de la', 'en el'],
        exp: 'Preposition "de" + "el" combine into "del".'
      },
      {
        q: '[Grammar Fill-in] ¿___ vas? Voy a la biblioteca.',
        correct: '¿Adónde?',
        distractors: ['¿Cuándo?', '¿Quién?', '¿Qué?'],
        exp: 'Asking destination uses "¿Adónde?".'
      },
      {
        q: '[Grammar Fill-in] ¿___ es la clase de español? Es a las diez.',
        correct: '¿Cuándo?',
        distractors: ['¿Dónde?', '¿Quién?', '¿Cómo?'],
        exp: 'Asking time/when uses "¿Cuándo?".'
      }
    ];
    grammarQuestions.forEach((g, idx) => {
      const options = [g.correct, ...g.distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec3-' + idx,
        sectionTitle: 'Section 3: Chapter 5 Grammar (Fill-in-the-Blank)',
        question: g.q,
        options,
        correctAnswer: options.indexOf(g.correct),
        explanation: g.exp
      });
    });

    // SECTION 4: Random Words (Notebook Verbs) (EVERY notebook word)
    NOTEBOOK_RANDOM_WORDS.forEach((w, idx) => {
      const askSpanish = Math.random() < 0.5;
      const correctOpt = askSpanish ? w.spanish : w.english;
      const distractors = NOTEBOOK_RANDOM_WORDS
        .filter(x => x.id !== w.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => askSpanish ? x.spanish : x.english);
      const options = [correctOpt, ...distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec4-' + idx,
        sectionTitle: 'Section 4: Random Words (Notebook Verbs - All)',
        question: askSpanish ? `[Random Words] Notebook verb "${w.english}" in Spanish:` : `[Random Words] Notebook verb "${w.spanish}" in English:`,
        options,
        correctAnswer: options.indexOf(correctOpt),
        explanation: `[Notebook] ${w.english} = ${w.spanish}. (${w.note})`
      });
    });

    // SECTION 5: Days of the Week & Months of the Year (EVERY day & month)
    const allDaysMonths = [...DAYS_OF_WEEK, ...MONTHS_OF_YEAR];
    allDaysMonths.forEach((item, idx) => {
      const askSpanish = Math.random() < 0.5;
      const correctOpt = askSpanish ? item.spanish : item.english;
      const distractors = allDaysMonths
        .filter(x => x.id !== item.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => askSpanish ? x.spanish : x.english);
      const options = [correctOpt, ...distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec5-' + idx,
        sectionTitle: 'Section 5: Days & Months (All)',
        question: askSpanish ? `[Calendar] Spanish word for "${item.english}":` : `[Calendar] English meaning of "${item.spanish}":`,
        options,
        correctAnswer: options.indexOf(correctOpt),
        explanation: `${item.spanish} is ${item.english}.`
      });
    });

    // SECTION 6: Numbers & Clocks (3 questions)
    const sampleNums = [28, 45, 83];
    sampleNums.forEach((n, idx) => {
      const correctWord = numberToSpanish(n);
      const distractors = [numberToSpanish(n + 2), numberToSpanish(Math.max(1, n - 3)), numberToSpanish(n + 4)].sort(() => Math.random() - 0.5);
      const options = [correctWord, ...distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec6-' + idx,
        sectionTitle: 'Section 6: Numbers & Clocks',
        question: `[Numbers & Clocks] How do you spell the number ${n} in Spanish?`,
        options,
        correctAnswer: options.indexOf(correctWord),
        explanation: `${n} is spelled "${correctWord}".`
      });
    });

    setExamQuestions(list);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setScore(0);
    setExamState('active');
  };

  const handleSubmitExam = () => {
    let correctCount = 0;
    examQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) correctCount++;
    });
    setScore(correctCount);
    setExamState('results');
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPct = examQuestions.length > 0 ? ((currentIndex + 1) / examQuestions.length) * 100 : 0;

  return (
    <>
      {/* If active, render Full Screen Lockdown Overlay */}
      {examState === 'active' && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-y-auto p-4 lg:p-12 animate-fadeIn">
          <div className="max-w-4xl w-full mx-auto space-y-6 my-auto">
            <div className="bg-rose-950/60 border border-rose-500/40 p-4 rounded-2xl flex items-center justify-between text-xs text-rose-300 font-semibold shadow-xl">
              <span>🔒 Full Screen Exam Lockdown Active — Complete all questions to submit (1 point per question).</span>
              <span>Question {currentIndex + 1} of {examQuestions.length}</span>
            </div>

            <div className="rounded-3xl bg-slate-900 border-2 border-indigo-500/50 p-8 shadow-2xl space-y-6">
              <div className="space-y-3 pb-4 border-b border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold uppercase tracking-wider">
                    {examQuestions[currentIndex].sectionTitle}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {answeredCount} of {examQuestions.length} answered
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-rose-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-6 leading-relaxed">{examQuestions[currentIndex].question}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {examQuestions[currentIndex].options.map((opt, idx) => {
                    const isSelected = selectedAnswers[currentIndex] === idx;
                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedAnswers(prev => ({ ...prev, [currentIndex]: idx }))}
                        className={`p-4 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                          isSelected ? 'border-indigo-500 bg-indigo-950/50 text-white font-semibold' : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs ${isSelected ? 'border-indigo-400 bg-indigo-600 text-white' : 'border-slate-700 text-slate-500'}`}>
                          {String.fromCharCode(65 + idx)}
                        </div>
                        <span className="text-sm">{opt}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-800">
                <button
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 transition"
                >
                  Previous
                </button>

                {currentIndex < examQuestions.length - 1 ? (
                  <button
                    onClick={() => setCurrentIndex(prev => prev + 1)}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition shadow-lg shadow-indigo-600/30 flex items-center gap-2"
                  >
                    Next <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitExam}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-sm font-bold text-white transition shadow-xl shadow-emerald-600/30 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" /> Submit &amp; Get Final Score
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Normal View (Intro / Results) */}
      <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white">Chapter 5 Master Exam (All Content)</h2>
          <p className="text-xs text-slate-400">Covers 100% of Chapter 5 (Vocab Matching, Verb Chart Fill-ins, Grammar, Random Words, Days &amp; Months — No Chapter 4, numbers, or clocks)!</p>
        </div>

        {examState === 'intro' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-rose-600 via-purple-600 to-indigo-600 flex items-center justify-center mx-auto shadow-xl">
              <GraduationCap className="w-10 h-10 text-white" />
            </div>
            <div className="max-w-md mx-auto space-y-3">
              <h3 className="text-xl font-bold text-white">Chapter 5 Full-Screen Master Exam</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                This exam covers every single Chapter 5 vocabulary term, verb conjugation form, notebook random word, and calendar day/month in 5 distinct sections. Upon starting, it enters **Full-Screen Lockdown Mode** until submission. You receive 1 point per correct question at the very end.
              </p>
            </div>
            <button
              onClick={generateMegaExam}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-purple-600 to-indigo-600 hover:opacity-90 text-white font-extrabold text-sm shadow-xl shadow-rose-600/30 transition"
            >
              Start Full-Screen Chapter 5 Exam
            </button>
          </div>
        )}

        {examState === 'results' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-rose-600 to-indigo-600 flex items-center justify-center mx-auto shadow-xl">
              <Award className="w-10 h-10 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white mb-2">Master Exam Complete!</h3>
              <p className="text-sm text-slate-400">
                Final Score: <span className="text-rose-400 font-extrabold text-xl">{score}</span> / <span className="text-white font-bold">{examQuestions.length}</span> points ({Math.round((score / examQuestions.length) * 100)}%)
              </p>
            </div>
            <div className="text-left space-y-4 max-h-96 overflow-y-auto pr-2">
              <h4 className="font-bold text-white text-sm">Detailed Section Review:</h4>
              {examQuestions.map((q, i) => {
                const userAns = selectedAnswers[i];
                const isCorrect = userAns === q.correctAnswer;
                return (
                  <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-rose-500/40 bg-rose-950/10'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] uppercase font-bold text-indigo-400 px-2 py-0.5 rounded bg-slate-800">{q.sectionTitle}</span>
                      {isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                    </div>
                    <div className="text-xs font-bold text-white mb-1">Q{i + 1}: {q.question}</div>
                    <p className="text-xs text-slate-300 ml-2">
                      Your answer: <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>{userAns !== undefined ? q.options[userAns] : 'None'}</span>
                      {!isCorrect && <span className="block text-emerald-400 mt-0.5">Correct answer: {q.options[q.correctAnswer]}</span>}
                    </p>
                    <p className="text-[11px] text-slate-400 ml-2 mt-1 italic">{q.explanation}</p>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => generateMegaExam()}
                className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Take Another Master Exam
              </button>
              <button
                onClick={() => setExamState('intro')}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
              >
                Exam Home
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// --- INTERROGATIVE WORDS TAB ---
function InterrogativeTab() {
  const [viewMode, setViewMode] = useState<'study' | 'test'>('study');
  const [testFormat, setTestFormat] = useState<'choice' | 'type'>('choice');
  const [direction, setDirection] = useState<'en-es' | 'es-en'>('en-es');
  const [deck, setDeck] = useState<Array<{ item: InterrogativeItem; askSpanish: boolean; options: string[] }>>([]);
  const [index, setIndex] = useState<number>(0);
  const [typedGuess, setTypedGuess] = useState<string>('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });
  const [roundFinished, setRoundFinished] = useState<boolean>(false);

  const buildDeck = (dir: 'en-es' | 'es-en') => {
    const pool = [...INTERROGATIVE_WORDS].sort(() => Math.random() - 0.5);
    return pool.map((item) => {
      const askSpanish = dir === 'en-es';
      const correctStr = askSpanish ? item.spanish : item.english;
      const distractors = INTERROGATIVE_WORDS
        .filter((other) => other.id !== item.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((other) => (askSpanish ? other.spanish : other.english));
      const options = [correctStr, ...distractors].sort(() => Math.random() - 0.5);
      return { item, askSpanish, options };
    });
  };

  const startNewRound = (dir: 'en-es' | 'es-en' = direction) => {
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
    s.toLowerCase().trim().replace(/[¿?]/g, '').replace(/\s+/g, ' ').replace(/ñ/g, 'n').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/á/g, 'a');

  const checkTypedAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || feedback !== null) return;

    const expectedRaw = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
    const userClean = normalizeText(typedGuess);
    const expectedClean = normalizeText(expectedRaw);

    const isMatch = expectedClean.includes(userClean) || userClean.includes(expectedClean);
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

  const handleNextCard = () => {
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
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Interrogative Words (Palabras Interrogativas)</h2>
          <p className="text-xs text-slate-400">
            Study and test on question words (*¿Quién?, ¿Qué?, ¿Dónde?, etc.*) with Multiple Choice and Type-it-out fill-in-the-blank modes.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('study')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'study' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Study Reference List
          </button>
          <button
            onClick={() => setViewMode('test')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'test' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Test Mode
          </button>
        </div>
      </div>

      {viewMode === 'study' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INTERROGATIVE_WORDS.map((item) => (
            <div
              key={item.id}
              onClick={() => speakSpanish(item.example)}
              className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 p-5 shadow-lg cursor-pointer transition group space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-white group-hover:text-indigo-300">{item.spanish}</span>
                <Volume2 className="w-4 h-4 text-slate-500 group-hover:text-indigo-400" />
              </div>
              <div className="text-xs font-semibold text-emerald-400">Meaning: {item.english}</div>
              <div className="text-xs text-slate-400 italic bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                Example: "{item.example}"
              </div>
            </div>
          ))}
        </div>
      ) : roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">Quiz Round Complete!</h3>
            <p className="text-sm text-slate-400">
              Score: <span className="text-indigo-400 font-bold">{score.correct}</span> / <span className="text-white font-bold">{score.total}</span> ({Math.round((score.correct / Math.max(1, score.total)) * 100)}%)
            </p>
          </div>
          <button
            onClick={() => startNewRound(direction)}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
          >
            <Shuffle className="w-4 h-4" /> Try Again
          </button>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-4 max-w-2xl mx-auto">
            {/* Options Bar: Test Format & Direction */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setTestFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    testFormat === 'choice' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Multiple Choice
                </button>
                <button
                  onClick={() => { setTestFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    testFormat === 'type' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Fill in the Blank (Type It Out)
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setDirection('en-es')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    direction === 'en-es' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  EN → ES
                </button>
                <button
                  onClick={() => setDirection('es-en')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    direction === 'es-en' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  ES → EN
                </button>
              </div>
            </div>

            {/* Quiz Card */}
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-emerald-400 border border-slate-700">
                  Interrogative Words • {index + 1} of {deck.length} • Score: {score.correct}/{score.total}
                </span>
                <button
                  onClick={() => startNewRound(direction)}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Restart
                </button>
              </div>

              <div className="text-center py-2">
                <span className="text-[11px] uppercase tracking-widest font-semibold text-slate-500">
                  {currentCard.askSpanish ? 'Translate to Spanish' : 'Translate to English'}
                </span>
                <div className="text-3xl font-black text-white my-3">
                  {currentCard.askSpanish ? currentCard.item.english : currentCard.item.spanish}
                </div>
                {currentCard.askSpanish && (
                  <button
                    type="button"
                    onClick={() => speakSpanish(currentCard.item.spanish)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-xs text-slate-300 hover:text-white transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen Pronunciation
                  </button>
                )}
              </div>

              {testFormat === 'choice' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentCard.options.map((opt) => {
                    const expected = currentCard.askSpanish ? currentCard.item.spanish : currentCard.item.english;
                    const isSelected = selectedChoice === opt;
                    const isCorrectOpt = opt === expected;

                    let cardStyle = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-emerald-500/60';
                    if (feedback !== null) {
                      if (isCorrectOpt) {
                        cardStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold';
                      } else if (isSelected) {
                        cardStyle = 'border-rose-500 bg-rose-950/30 text-rose-300';
                      } else {
                        cardStyle = 'border-slate-800/60 bg-slate-950/50 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={feedback !== null}
                        onClick={() => handleChoiceSelect(opt)}
                        className={`p-4 rounded-xl border text-center text-sm font-semibold transition ${cardStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={checkTypedAnswer} className="space-y-4">
                  <input
                    type="text"
                    placeholder={currentCard.askSpanish ? 'Type Spanish (e.g. ¿Quién?)...' : 'Type English (e.g. Who?)...'}
                    value={typedGuess}
                    onChange={(e) => setTypedGuess(e.target.value)}
                    disabled={feedback !== null}
                    className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-center text-lg font-medium text-white focus:outline-none transition ${
                      feedback === 'correct'
                        ? 'border-emerald-500 bg-emerald-950/20'
                        : feedback === 'incorrect'
                        ? 'border-rose-500 bg-rose-950/20'
                        : 'border-slate-700 focus:border-indigo-500'
                    }`}
                    autoFocus
                  />
                  {feedback === null && (
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition shadow-lg shadow-emerald-600/30"
                    >
                      Check Answer
                    </button>
                  )}
                </form>
              )}

              {feedback !== null && (
                <div className="space-y-4 pt-2 border-t border-slate-800">
                  <div className={`flex items-center justify-center gap-2 text-sm font-semibold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {feedback === 'correct' ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" /> ¡Correcto! {currentCard.item.english} = <span className="font-bold">{currentCard.item.spanish}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5" /> Answer: <span className="text-white">{currentCard.item.english} = {currentCard.item.spanish}</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 text-center italic bg-slate-950 p-2 rounded-xl">
                    Example: "{currentCard.item.example}"
                  </div>
                  <button
                    type="button"
                    onClick={handleNextCard}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:opacity-90 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg"
                  >
                    {index + 1 >= deck.length ? 'Finish Round' : 'Next Question'} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}

// --- GRAMMAR QUIZ TAB ---
function GrammarQuizTab() {
  const [testFormat, setTestFormat] = useState<'choice' | 'type'>('choice');
  const [index, setIndex] = useState<number>(0);
  const [typedGuess, setTypedGuess] = useState<string>('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });
  const [roundFinished, setRoundFinished] = useState<boolean>(false);

  const grammarBank = [
    {
      id: 'g1',
      question: 'Fill in the blank: Yo ___ que estudiar para el examen de español.',
      expected: 'tengo',
      options: ['tengo', 'hay', 'es', 'voy'],
      explanation: 'Specific person obligation uses "tener que" -> tengo que.'
    },
    {
      id: 'g2',
      question: 'Fill in the blank: ___ que entregar la tarea mañana.',
      expected: 'Hay',
      options: ['Hay', 'Tengo', 'Estoy', 'Voy'],
      explanation: 'Impersonal obligation uses "hay que" (one must).'
    },
    {
      id: 'g3',
      question: 'Fill in the blank: Voy ___ gimnasio después de las clases.',
      expected: 'al',
      options: ['al', 'del', 'a la', 'en el'],
      explanation: 'Preposition "a" + masculine article "el" combine into contraction "al".'
    },
    {
      id: 'g4',
      question: 'Fill in the blank: Este libro es ___ profesor de español.',
      expected: 'del',
      options: ['del', 'al', 'de la', 'en el'],
      explanation: 'Preposition "de" + masculine article "el" combine into contraction "del".'
    },
    {
      id: 'g5',
      question: 'Which interrogative word means "Where?" (location/position)?',
      expected: '¿Dónde?',
      options: ['¿Dónde?', '¿Cuándo?', '¿Quién?', '¿Cómo?'],
      explanation: '"¿Dónde?" asks for location where something is.'
    },
    {
      id: 'g6',
      question: 'Which interrogative word means "To where?" (movement destination)?',
      expected: '¿Adónde?',
      options: ['¿Adónde?', '¿De dónde?', '¿Dónde?', '¿Qué?'],
      explanation: '"¿Adónde?" asks destination of movement (To where?).'
    },
    {
      id: 'g7',
      question: 'Which interrogative word means "From where?" (origin)?',
      expected: '¿De dónde?',
      options: ['¿De dónde?', '¿Adónde?', '¿Cuándo?', '¿Quién?'],
      explanation: '"¿De dónde?" asks origin (From where?).'
    },
    {
      id: 'g8',
      question: 'Which interrogative word means "When?"',
      expected: '¿Cuándo?',
      options: ['¿Cuándo?', '¿Dónde?', '¿Cómo?', '¿Quién?'],
      explanation: '"¿Cuándo?" means When?'
    },
    {
      id: 'g9',
      question: 'Which interrogative word means "Who?"',
      expected: '¿Quién?',
      options: ['¿Quién?', '¿Qué?', '¿Cuál?', '¿Cuánto?'],
      explanation: '"¿Quién?" means Who?'
    },
    {
      id: 'g10',
      question: 'Fill in the blank: ¿___ es tu número de teléfono?',
      expected: 'Cuál',
      options: ['Cuál', 'Qué', 'Quién', 'Dónde'],
      explanation: 'When asking for a specific item from a selection or phone number/address, use "¿Cuál?".'
    }
  ];

  const [questions, setQuestions] = useState<Array<{ id: string; question: string; expected: string; options: string[]; explanation: string }>>([]);

  const startRound = () => {
    const shuffled = [...grammarBank].sort(() => Math.random() - 0.5).map(q => ({
      ...q,
      options: [...q.options].sort(() => Math.random() - 0.5)
    }));
    setQuestions(shuffled);
    setIndex(0);
    setTypedGuess('');
    setSelectedChoice(null);
    setFeedback(null);
    setScore({ correct: 0, total: 0 });
    setRoundFinished(false);
  };

  useEffect(() => {
    startRound();
  }, []);

  const currentQ = questions[index];

  const normalizeText = (s: string) =>
    s.toLowerCase().trim().replace(/[¿?]/g, '').replace(/\s+/g, ' ').replace(/ñ/g, 'n').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/á/g, 'a');

  const checkTypedAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQ || feedback !== null) return;

    const userClean = normalizeText(typedGuess);
    const expectedClean = normalizeText(currentQ.expected);
    const isMatch = expectedClean.includes(userClean) || userClean.includes(expectedClean);

    setFeedback(isMatch ? 'correct' : 'incorrect');
    setScore(s => ({ correct: s.correct + (isMatch ? 1 : 0), total: s.total + 1 }));
  };

  const handleChoiceSelect = (opt: string) => {
    if (!currentQ || feedback !== null) return;
    const isMatch = opt === currentQ.expected;
    setSelectedChoice(opt);
    setFeedback(isMatch ? 'correct' : 'incorrect');
    setScore(s => ({ correct: s.correct + (isMatch ? 1 : 0), total: s.total + 1 }));
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setRoundFinished(true);
    } else {
      setIndex(i => i + 1);
      setTypedGuess('');
      setSelectedChoice(null);
      setFeedback(null);
    }
  };

  const progressPct = questions.length > 0 ? ((index + 1) / questions.length) * 100 : 0;

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Grammar Words &amp; Concepts Quiz</h2>
        <p className="text-xs text-slate-400">Test your mastery of tener que vs hay que, al/del contractions, and interrogative words.</p>
      </div>

      <div className="flex items-center justify-center gap-2 bg-slate-900 border border-slate-800 p-2 rounded-2xl max-w-sm mx-auto">
        <button
          onClick={() => { setTestFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold transition ${testFormat === 'choice' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Multiple Choice
        </button>
        <button
          onClick={() => { setTestFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold transition ${testFormat === 'type' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Fill in the Blank (Type)
        </button>
      </div>

      {roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">Grammar Quiz Complete!</h3>
            <p className="text-sm text-slate-400">
              Score: <span className="text-indigo-400 font-bold">{score.correct}</span> / <span className="text-white font-bold">{score.total}</span> ({Math.round((score.correct / Math.max(1, score.total)) * 100)}%)
            </p>
          </div>
          <button
            onClick={startRound}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Try Again
          </button>
        </div>
      ) : (
        currentQ && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
            <div className="space-y-3 pb-4 border-b border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-400">
                  Question {index + 1} of {questions.length} (Score: {score.correct}/{score.total})
                </span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
                  Grammar Quiz
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-white mb-6 leading-relaxed">{currentQ.question}</h3>

              {testFormat === 'choice' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQ.options.map((opt) => {
                    const isSelected = selectedChoice === opt;
                    const isCorrectOpt = opt === currentQ.expected;

                    let cardStyle = 'border-slate-800 bg-slate-950 text-slate-200 hover:border-emerald-500/60';
                    if (feedback !== null) {
                      if (isCorrectOpt) {
                        cardStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold';
                      } else if (isSelected) {
                        cardStyle = 'border-rose-500 bg-rose-950/30 text-rose-300';
                      } else {
                        cardStyle = 'border-slate-800/60 bg-slate-950/50 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={feedback !== null}
                        onClick={() => handleChoiceSelect(opt)}
                        className={`p-4 rounded-xl border text-center text-sm font-semibold transition ${cardStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={checkTypedAnswer} className="space-y-4">
                  <input
                    type="text"
                    placeholder="Type your answer (e.g. tengo, ¿Dónde?)..."
                    value={typedGuess}
                    onChange={(e) => setTypedGuess(e.target.value)}
                    disabled={feedback !== null}
                    className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-center text-lg font-medium text-white focus:outline-none transition ${
                      feedback === 'correct'
                        ? 'border-emerald-500 bg-emerald-950/20'
                        : feedback === 'incorrect'
                        ? 'border-rose-500 bg-rose-950/20'
                        : 'border-slate-700 focus:border-indigo-500'
                    }`}
                    autoFocus
                  />
                  {feedback === null && (
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition shadow-lg shadow-emerald-600/30"
                    >
                      Check Answer
                    </button>
                  )}
                </form>
              )}
            </div>

            {feedback !== null && (
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div className={`flex items-center justify-center gap-2 text-sm font-semibold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {feedback === 'correct' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" /> ¡Correcto! Answer is <span className="font-bold">{currentQ.expected}</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5" /> Correct Answer: <span className="text-white font-bold">{currentQ.expected}</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-400 text-center italic bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                  {currentQ.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:opacity-90 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg"
                >
                  {index + 1 >= questions.length ? 'Finish Quiz' : 'Next Question'} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}

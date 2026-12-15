/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import StudyLab from './StudyLab';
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
  HelpCircle,
  MessageSquare,
  Users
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
  CHAPTER_67_VOCAB,
  CHAPTER_67_VERBS,
  CHAPTER_67_QUIZ,
  CHAPTER_67_TELEHISTORIAS,
  CHAPTER_67_RED_BLUE,
  CHAPTER_67_POSSESSIVE_ADJECTIVES,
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
    if (n === 16) return 'dieciséis';
    return 'dieci' + numberToSpanish(n - 10);
  }
  if (n === 20) return 'veinte';
  if (n < 30) {
    if (n === 22) return 'veintidós';
    if (n === 23) return 'veintitrés';
    if (n === 26) return 'veintiséis';
    return 'veinti' + numberToSpanish(n - 20);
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
  const [currentChapter, setCurrentChapter] = useState<'chapter4' | 'chapter5' | 'chapter67'>('chapter67');
  const [activeTab, setActiveTab] = useState<
    | 'lab'
    | 'overview'
    | 'vocab'
    | 'numbers'
    | 'clocks'
    | 'verbs'
    | 'grammar'
    | 'grammarQuiz'
    | 'randomWords'
    | 'daysMonths'
    | 'interrogatives'
    | 'telehistorias'
    | 'redBlue'
    | 'possessive'
    | 'customVocabQuiz'
    | 'megaExam'
    | 'quiz'
  >('overview');

  const vocabData =
    currentChapter === 'chapter4'
      ? CHAPTER_4_VOCAB
      : currentChapter === 'chapter5'
      ? CHAPTER_5_VOCAB
      : CHAPTER_67_VOCAB;

  const verbData =
    currentChapter === 'chapter4'
      ? CHAPTER_4_VERBS
      : currentChapter === 'chapter5'
      ? CHAPTER_5_VERBS
      : CHAPTER_67_VERBS;

  const quizData =
    currentChapter === 'chapter4'
      ? CHAPTER_4_QUIZ
      : currentChapter === 'chapter5'
      ? CHAPTER_5_QUIZ
      : CHAPTER_67_QUIZ;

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
                Español Study Hub{' '}
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {currentChapter === 'chapter4'
                    ? 'Capítulo 4'
                    : currentChapter === 'chapter5'
                    ? 'Capítulo 5'
                    : 'Capítulo 6 & 7'}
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
              Ch 4
            </button>
            <button
              onClick={() => setCurrentChapter('chapter5')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                currentChapter === 'chapter5'
                  ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Ch 5
            </button>
            <button
              onClick={() => setCurrentChapter('chapter67')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                currentChapter === 'chapter67'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Ch 6 & 7
            </button>
          </div>
        </div>

        {/* Quick Nav Tabs */}
        <nav className="hidden xl:flex items-center space-x-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
          <NavLink active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<BookOpen className="w-4 h-4" />} label="Overview" />
          <NavLink active={activeTab === 'lab'} onClick={() => setActiveTab('lab')} icon={<Sparkles className="w-4 h-4" />} label="Study Lab" />
          <NavLink active={activeTab === 'vocab'} onClick={() => setActiveTab('vocab')} icon={<Layers className="w-4 h-4" />} label="Vocab" />
          {currentChapter !== 'chapter67' && (
            <>
              <NavLink active={activeTab === 'numbers'} onClick={() => setActiveTab('numbers')} icon={<Hash className="w-4 h-4" />} label="Numbers" />
              <NavLink active={activeTab === 'clocks'} onClick={() => setActiveTab('clocks')} icon={<Clock className="w-4 h-4" />} label="Clocks" />
            </>
          )}
          <NavLink active={activeTab === 'verbs'} onClick={() => setActiveTab('verbs')} icon={<BookmarkCheck className="w-4 h-4" />} label="Verb Charts" />
          <NavLink active={activeTab === 'grammar'} onClick={() => setActiveTab('grammar')} icon={<FileText className="w-4 h-4" />} label="Grammar" />
          <NavLink active={activeTab === 'grammarQuiz'} onClick={() => setActiveTab('grammarQuiz')} icon={<Award className="w-4 h-4" />} label="Grammar Quiz" highlight />
          <NavLink active={activeTab === 'randomWords'} onClick={() => setActiveTab('randomWords')} icon={<Shuffle className="w-4 h-4" />} label="Random Words" />
          <NavLink active={activeTab === 'daysMonths'} onClick={() => setActiveTab('daysMonths')} icon={<Calendar className="w-4 h-4" />} label="Days & Months" />
          <NavLink active={activeTab === 'interrogatives'} onClick={() => setActiveTab('interrogatives')} icon={<HelpCircle className="w-4 h-4" />} label="Interrogatives" />
          {currentChapter === 'chapter67' && (
            <>
              <NavLink active={activeTab === 'telehistorias'} onClick={() => setActiveTab('telehistorias')} icon={<MessageSquare className="w-4 h-4" />} label="Telehistorias" />
              <NavLink active={activeTab === 'redBlue'} onClick={() => setActiveTab('redBlue')} icon={<Users className="w-4 h-4" />} label="Red & Blue Conv." />
              <NavLink active={activeTab === 'possessive'} onClick={() => setActiveTab('possessive')} icon={<BookmarkCheck className="w-4 h-4" />} label="Possessive Adj." />
            </>
          )}
          <NavLink active={activeTab === 'customVocabQuiz'} onClick={() => setActiveTab('customVocabQuiz')} icon={<Layers className="w-4 h-4" />} label="Custom Vocab" />
          <NavLink active={activeTab === 'megaExam'} onClick={() => setActiveTab('megaExam')} icon={<Award className="w-4 h-4" />} label="Massive Exam (All)" highlight />
          <NavLink active={activeTab === 'quiz'} onClick={() => setActiveTab('quiz')} icon={<Award className="w-4 h-4" />} label="Vocab Quizzes" />
        </nav>
      </header>

      {/* Mobile Subheader Nav */}
      <div className="xl:hidden flex overflow-x-auto space-x-2 bg-slate-900 border-b border-slate-800 p-2 scrollbar-none">
        <MobileNavLink active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
        <MobileNavLink active={activeTab === 'lab'} onClick={() => setActiveTab('lab')} label="Study Lab" />
        <MobileNavLink active={activeTab === 'vocab'} onClick={() => setActiveTab('vocab')} label="Vocab" />
        {currentChapter !== 'chapter67' && (
          <>
            <MobileNavLink active={activeTab === 'numbers'} onClick={() => setActiveTab('numbers')} label="Numbers" />
            <MobileNavLink active={activeTab === 'clocks'} onClick={() => setActiveTab('clocks')} label="Clocks" />
          </>
        )}
        <MobileNavLink active={activeTab === 'verbs'} onClick={() => setActiveTab('verbs')} label="Verbs" />
        <MobileNavLink active={activeTab === 'grammar'} onClick={() => setActiveTab('grammar')} label="Grammar" />
        <MobileNavLink active={activeTab === 'grammarQuiz'} onClick={() => setActiveTab('grammarQuiz')} label="Grammar Quiz" />
        <MobileNavLink active={activeTab === 'randomWords'} onClick={() => setActiveTab('randomWords')} label="Random Words" />
        <MobileNavLink active={activeTab === 'daysMonths'} onClick={() => setActiveTab('daysMonths')} label="Days & Months" />
        <MobileNavLink active={activeTab === 'interrogatives'} onClick={() => setActiveTab('interrogatives')} label="Interrogatives" />
        {currentChapter === 'chapter67' && (
          <>
            <MobileNavLink active={activeTab === 'telehistorias'} onClick={() => setActiveTab('telehistorias')} label="Telehistorias" />
            <MobileNavLink active={activeTab === 'redBlue'} onClick={() => setActiveTab('redBlue')} label="Red & Blue" />
            <MobileNavLink active={activeTab === 'possessive'} onClick={() => setActiveTab('possessive')} label="Possessive" />
          </>
        )}
        <MobileNavLink active={activeTab === 'customVocabQuiz'} onClick={() => setActiveTab('customVocabQuiz')} label="Custom Vocab" />
        <MobileNavLink active={activeTab === 'megaExam'} onClick={() => setActiveTab('megaExam')} label="Massive Exam" />
        <MobileNavLink active={activeTab === 'quiz'} onClick={() => setActiveTab('quiz')} label="Vocab Quizzes" />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'lab' && <StudyLab key={currentChapter} chapter={currentChapter} vocab={vocabData} verbs={verbData} speak={speakSpanish} />}
        {activeTab === 'overview' && <OverviewTab currentChapter={currentChapter} setActiveTab={setActiveTab} vocabCount={vocabData.length} />}
        {activeTab === 'vocab' && <VocabTab currentChapter={currentChapter} vocabData={vocabData} />}
        {activeTab === 'numbers' && currentChapter !== 'chapter67' && <NumbersTab />}
        {activeTab === 'clocks' && currentChapter !== 'chapter67' && <ClocksTab />}
        {activeTab === 'verbs' && <VerbsTab verbData={verbData} />}
        {activeTab === 'grammar' && <GrammarTab currentChapter={currentChapter} />}
        {activeTab === 'grammarQuiz' && <GrammarQuizTab />}
        {activeTab === 'randomWords' && <RandomWordsTab />}
        {activeTab === 'daysMonths' && <DaysMonthsTab />}
        {activeTab === 'interrogatives' && <InterrogativeTab />}
        {activeTab === 'telehistorias' && currentChapter === 'chapter67' && <TelehabTab />}
        {activeTab === 'redBlue' && currentChapter === 'chapter67' && <RedBlueTab />}
        {activeTab === 'possessive' && currentChapter === 'chapter67' && <PossessiveTab />}
        {activeTab === 'customVocabQuiz' && <CustomVocabQuizTab />}
        {activeTab === 'megaExam' && <MegaExamTab currentChapter={currentChapter} />}
        {activeTab === 'quiz' && <QuizTab currentChapter={currentChapter} quizData={quizData} />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/50 py-4 text-center text-xs text-slate-500">
        Español Study Hub • Profile Active: {currentChapter === 'chapter4' ? 'Capítulo 4' : currentChapter === 'chapter5' ? 'Capítulo 5' : 'Capítulo 6 & 7 Combined'} • Built with audio & lockdown exams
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
function OverviewTab({ currentChapter, setActiveTab, vocabCount }: { currentChapter: 'chapter4' | 'chapter5' | 'chapter67'; setActiveTab: (tab: any) => void; vocabCount: number }) {
  const isCh4 = currentChapter === 'chapter4';
  const isCh5 = currentChapter === 'chapter5';
  const isCh67 = currentChapter === 'chapter67';

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Banner */}
      <div className={`relative overflow-hidden rounded-3xl p-8 border shadow-2xl ${
        isCh4
          ? 'bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 border-indigo-500/30'
          : isCh5
          ? 'bg-gradient-to-r from-rose-950 via-pink-950 to-slate-900 border-rose-500/30'
          : 'bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-900 border-emerald-500/30'
      }`}>
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white border border-white/20 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Active Profile: {isCh4 ? 'Capítulo 4' : isCh5 ? 'Capítulo 5' : 'Capítulo 6 & 7 Combined'}
          </div>
          <h2 className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight mb-4">
            {isCh4 ? '¡Hola! Ready to master Chapter 4?' : isCh5 ? '¡Hola! Ready to master Chapter 5?' : '¡Hola! Ready to master Chapters 6 & 7?'}
          </h2>
          <p className="text-slate-300 text-sm lg:text-base leading-relaxed mb-6">
            {isCh4
              ? 'Covering Vocab page 105, numbers 0–100, clocks, verb crosses (Ser, Estar, Tener, Comer, Escribir), Tener que vs Hay que, and 25 Easy + 25 Hard Vocab Quizzes.'
              : isCh5
              ? 'Covering Vocab page 129 (Classroom objects, places, locations, feelings), Interrogative words, months & days, contractions (al, del), Verbs (Ir, Estar, Contestar, Beber, Vivir).'
              : 'Covering Vocab pages 159 & 183 (Family, pastimes, restaurant, food, drinks), Telehistorias, Verbs (Hacer, Estudiar, Leer), Possessive Adjectives, Red & Blue Conversations.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('megaExam')}
              className="px-6 py-3 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-rose-600 to-indigo-600 shadow-lg shadow-rose-600/30 transition flex items-center gap-2"
            >
              <Award className="w-4 h-4" /> Start Full-Screen Massive Exam
            </button>
            <button
              onClick={() => setActiveTab('vocab')}
              className="px-6 py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm hover:bg-slate-700 transition flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" /> Study Vocabulary ({vocabCount} Terms)
            </button>
          </div>
        </div>
      </div>

      {/* Checklist Grid */}
      <div>
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <BookmarkCheck className="w-5 h-5 text-indigo-400" /> {isCh4 ? 'Chapter 4' : isCh5 ? 'Chapter 5' : 'Chapters 6 & 7'} Study Checklist
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ChecklistCard
            title={isCh4 ? "Vocabulary (Page 105)" : isCh5 ? "Vocabulary (Page 129)" : "Vocabulary (Pages 159 & 183)"}
            desc={isCh4 ? "Time, frequency, school subjects, classroom activities." : isCh5 ? "Classroom objects, places, locations, feelings." : "Family, pastimes, restaurant, food, drinks."}
            icon={<BookOpen className="w-5 h-5 text-indigo-400" />}
            onClick={() => setActiveTab('vocab')}
            count={`${vocabCount} Terms`}
          />
          {isCh67 && (
            <>
              <ChecklistCard
                title="Telehistorias (Conversations)"
                desc="Study all episode conversations and dialogue storylines."
                icon={<MessageSquare className="w-5 h-5 text-emerald-400" />}
                onClick={() => setActiveTab('telehistorias')}
                count="Episodes 6 & 7"
              />
              <ChecklistCard
                title="Red & Blue Conversations"
                desc="Master dialogue Q&A phrases for Ch 6 & 7."
                icon={<Users className="w-5 h-5 text-amber-400" />}
                onClick={() => setActiveTab('redBlue')}
                count="Dialogue Notes"
              />
              <ChecklistCard
                title="Possessive Adjectives"
                desc="Learn mi, tu, su, nuestro, vuestro and agreement rules."
                icon={<BookmarkCheck className="w-5 h-5 text-purple-400" />}
                onClick={() => setActiveTab('possessive')}
                count="Possessives"
              />
            </>
          )}
          {currentChapter !== 'chapter67' && (
            <>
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
            </>
          )}
          <ChecklistCard
            title="Verb Crosses & Chart Quiz"
            desc={isCh4 ? "Ser, Estar, Tener, Comer, Escribir." : isCh5 ? "Ir, Estar, Contestar, Beber, Vivir." : "Hacer, Estudiar, Leer, Pedir, Compartir."}
            icon={<BookmarkCheck className="w-5 h-5 text-rose-400" />}
            onClick={() => setActiveTab('verbs')}
            count="Chart Quiz Mode"
          />
          <ChecklistCard
            title="Grammar & Fill-in-Blank Quiz"
            desc="Spanish to English grammar practice & fill-in-the-blank test."
            icon={<FileText className="w-5 h-5 text-purple-400" />}
            onClick={() => setActiveTab('grammarQuiz')}
            count="Grammar Quiz"
          />
          <ChecklistCard
            title="Random Words Test (Notebook)"
            desc="Get tested randomly on the Regular & Irregular verbs list."
            icon={<Shuffle className="w-5 h-5 text-cyan-400" />}
            onClick={() => setActiveTab('randomWords')}
            count="Notebook List"
          />
          <ChecklistCard
            title="Days & Months Test"
            desc="Test yourself on days of the week and months of the year."
            icon={<Calendar className="w-5 h-5 text-indigo-400" />}
            onClick={() => setActiveTab('daysMonths')}
            count="19 Items"
          />
          <ChecklistCard
            title="Full-Screen Massive Exam (All)"
            desc="Sectionized exam covering all vocab, charts, grammar, random words, telehistorias, and possessive adjectives in full screen."
            icon={<Award className="w-5 h-5 text-pink-400" />}
            onClick={() => setActiveTab('megaExam')}
            count="Lockdown Exam"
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
function VocabTab({ currentChapter, vocabData }: { currentChapter: 'chapter4' | 'chapter5' | 'chapter67'; vocabData: VocabItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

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
            {currentChapter === 'chapter4'
              ? 'Chapter 4 Vocabulary (Page 105)'
              : currentChapter === 'chapter5'
              ? 'Chapter 5 Vocabulary (Page 129 & Notes)'
              : 'Chapters 6 & 7 Vocabulary (Pages 159 & 183)'}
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
    const mins = [0, 15, 30, 45];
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
    } else if (m === 30) {
      results.push(h === 1 ? 'es la una y media' : `son las ${numberToSpanish(h)} y media`);
    } else if (m === 45) {
      const nextH = h === 12 ? 1 : h + 1;
      results.push(nextH === 1 ? 'es la una menos cuarto' : `son las ${numberToSpanish(nextH)} menos cuarto`);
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

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Interactive Clock & Time Quiz</h2>
          <p className="text-xs text-slate-400">Practice telling time in Spanish (e.g. "Son las tres y cuarto").</p>
        </div>
      </div>
      <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-xl text-center">
        <div className="text-3xl font-bold text-indigo-400 mb-4">{String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}</div>
        <form onSubmit={handleCheckClock} className="max-w-md mx-auto space-y-4">
          <input
            type="text"
            placeholder="e.g. son las tres y cuarto"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm text-center"
            autoFocus
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold">Check Time</button>
        </form>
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
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700 mt-2 md:mt-0">
              {verb.type}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pronounsList.map((p) => {
              const formVal = (verb.forms as any)[p.key];
              return (
                <div key={p.key} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-center shadow-md">
                  <div className="text-xs text-slate-400 uppercase font-semibold mb-1">{p.label}</div>
                  <div className="text-xl font-bold text-indigo-300 capitalize">{formVal}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl max-w-xl mx-auto">
          <div className="mb-6 text-center">
            <h3 className="text-xl font-bold text-white capitalize">Quiz Chart: {verb.verb}</h3>
            <p className="text-xs text-slate-400">Fill in the correct conjugation form for each pronoun.</p>
          </div>

          <form onSubmit={handleCheckChart} className="space-y-4">
            {pronounsList.map((p) => {
              const expected = (verb.forms as any)[p.key].toLowerCase().trim();
              const userVal = (userChartInputs[p.key] || '').toLowerCase().trim();
              const isCorrect = chartChecked && userVal === expected;
              const isWrong = chartChecked && userVal !== expected;

              return (
                <div key={p.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-xs font-semibold text-slate-300 w-40">{p.label}</span>
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      placeholder="conjugation..."
                      value={userChartInputs[p.key] || ''}
                      onChange={(e) => handleChartInputChange(p.key, e.target.value)}
                      disabled={chartChecked}
                      className={`w-full px-3 py-2 rounded-lg bg-slate-900 border text-sm text-white focus:outline-none ${
                        isCorrect ? 'border-emerald-500 bg-emerald-950/30' :
                        isWrong ? 'border-rose-500 bg-rose-950/30' : 'border-slate-700'
                      }`}
                    />
                    {chartChecked && (
                      isCorrect ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                  </div>
                </div>
              );
            })}

            {!chartChecked ? (
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/30"
              >
                Check All Conjugations
              </button>
            ) : (
              <div className="space-y-4 pt-4 border-t border-slate-800 text-center">
                <div className="text-sm font-bold text-white">
                  Score: <span className="text-indigo-400">{chartScore}</span> / 5 ({Math.round((chartScore / 5) * 100)}%)
                </div>
                <button
                  type="button"
                  onClick={resetChartQuiz}
                  className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition"
                >
                  Try Again
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

// --- GRAMMAR TAB ---
function GrammarTab({ currentChapter }: { currentChapter: 'chapter4' | 'chapter5' | 'chapter67' }) {
  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Grammar Rules &amp; Explanations</h2>
        <p className="text-xs text-slate-400">Master essential sentence structures, contractions, and rules.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-xl">
          <h3 className="text-lg font-bold text-indigo-400">Preposition Contractions (al &amp; del)</h3>
          <ul className="text-xs text-slate-300 space-y-3 leading-relaxed">
            <li>• <strong>a + el = al</strong> (To the / at the, e.g., <em>Voy al gimnasio</em>).</li>
            <li>• <strong>de + el = del</strong> (Of the / from the, e.g., <em>Es el libro del profesor</em>).</li>
            <li>• Note: "a" or "de" followed by feminine "la" do not combine (e.g., <em>a la biblioteca</em>).</li>
          </ul>
        </div>

        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-xl">
          <h3 className="text-lg font-bold text-rose-400">Tener que vs Hay que</h3>
          <ul className="text-xs text-slate-300 space-y-3 leading-relaxed">
            <li>• <strong>tener que + infinitive</strong>: Specific person obligation (e.g., <em>Tengo que estudiar</em>).</li>
            <li>• <strong>hay que + infinitive</strong>: General impersonal obligation / one must (e.g., <em>Hay que tomar apuntes</em>).</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// --- TELEHISTORIAS TAB (CH 6 & 7) ---
function TelehabTab() {
  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Telehistorias (Chapter 6 &amp; 7 Conversations)</h2>
        <p className="text-xs text-slate-400">Study episode dialogues and storylines for weekend pastimes and restaurant ordering.</p>
      </div>

      <div className="space-y-6">
        {CHAPTER_67_TELEHISTORIAS.map((item, idx) => (
          <div key={idx} className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-indigo-400">{item.title}</h3>
            <p className="text-xs text-slate-300 italic">{item.summary}</p>
            <div className="space-y-2 bg-slate-950 p-4 rounded-2xl border border-slate-800">
              {item.dialogue.map((d, di) => (
                <div key={di} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-1.5 border-b border-slate-900 last:border-0">
                  <span className="text-xs font-bold text-rose-400 w-24">{d.speaker}:</span>
                  <span className="text-xs text-slate-200 flex-1">{d.text}</span>
                  <button
                    onClick={() => speakSpanish(d.text)}
                    className="p-1 rounded bg-slate-800 hover:bg-indigo-600 text-slate-300 transition"
                    title="Pronounce"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- RED & BLUE CONVERSATIONS TAB (CH 6 & 7) ---
function RedBlueTab() {
  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Red &amp; Blue Conversations</h2>
        <p className="text-xs text-slate-400">Review dialogue prompts and responses for Chapter 6 &amp; 7 speaking notes.</p>
      </div>

      <div className="space-y-6">
        {CHAPTER_67_RED_BLUE.map((rb, idx) => (
          <div key={idx} className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-emerald-400">{rb.topic}</h3>
            <div className="space-y-3">
              <div className="bg-rose-950/30 border border-rose-500/30 p-3.5 rounded-xl">
                <span className="text-xs font-bold text-rose-400 block mb-1">🔴 Red Speaker:</span>
                <span className="text-sm text-slate-100">{rb.red}</span>
              </div>
              <div className="bg-indigo-950/30 border border-indigo-500/30 p-3.5 rounded-xl">
                <span className="text-xs font-bold text-indigo-400 block mb-1">🔵 Blue Speaker:</span>
                <span className="text-sm text-slate-100">{rb.blue}</span>
              </div>
            </div>
            <div className="text-xs text-slate-400 italic bg-slate-950 p-3 rounded-xl border border-slate-800">
              English Translation: {rb.english}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- POSSESSIVE ADJECTIVES TAB (CH 6 & 7) ---
function PossessiveTab() {
  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Possessive Adjectives Notes</h2>
        <p className="text-xs text-slate-400">Study mi, tu, su, nuestro, vuestro and agreement rules.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CHAPTER_67_POSSESSIVE_ADJECTIVES.map((p, idx) => (
          <div key={idx} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-indigo-300">{p.spanish}</span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-800 text-emerald-400">{p.english}</span>
            </div>
            <div className="text-xs text-slate-400 italic">Example: "{p.example}"</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- RANDOM WORDS TAB ---
function RandomWordsTab() {
  const [direction, setDirection] = useState<'en-es' | 'es-en' | 'mixed'>('en-es');
  const [answerFormat, setAnswerFormat] = useState<'choice' | 'type'>('choice');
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
    s.toLowerCase().trim().replace(/\s+/g, ' ').replace(/ñ/g, 'n').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/á/g, 'a');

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
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Random Words Test (Composition Book Notes)</h2>
        <p className="text-xs text-slate-400">Test yourself on the regular and irregular verb notes from your composition notebook.</p>
      </div>

      {roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white mb-2">Random Words Round Complete!</h3>
            <p className="text-sm text-slate-400">
              Score: <span className="text-cyan-400 font-bold">{score.correct}</span> / <span className="text-white font-bold">{score.total}</span> ({Math.round((score.correct / Math.max(1, score.total)) * 100)}%)
            </p>
          </div>
          <button
            onClick={() => startNewRound(direction)}
            className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm shadow-lg shadow-cyan-600/30 transition inline-flex items-center gap-2"
          >
            <Shuffle className="w-4 h-4" /> Try Again
          </button>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-4 max-w-2xl mx-auto">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setDirection('en-es')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${direction === 'en-es' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400'}`}
                >
                  EN → ES
                </button>
                <button
                  onClick={() => setDirection('es-en')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${direction === 'es-en' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400'}`}
                >
                  ES → EN
                </button>
                <button
                  onClick={() => setDirection('mixed')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${direction === 'mixed' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400'}`}
                >
                  Mixed
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setAnswerFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${answerFormat === 'choice' ? 'bg-cyan-600 text-white' : 'bg-slate-950 text-slate-400'}`}
                >
                  Multiple Choice
                </button>
                <button
                  onClick={() => { setAnswerFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${answerFormat === 'type' ? 'bg-cyan-600 text-white' : 'bg-slate-950 text-slate-400'}`}
                >
                  Type Word
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-cyan-400 border border-slate-700">
                  Word {index + 1} of {deck.length} • Score: {score.correct}/{score.total}
                </span>
                <button
                  onClick={() => startNewRound(direction)}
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
                      feedback === 'correct' ? 'border-emerald-500 bg-emerald-950/20' :
                      feedback === 'incorrect' ? 'border-rose-500 bg-rose-950/20' : 'border-slate-700 focus:border-indigo-500'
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

    const isMatch = expectedClean === userClean || expectedClean.includes(userClean);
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
          <p className="text-xs text-slate-400">Study and test on Spanish days and months.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('test')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${viewMode === 'test' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
          >
            Test Mode
          </button>
          <button
            onClick={() => setViewMode('study')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${viewMode === 'study' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
          >
            Study Reference Lists
          </button>
        </div>
      </div>

      {viewMode === 'study' ? (
        <div className="space-y-6">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-4">Days of the Week</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {DAYS_OF_WEEK.map((d) => (
                <div key={d.id} onClick={() => speakSpanish(d.spanish)} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex justify-between cursor-pointer">
                  <div>
                    <div className="text-sm font-bold text-white capitalize">{d.spanish}</div>
                    <div className="text-xs text-slate-400">{d.english}</div>
                  </div>
                  <Volume2 className="w-4 h-4 text-indigo-400" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-4">Months of the Year</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {MONTHS_OF_YEAR.map((m) => (
                <div key={m.id} onClick={() => speakSpanish(m.spanish)} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex justify-between cursor-pointer">
                  <div>
                    <div className="text-sm font-bold text-white capitalize">{m.spanish}</div>
                    <div className="text-xs text-slate-400">{m.english}</div>
                  </div>
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <Award className="w-12 h-12 text-indigo-400 mx-auto" />
          <h3 className="text-2xl font-black text-white">Test Round Complete!</h3>
          <p className="text-sm text-slate-400">Score: {score.correct} / {score.total}</p>
          <button onClick={() => startNewRound(testType, direction)} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold">Test Again</button>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-4 max-w-2xl mx-auto">
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
              <div className="flex justify-between items-center text-xs text-emerald-400">
                <span>{index + 1} of {deck.length} • Score: {score.correct}/{score.total}</span>
              </div>
              <div className="text-center py-2">
                <div className="text-4xl font-black text-white my-3 capitalize">
                  {currentCard.askSpanish ? currentCard.item.english : currentCard.item.spanish}
                </div>
              </div>
              {answerFormat === 'choice' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentCard.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => handleChoiceSelect(opt)}
                      disabled={feedback !== null}
                      className="p-4 rounded-xl border border-slate-800 bg-slate-950 text-slate-200 hover:border-emerald-500 capitalize font-semibold"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <form onSubmit={checkTypedAnswer} className="space-y-4">
                  <input
                    type="text"
                    value={typedGuess}
                    onChange={(e) => setTypedGuess(e.target.value)}
                    placeholder="Type answer..."
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-center text-lg"
                    autoFocus
                  />
                  <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold">Check</button>
                </form>
              )}
              {feedback !== null && (
                <div className="space-y-3 pt-2 text-center">
                  <div className={`text-sm font-bold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {feedback === 'correct' ? '¡Correcto!' : `Correct: ${currentCard.item.spanish}`}
                  </div>
                  <button onClick={handleNextWord} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold">Next Item</button>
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
  const [selectedChapter, setSelectedChapter] = useState<'all' | 'chapter4' | 'chapter5' | 'chapter67'>('all');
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
    ...CHAPTER_5_VOCAB.map(v => ({ ...v, chapter: 'Chapter 5' })),
    ...CHAPTER_67_VOCAB.map(v => ({ ...v, chapter: 'Chapter 6 & 7' }))
  ];

  const availableCategories = ['All', ...Array.from(new Set(allVocab.map(v => v.category)))];

  const startCustomQuiz = () => {
    let pool = allVocab;
    if (selectedChapter === 'chapter4') pool = pool.filter(v => v.chapter === 'Chapter 4');
    if (selectedChapter === 'chapter5') pool = pool.filter(v => v.chapter === 'Chapter 5');
    if (selectedChapter === 'chapter67') pool = pool.filter(v => v.chapter === 'Chapter 6 & 7');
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
                  { key: 'chapter5', label: 'Chapter 5' },
                  { key: 'chapter67', label: 'Chapter 6 & 7' }
                ].map(c => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setSelectedChapter(c.key as any)}
                    className={`py-3 rounded-xl border text-xs font-semibold transition ${
                      selectedChapter === c.key ? 'bg-indigo-600 border-indigo-500 text-white shadow' : 'bg-slate-950 border-slate-800 text-slate-300'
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
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none"
              >
                {availableCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={startCustomQuiz}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2"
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
                Question {currentIndex + 1} of {questions.length}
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
                      isSelected ? 'border-indigo-500 bg-indigo-950/40 text-white font-medium' : 'border-slate-800 bg-slate-950 text-slate-300'
                    }`}
                  >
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
              className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200"
            >
              Previous
            </button>
            {currentIndex < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex(prev => prev + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 text-xs font-semibold text-white"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                className="px-6 py-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Submit Quiz
              </button>
            )}
          </div>
        </div>
      )}

      {quizState === 'results' && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
          <Award className="w-16 h-16 text-indigo-400 mx-auto" />
          <h3 className="text-2xl font-black text-white">Custom Quiz Complete!</h3>
          <p className="text-sm text-slate-400">Score: {score} / {questions.length}</p>
          <button onClick={() => setQuizState('config')} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold">New Quiz Settings</button>
        </div>
      )}
    </div>
  );
}

// --- MASSIVE EXAM TAB (FULL SCREEN LOCKDOWN, ALL CONTENT, NO NUMBERS OR CLOCKS, SECTIONS) ---
function MegaExamTab({ currentChapter }: { currentChapter: 'chapter4' | 'chapter5' | 'chapter67' }) {
  const [examState, setExamState] = useState<'intro' | 'active' | 'results'>('intro');
  const [examQuestions, setExamQuestions] = useState<Array<{ id: string; sectionTitle: string; question: string; options: string[]; correctAnswer: number; explanation: string }>>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number>(0);

  const generateMegaExam = () => {
    const list: Array<{ id: string; sectionTitle: string; question: string; options: string[]; correctAnswer: number; explanation: string }> = [];

    // Select target vocabulary, verbs, and items based on currentChapter
    const vocabPool = currentChapter === 'chapter4' ? CHAPTER_4_VOCAB : currentChapter === 'chapter5' ? CHAPTER_5_VOCAB : CHAPTER_67_VOCAB;
    const verbPool = currentChapter === 'chapter4' ? CHAPTER_4_VERBS : currentChapter === 'chapter5' ? CHAPTER_5_VERBS : CHAPTER_67_VERBS;

    // SECTION 1: Vocabulary Matching (EVERY single vocabulary item)
    vocabPool.forEach((v, idx) => {
      const askSpanish = Math.random() < 0.5;
      const correctOpt = askSpanish ? v.spanish : v.english;
      const distractors = vocabPool
        .filter(x => x.id !== v.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => askSpanish ? x.spanish : x.english);
      const options = [correctOpt, ...distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec1-' + idx,
        sectionTitle: 'Section 1: Vocabulary Matching',
        question: askSpanish ? `[Vocab Matching] What is the Spanish translation for "${v.english}"?` : `[Vocab Matching] What does "${v.spanish}" mean in English?`,
        options,
        correctAnswer: options.indexOf(correctOpt),
        explanation: `${v.spanish} means ${v.english} (${v.category}).`
      });
    });

    // SECTION 2: Verb Charts (Fill-in-the-Blank Conjugations for all verbs)
    const pronouns = ['yo', 'tu', 'el', 'nosotros', 'ellos'] as const;
    let verbIdx = 0;
    verbPool.forEach((v) => {
      pronouns.forEach((p) => {
        const correctForm = v.forms[p];
        const distractors = verbPool
          .flatMap(other => Object.values(other.forms))
          .filter(f => f !== correctForm)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const options = [correctForm, ...distractors].sort(() => Math.random() - 0.5);
        list.push({
          id: 'sec2-' + verbIdx++,
          sectionTitle: 'Section 2: Verb Charts (All Conjugations)',
          question: `[Verb Chart Fill-in] Verb "${v.verb}" (${v.meaning}) for pronoun "${p}": ___`,
          options,
          correctAnswer: options.indexOf(correctForm),
          explanation: `For verb "${v.verb}", the "${p}" form is "${correctForm}".`
        });
      });
    });

    // SECTION 3: Grammar Fill-in-the-Blank & Concepts
    const grammarQuestions = [
      { q: '[Grammar Fill-in] Yo ___ que estudiar para el examen.', correct: 'tengo', distractors: ['hay', 'es', 'voy'], exp: 'Specific person obligation uses "tener que".' },
      { q: '[Grammar Fill-in] ___ que entregar la tarea mañana.', correct: 'Hay', distractors: ['Tengo', 'Estoy', 'Voy'], exp: 'Impersonal obligation uses "hay que".' },
      { q: '[Grammar Fill-in] Voy ___ gimnasio con mis amigos.', correct: 'al', distractors: ['del', 'a la', 'en el'], exp: 'Preposition "a" + "el" combine into "al".' },
      { q: '[Grammar Fill-in] El libro es ___ profesor de español.', correct: 'del', distractors: ['al', 'de la', 'en el'], exp: 'Preposition "de" + "el" combine into "del".' },
      { q: '[Grammar Fill-in] ¿___ vas? Voy a la biblioteca.', correct: '¿Adónde?', distractors: ['¿Cuándo?', '¿Quién?', '¿Qué?'], exp: 'Asking destination uses "¿Adónde?".' }
    ];
    grammarQuestions.forEach((g, idx) => {
      const options = [g.correct, ...g.distractors].sort(() => Math.random() - 0.5);
      list.push({
        id: 'sec3-' + idx,
        sectionTitle: 'Section 3: Grammar Concepts & Fill-in-the-Blank',
        question: g.q,
        options,
        correctAnswer: options.indexOf(g.correct),
        explanation: g.exp
      });
    });

    // SECTION 4: Random Words (Notebook Verbs)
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
        sectionTitle: 'Section 4: Random Words (Notebook Verbs)',
        question: askSpanish ? `[Random Words] Notebook verb "${w.english}" in Spanish:` : `[Random Words] Notebook verb "${w.spanish}" in English:`,
        options,
        correctAnswer: options.indexOf(correctOpt),
        explanation: `[Notebook] ${w.english} = ${w.spanish}. (${w.note})`
      });
    });

    // SECTION 5: Days of the Week & Months of the Year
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
        sectionTitle: 'Section 5: Days of the Week & Months of the Year',
        question: askSpanish ? `[Calendar] Spanish word for "${item.english}":` : `[Calendar] English meaning of "${item.spanish}":`,
        options,
        correctAnswer: options.indexOf(correctOpt),
        explanation: `${item.spanish} is ${item.english}.`
      });
    });

    // If Chapter 6 & 7, add Telehistorias & Possessive Adjectives section
    if (currentChapter === 'chapter67') {
      CHAPTER_67_POSSESSIVE_ADJECTIVES.forEach((p, idx) => {
        const options = [p.english, 'my house', 'your book', 'their family'].sort(() => Math.random() - 0.5);
        list.push({
          id: 'sec6-' + idx,
          sectionTitle: 'Section 6: Possessive Adjectives & Telehistorias',
          question: `[Possessive Adjectives] What does "${p.spanish}" mean in English?`,
          options,
          correctAnswer: options.indexOf(p.english),
          explanation: `"${p.spanish}" means "${p.english}".`
        });
      });
    }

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
      {examState === 'active' && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-y-auto p-4 lg:p-12 animate-fadeIn">
          <div className="max-w-4xl w-full mx-auto space-y-6 my-auto">
            <div className="bg-rose-950/60 border border-rose-500/40 p-4 rounded-2xl flex items-center justify-between text-xs text-rose-300 font-semibold shadow-xl">
              <span>🔒 Full Screen Massive Exam Lockdown Active — Complete all questions to submit (1 point per question). No numbers or clocks.</span>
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
                          isSelected ? 'border-indigo-500 bg-indigo-950/50 text-white font-semibold' : 'border-slate-800 bg-slate-950 text-slate-300'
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

      <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white">Full-Screen Massive Exam (All Content)</h2>
          <p className="text-xs text-slate-400">Covers vocab matching, verb chart fill-ins, grammar, random words, days &amp; months (No numbers or clocks)!</p>
        </div>

        {examState === 'intro' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
            <GraduationCap className="w-16 h-16 text-rose-500 mx-auto" />
            <h3 className="text-xl font-bold text-white">Massive Comprehensive Exam</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This exam covers all vocabulary, verb conjugations, grammar, random notebook words, and calendar days/months in separate sections. Upon starting, it enters **Full-Screen Lockdown Mode**.
            </p>
            <button
              onClick={generateMegaExam}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-purple-600 to-indigo-600 text-white font-extrabold text-sm shadow-xl shadow-rose-600/30 transition"
            >
              Start Full-Screen Massive Exam
            </button>
          </div>
        )}

        {examState === 'results' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
            <Award className="w-16 h-16 text-indigo-400 mx-auto" />
            <h3 className="text-2xl font-black text-white">Master Exam Complete!</h3>
            <p className="text-sm text-slate-400">Final Score: <span className="text-rose-400 font-extrabold text-xl">{score}</span> / {examQuestions.length} points</p>
            <button onClick={() => setExamState('intro')} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold">Exam Home</button>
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
          <p className="text-xs text-slate-400">Study and test on question words (*¿Quién?, ¿Qué?, ¿Dónde?, etc.*) with Multiple Choice and Type-it-out fill-in-the-blank modes.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('study')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${viewMode === 'study' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
          >
            Study Reference List
          </button>
          <button
            onClick={() => setViewMode('test')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${viewMode === 'test' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
          >
            Test Mode
          </button>
        </div>
      </div>

      {viewMode === 'study' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INTERROGATIVE_WORDS.map((item) => (
            <div key={item.id} onClick={() => speakSpanish(item.example)} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-lg cursor-pointer space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-white">{item.spanish}</span>
                <Volume2 className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="text-xs font-semibold text-emerald-400">Meaning: {item.english}</div>
              <div className="text-xs text-slate-400 italic bg-slate-950 p-2.5 rounded-xl">Example: "{item.example}"</div>
            </div>
          ))}
        </div>
      ) : roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <Award className="w-12 h-12 text-indigo-400 mx-auto" />
          <h3 className="text-2xl font-black text-white">Quiz Round Complete!</h3>
          <p className="text-sm text-slate-400">Score: {score.correct} / {score.total}</p>
          <button onClick={() => startNewRound(direction)} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold">Try Again</button>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-4 max-w-2xl mx-auto">
            <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-3">
              <div className="flex gap-1.5">
                <button
                  onClick={() => { setTestFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${testFormat === 'choice' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                >
                  Multiple Choice
                </button>
                <button
                  onClick={() => { setTestFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${testFormat === 'type' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                >
                  Fill in the Blank (Type)
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
              <div className="text-center py-2">
                <div className="text-3xl font-black text-white my-3">
                  {currentCard.askSpanish ? currentCard.item.english : currentCard.item.spanish}
                </div>
              </div>

              {testFormat === 'choice' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentCard.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => handleChoiceSelect(opt)}
                      disabled={feedback !== null}
                      className="p-4 rounded-xl border border-slate-800 bg-slate-950 text-slate-200 hover:border-indigo-500 font-semibold"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <form onSubmit={checkTypedAnswer} className="space-y-4">
                  <input
                    type="text"
                    value={typedGuess}
                    onChange={(e) => setTypedGuess(e.target.value)}
                    placeholder="Type Spanish interrogative..."
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-center text-lg"
                    autoFocus
                  />
                  <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold">Check Answer</button>
                </form>
              )}

              {feedback !== null && (
                <div className="space-y-3 pt-2 text-center">
                  <div className={`text-sm font-bold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {feedback === 'correct' ? '¡Correcto!' : `Correct: ${currentCard.item.spanish}`}
                  </div>
                  <button onClick={handleNextCard} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold">Next Question</button>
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
      question: 'Fill in the blank (Spanish to English or grammar): Yo ___ que estudiar para el examen.',
      expected: 'tengo',
      options: ['tengo', 'hay', 'es', 'voy'],
      explanation: 'Specific person obligation uses "tener que" -> tengo que.'
    },
    {
      id: 'g2',
      question: 'Fill in the blank: ___ que entregar la tarea.',
      expected: 'Hay',
      options: ['Hay', 'Tengo', 'Estoy', 'Voy'],
      explanation: 'Impersonal obligation uses "hay que".'
    },
    {
      id: 'g3',
      question: 'Fill in the blank: Voy ___ gimnasio.',
      expected: 'al',
      options: ['al', 'del', 'a la', 'en el'],
      explanation: 'Preposition "a" + "el" = "al".'
    },
    {
      id: 'g4',
      question: 'Fill in the blank: El libro es ___ profesor.',
      expected: 'del',
      options: ['del', 'al', 'de la', 'en el'],
      explanation: 'Preposition "de" + "el" = "del".'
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
    s.toLowerCase().trim().replace(/[¿?]/g, '').replace(/\s+/g, ' ');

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

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Grammar Words &amp; Concepts Quiz</h2>
        <p className="text-xs text-slate-400">Test your mastery of tener que vs hay que, al/del contractions, and grammar.</p>
      </div>

      <div className="flex items-center justify-center gap-2 bg-slate-900 border border-slate-800 p-2 rounded-2xl max-w-sm mx-auto">
        <button
          onClick={() => { setTestFormat('choice'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold ${testFormat === 'choice' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
        >
          Multiple Choice
        </button>
        <button
          onClick={() => { setTestFormat('type'); setFeedback(null); setSelectedChoice(null); setTypedGuess(''); }}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold ${testFormat === 'type' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
        >
          Fill in the Blank (Type)
        </button>
      </div>

      {roundFinished ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6 max-w-xl mx-auto">
          <Award className="w-12 h-12 text-indigo-400 mx-auto" />
          <h3 className="text-2xl font-black text-white">Grammar Quiz Complete!</h3>
          <p className="text-sm text-slate-400">Score: {score.correct} / {score.total}</p>
          <button onClick={startRound} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold">Try Again</button>
        </div>
      ) : (
        currentQ && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
            <h3 className="text-lg font-bold text-white mb-6 leading-relaxed">{currentQ.question}</h3>

            {testFormat === 'choice' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handleChoiceSelect(opt)}
                    disabled={feedback !== null}
                    className="p-4 rounded-xl border border-slate-800 bg-slate-950 text-slate-200 hover:border-indigo-500 font-semibold"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={checkTypedAnswer} className="space-y-4">
                <input
                  type="text"
                  value={typedGuess}
                  onChange={(e) => setTypedGuess(e.target.value)}
                  placeholder="Type answer..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-center text-lg"
                  autoFocus
                />
                <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold">Check Answer</button>
              </form>
            )}

            {feedback !== null && (
              <div className="space-y-3 pt-4 text-center">
                <div className={`text-sm font-bold ${feedback === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {feedback === 'correct' ? '¡Correcto!' : `Correct Answer: ${currentQ.expected}`}
                </div>
                <button onClick={handleNext} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold">Next Question</button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}

// --- VOCAB QUIZZES TAB (25 Easy & 25 Hard) ---
function QuizTab({ currentChapter, quizData }: { currentChapter: 'chapter4' | 'chapter5' | 'chapter67'; quizData: Question[] }) {
  const [quizType, setQuizType] = useState<'easy' | 'hard'>('easy');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);

  useEffect(() => {
    setCurrentIndex(0);
    setSelectedAnswers({});
    setSubmitted(false);
    setScore(0);
  }, [currentChapter, quizType]);

  const filteredQuestions = quizData.filter(q => q.type === quizType);

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (submitted) return;
    setSelectedAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleSubmit = () => {
    let correctCount = 0;
    filteredQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) correctCount++;
    });
    setScore(correctCount);
    setSubmitted(true);
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Vocab Quizzes (25 Questions)</h2>
          <p className="text-xs text-slate-400">Choose between Easy or Hard vocabulary practice.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setQuizType('easy')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${quizType === 'easy' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
          >
            25 Easy Vocab
          </button>
          <button
            onClick={() => setQuizType('hard')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${quizType === 'hard' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
          >
            25 Hard Vocab
          </button>
        </div>
      </div>

      {!submitted ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 shadow-2xl space-y-6">
          <div className="space-y-2 pb-4 border-b border-slate-800">
            <span className="text-xs font-semibold text-indigo-400">Question {currentIndex + 1} of {filteredQuestions.length}</span>
            <div className="text-lg font-bold text-white">{filteredQuestions[currentIndex]?.question}</div>
          </div>

          <div className="space-y-3">
            {filteredQuestions[currentIndex]?.options.map((opt, optIdx) => {
              const isSelected = selectedAnswers[currentIndex] === optIdx;
              return (
                <div
                  key={optIdx}
                  onClick={() => handleSelectOption(currentIndex, optIdx)}
                  className={`p-4 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                    isSelected ? 'border-indigo-500 bg-indigo-950/40 text-white font-medium' : 'border-slate-800 bg-slate-950 text-slate-300'
                  }`}
                >
                  <span>{opt}</span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200"
            >
              Previous
            </button>
            {currentIndex < filteredQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex(prev => prev + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 text-xs font-semibold text-white"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                className="px-6 py-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Submit Quiz
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl space-y-6">
          <Award className="w-16 h-16 text-indigo-400 mx-auto" />
          <h3 className="text-2xl font-black text-white">Quiz Submitted!</h3>
          <p className="text-sm text-slate-400">Score: {score} / {filteredQuestions.length}</p>
          <button onClick={() => { setSubmitted(false); setCurrentIndex(0); setSelectedAnswers({}); }} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold">Retake Quiz</button>
        </div>
      )}
    </div>
  );
}

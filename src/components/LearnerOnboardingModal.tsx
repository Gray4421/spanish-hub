import React, { useState, useEffect } from 'react';
import {
  Eye,
  Wrench,
  FileText,
  Volume2,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import {
  LearnerStyle,
  PreferredQuizMode,
  UserLearnerProfile,
} from '../data/scaHubData';

interface LearnerOnboardingModalProps {
  isOpen: boolean;
  isFirstTime: boolean;
  userName: string;
  initialProfile?: UserLearnerProfile | null;
  onSave: (data: {
    learnerStyle: LearnerStyle;
    preferredQuizMode: PreferredQuizMode;
    studyGoal?: string;
  }) => Promise<void>;
  onClose?: () => void;
}

const LEARNER_OPTIONS: Array<{
  id: LearnerStyle;
  title: string;
  desc: string;
  tip: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'visual',
    title: 'Visual Learner',
    desc: 'Maps, diagrams, spatial comparisons, and structured visual flashcards help concepts click.',
    tip: 'Prioritizes Map Quizzes, visual checklists, and spatial study guides.',
    icon: <Eye className="w-5 h-5 text-sky-400" />,
  },
  {
    id: 'practice',
    title: 'Hands-On Practice',
    desc: 'I learn fastest by jumping straight into practice problems, active drills, and quizzes.',
    tip: 'Starts subjects in interactive drills & worked problem mode first.',
    icon: <Wrench className="w-5 h-5 text-amber-400" />,
  },
  {
    id: 'notes',
    title: 'Reading & Notes',
    desc: 'Clean study outlines, pulled PDFs, definitions, and organized bullet notes work best for me.',
    tip: 'Opens structured class notes, PDF summaries, and detailed outlines first.',
    icon: <FileText className="w-5 h-5 text-emerald-400" />,
  },
  {
    id: 'auditory',
    title: 'Auditory / Listening',
    desc: 'Hearing words read aloud, verbal mnemonics, and conversational explanations help me remember.',
    tip: 'Highlights Listen audio controls across flashcards, notes, and vocabulary.',
    icon: <Volume2 className="w-5 h-5 text-rose-400" />,
  },
];

const QUIZ_MODES: Array<{ id: PreferredQuizMode; label: string }> = [
  { id: 'mixed', label: 'Balanced Mix' },
  { id: 'choice', label: 'Multiple Choice' },
  { id: 'type', label: 'Type From Memory' },
  { id: 'flashcards', label: 'Flashcard Flip' },
];

export default function LearnerOnboardingModal({
  isOpen,
  isFirstTime,
  userName,
  initialProfile,
  onSave,
  onClose,
}: LearnerOnboardingModalProps) {
  const [learnerStyle, setLearnerStyle] = useState<LearnerStyle>(
    initialProfile?.learnerStyle || 'practice'
  );
  const [preferredQuizMode, setPreferredQuizMode] = useState<PreferredQuizMode>(
    initialProfile?.preferredQuizMode || 'mixed'
  );
  const [studyGoal, setStudyGoal] = useState<string>(initialProfile?.studyGoal || '');
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialProfile) {
      setLearnerStyle(initialProfile.learnerStyle);
      setPreferredQuizMode(initialProfile.preferredQuizMode);
      setStudyGoal(initialProfile.studyGoal || '');
    }
  }, [initialProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        learnerStyle,
        preferredQuizMode,
        studyGoal: studyGoal.trim() || undefined,
      });
      if (onClose) onClose();
    } catch (err: any) {
      setError(err?.message || 'Could not save your learning profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 md:p-8 space-y-6 my-8"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {isFirstTime ? 'Welcome to SCA Study Hub' : 'Personalize Your Study Hub'}
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white font-display">
              {isFirstTime
                ? `Hi ${userName.split(' ')[0]}! What kind of learner are you?`
                : 'Update Your Learning Profile'}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              We tailor your synced Google Classroom PDFs, study notes, practice problems, and default workspace view around how you learn best.
            </p>
          </div>
          {!isFirstTime && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Close personalization modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 1. Learner Style Grid */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-200">
            1. Choose your primary learning style
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LEARNER_OPTIONS.map((opt) => {
              const selected = learnerStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLearnerStyle(opt.id)}
                  className={`text-left p-4 rounded-xl border transition flex flex-col gap-2 ${
                    selected
                      ? 'bg-amber-950/30 border-amber-500 shadow-sm'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {opt.icon}
                      <span className="text-sm font-bold text-white">{opt.title}</span>
                    </div>
                    {selected && <Check className="w-4 h-4 text-amber-400" />}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{opt.desc}</p>
                  <div className="text-[11px] text-amber-400/90 font-medium">{opt.tip}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Preferred Practice Format */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-200">
            2. Preferred practice &amp; quiz style
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {QUIZ_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPreferredQuizMode(m.id)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                  preferredQuizMode === m.id
                    ? 'bg-amber-600 border-amber-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Optional Semester / Study Goal */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-200 block">
            3. Optional focus or class goal
          </label>
          <input
            type="text"
            maxLength={180}
            value={studyGoal}
            onChange={(e) => setStudyGoal(e.target.value)}
            placeholder="e.g., Ace Biology cell test, Chapter 5 Spanish quiz, and Global Europe map quiz"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {saving ? 'Saving Profile...' : isFirstTime ? 'Save & Personalize My Hub' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}

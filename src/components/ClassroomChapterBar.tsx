import React from 'react';
import { BookOpen, Layers, RefreshCw, Sparkles } from 'lucide-react';

export function ClassroomChapterBar({
  chapters,
  selectedChapter,
  onSelectChapter,
  courseName,
}: {
  chapters: string[];
  selectedChapter: string;
  onSelectChapter: (chapter: string) => void;
  courseName?: string;
}) {
  if (chapters.length === 0) return null;

  return (
    <div className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 shrink-0">
        <BookOpen className="w-4 h-4 text-amber-400" />
        <span>{courseName ? `${courseName} Chapters:` : 'Classroom Chapters:'}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 flex-1">
        <button
          type="button"
          onClick={() => onSelectChapter('All')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            selectedChapter === 'All'
              ? 'bg-amber-600 text-white'
              : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          All Chapters ({chapters.length})
        </button>
        {chapters.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => onSelectChapter(ch)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              selectedChapter === ch
                ? 'bg-amber-600 text-white'
                : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ClassroomNotSyncedCard({
  subjectTitle,
  description,
  onOpenSync,
}: {
  subjectTitle: string;
  description?: string;
  onOpenSync: () => void;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 md:p-12 text-center space-y-4 max-w-2xl mx-auto">
      <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center mx-auto">
        <Layers className="w-6 h-6 text-amber-400" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-xl font-bold text-white font-display">
          Sync {subjectTitle} from Google Classroom
        </h3>
        <p className="text-xs md:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
          {description ||
            `We only show your real ${subjectTitle} Google Classroom chapters, PDFs, slides, and assignments—zero made-up or extra topics.`}
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenSync}
        className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition inline-flex items-center gap-2"
      >
        <Layers className="w-4 h-4" />
        Sync {subjectTitle} Classroom Files
      </button>
    </div>
  );
}

export function ChapterQuizEmptyCard({
  chapterLabel,
  building,
  error,
  onBuild,
}: {
  chapterLabel: string;
  building: boolean;
  error?: string | null;
  onBuild: () => void;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-4 max-w-xl mx-auto">
      <div className="space-y-1">
        <h3 className="text-lg font-bold text-white font-display">
          No Quiz Built Yet for &ldquo;{chapterLabel}&rdquo;
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Build questions strictly from your synced Classroom files for this exact chapter—nothing from other topics or outside sources.
        </p>
      </div>
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}
      <button
        type="button"
        disabled={building}
        onClick={onBuild}
        className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-semibold text-white transition inline-flex items-center gap-2"
      >
        {building ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Building from Classroom Files...
          </>
        ) : (
          <>
            <Sparkles className="w-3.5 h-3.5" /> Build Quiz for {chapterLabel}
          </>
        )}
      </button>
    </div>
  );
}

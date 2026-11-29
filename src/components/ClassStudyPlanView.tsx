import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Layers,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  StudyNoteSection,
  SyncedSubjectBundle,
  UserLearnerProfile,
  cleanTopicName,
  getCanonicalTopicsForBundle,
  isSlideOrPdfAttachment,
  mergeStudyNotesWithSlides,
  resolveTopicToCanonical,
  sortChapterLabels,
} from '../data/scaHubData';

export interface StudyPlanSectionItem {
  number: number;
  title: string;
  desc: string;
  meta: string;
  onOpen: () => void;
}

interface ClassStudyPlanViewProps {
  subjectTitle: string;
  unitLabel: string;
  summaryText: string;
  notes?: StudyNoteSection[];
  syncedBundle?: SyncedSubjectBundle;
  learnerProfile?: UserLearnerProfile | null;
  sections: StudyPlanSectionItem[];
  onStartKahoot: (topicOrPdf?: string, isPdf?: boolean) => void;
  onStudyTopicNotes: (topicOrPdf?: string) => void;
  onOpenSync: () => void;
}

export default function ClassStudyPlanView({
  subjectTitle,
  unitLabel,
  summaryText,
  notes = [],
  syncedBundle,
  learnerProfile,
  sections,
  onStartKahoot,
  onStudyTopicNotes,
  onOpenSync,
}: ClassStudyPlanViewProps) {
  const canonicalTopics = useMemo(
    () => getCanonicalTopicsForBundle(syncedBundle),
    [syncedBundle]
  );

  const pdfAttachments = useMemo(
    () =>
      (syncedBundle?.attachmentsMeta || []).filter((a) =>
        isSlideOrPdfAttachment(a)
      ),
    [syncedBundle]
  );

  const mergedNotes = useMemo(() => {
    if (syncedBundle) {
      return mergeStudyNotesWithSlides(syncedBundle);
    }
    return notes.map((n) => ({ ...n, sourceKind: 'ai' as const }));
  }, [syncedBundle, notes]);

  const chapters = useMemo(() => {
    const map = new Map<
      string,
      {
        chapter: string;
        noteCount: number;
        pdfCount: number;
        sampleTitles: string[];
      }
    >();

    const ensure = (ch: string) => {
      if (!map.has(ch)) {
        map.set(ch, { chapter: ch, noteCount: 0, pdfCount: 0, sampleTitles: [] });
      }
      return map.get(ch)!;
    };

    for (const tp of canonicalTopics) {
      ensure(tp);
    }

    for (const n of mergedNotes) {
      const ch =
        canonicalTopics.length > 0
          ? resolveTopicToCanonical(n.topic, canonicalTopics, n.title)
          : cleanTopicName(n.topic) || 'Class Materials';
      const entry = ensure(ch);
      entry.noteCount += 1;
      if (entry.sampleTitles.length < 2) {
        entry.sampleTitles.push(n.title.replace(/\(PDF \/ Slides\)/i, '').trim());
      }
    }

    for (const att of pdfAttachments) {
      const ch =
        canonicalTopics.length > 0
          ? resolveTopicToCanonical(att.topic, canonicalTopics, att.title)
          : cleanTopicName(att.topic) || 'Class Materials';
      const entry = ensure(ch);
      entry.pdfCount += 1;
      if (entry.sampleTitles.length < 2) {
        entry.sampleTitles.push(att.title.replace(/\.(pdf|pptx?)$/i, '').trim());
      }
    }

    const keys =
      canonicalTopics.length > 0
        ? [
            ...canonicalTopics.filter((t) => map.has(t)),
            ...sortChapterLabels(Array.from(map.keys()).filter((k) => !canonicalTopics.includes(k))),
          ]
        : sortChapterLabels(Array.from(map.keys()));

    return keys.map((k) => map.get(k)!);
  }, [mergedNotes, pdfAttachments, canonicalTopics]);

  return (
    <div className="space-y-6">
      {/* Structured Chapter / Unit Study Plan Hero Card */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2.5">
          <div className="text-xs text-amber-400 font-semibold flex flex-wrap items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{unitLabel}</span>
            {learnerProfile && (
              <span className="text-emerald-400">
                · Personalized for {learnerProfile.learnerStyle} learning
              </span>
            )}
          </div>
          <h3 className="text-2xl font-bold text-white font-display">
            {syncedBundle ? `${syncedBundle.courseName} Study Plan` : `${subjectTitle} Study Plan`}
          </h3>
          <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
            {syncedBundle?.studyGuide?.summary || summaryText}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onStartKahoot(undefined, false)}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap"
          >
            <Zap className="w-4 h-4" /> Play Kahoot Blitz
          </button>
          <button
            type="button"
            onClick={() => onStudyTopicNotes(undefined)}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-amber-400" /> Study By Chapter
          </button>
          {!syncedBundle && (
            <button
              type="button"
              onClick={onOpenSync}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap"
            >
              <Layers className="w-4 h-4" /> Sync Classroom PDFs
            </button>
          )}
        </div>
      </div>

      {/* Organized by Chapter Breakdown */}
      {chapters.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              Organized by Chapter ({chapters.length})
            </h4>
            <span className="text-xs text-slate-400">Jump straight into any chapter</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {chapters.map((ch) => (
              <div
                key={ch.chapter}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-400">{ch.chapter}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {[
                        ch.noteCount ? `${ch.noteCount} notes` : null,
                        ch.pdfCount ? `${ch.pdfCount} slides/PDFs` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Unit topic'}
                    </span>
                  </div>
                  {ch.sampleTitles.length > 0 && (
                    <div className="text-xs font-medium text-slate-200 line-clamp-2 leading-relaxed">
                      {ch.sampleTitles.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onStudyTopicNotes(ch.chapter)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                  >
                    Open Chapter
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartKahoot(ch.chapter, true)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-xs font-semibold text-white transition inline-flex items-center gap-1"
                  >
                    <Zap className="w-3 h-3" /> Kahoot
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* What to Study Numbered Checklist */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            What to Study ({sections.length} Tailored Tools)
          </h4>
          <span className="text-xs text-slate-400">Built specifically for {subjectTitle}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sections.map((sec) => (
            <button
              key={sec.number}
              type="button"
              onClick={sec.onOpen}
              className="text-left group rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 p-5 flex items-start justify-between gap-4 transition"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                  {sec.number}
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-bold text-white group-hover:text-amber-300 transition">
                    {sec.title}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{sec.desc}</p>
                  <div className="text-[11px] font-medium text-amber-400/90 pt-0.5">{sec.meta}</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 shrink-0 mt-1 transition" />
            </button>
          ))}
        </div>
      </div>

      {/* Synced Course PDFs & Slides Launcher */}
      {syncedBundle && pdfAttachments.length > 0 && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-rose-400" />
                Synced Slides &amp; PDFs ({pdfAttachments.length})
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Pick any pulled Classroom slide deck or PDF to read its chapter notes or launch a Kahoot round on it.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pdfAttachments.map((att) => {
              const ch =
                canonicalTopics.length > 0
                  ? resolveTopicToCanonical(att.topic, canonicalTopics, att.title)
                  : cleanTopicName(att.topic) || 'Class Materials';
              return (
                <div
                  key={att.id}
                  className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-[10px] font-bold text-rose-300 shrink-0">
                        {ch}
                      </span>
                      <div className="text-sm font-semibold text-white truncate">{att.title}</div>
                    </div>
                    {att.textPreview && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{att.textPreview}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onStudyTopicNotes(ch)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                    >
                      Read Chapter Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartKahoot(att.title, true)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition inline-flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" /> Play Kahoot
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}


import React, { useState, useEffect, useRef } from 'react';
import type { User } from 'firebase/auth';
import {
  RefreshCw,
  CheckCircle2,
  BookOpen,
  ExternalLink,
  LogOut,
  AlertCircle,
  Layers,
  FileText,
  Sparkles,
  Info,
  UserCheck,
} from 'lucide-react';
import {
  ClassroomCourse,
  SubjectKey,
  SyncedSubjectBundle,
  UserLearnerProfile,
  buildSlideNotesFromBundle,
  detectSubjectFromCourseName,
  getCanonicalTopicsForBundle,
  normalizeStudyGuideToTopics,
} from '../data/scaHubData';

interface ClassroomSyncPanelProps {
  user: User | null;
  accessToken: string | null;
  learnerProfile?: UserLearnerProfile | null;
  syncAllTrigger?: number;
  onSignIn: (forceSelectAccount?: boolean) => Promise<string | null>;
  onSignOut: () => Promise<void>;
  onTokenExpired: () => void;
  syncedBundles: Partial<Record<SubjectKey, SyncedSubjectBundle>>;
  onSaveBundle: (bundle: SyncedSubjectBundle) => Promise<void>;
  onJumpToSubject: (subject: SubjectKey) => void;
}

export function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button shrink-0"
    >
      <div className="gsi-material-button-state"></div>
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            ></path>
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            ></path>
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            ></path>
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            ></path>
            <path fill="none" d="M0 0h48v48H0z"></path>
          </svg>
        </div>
        <span className="gsi-material-button-contents">{label}</span>
        <span style={{ display: 'none' }}>{label}</span>
      </div>
    </button>
  );
}

export default function ClassroomSyncPanel({
  user,
  accessToken,
  learnerProfile,
  syncAllTrigger = 0,
  onSignIn,
  onSignOut,
  onTokenExpired,
  syncedBundles,
  onSaveBundle,
  onJumpToSubject,
}: ClassroomSyncPanelProps) {
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [courseSubjects, setCourseSubjects] = useState<Record<string, SubjectKey>>({});
  const [loadingCourses, setLoadingCourses] = useState<boolean>(false);
  const [syncingCourseId, setSyncingCourseId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<string>('');
  const [syncCompleteMsg, setSyncCompleteMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [showVerificationInfo, setShowVerificationInfo] = useState<boolean>(false);

  const lastTriggerRef = useRef<number>(0);

  const loadCourses = async (tokenToUse: string): Promise<ClassroomCourse[]> => {
    setLoadingCourses(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/classroom/courses', {
        headers: { Authorization: `Bearer ${tokenToUse}` },
      });
      const data = await res.json();
      if (res.status === 401) {
        onTokenExpired();
        throw new Error(data.error || 'Google Classroom session expired. Click "Sync All PDFs & Files" to refresh.');
      }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load Google Classroom courses.');
      }
      const fetched: ClassroomCourse[] = data.courses || [];
      setCourses(fetched);
      const defaults: Record<string, SubjectKey> = {};
      for (const c of fetched) {
        defaults[c.id] = detectSubjectFromCourseName(c.name);
      }
      setCourseSubjects((prev) => ({ ...defaults, ...prev }));
      return fetched;
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to reach Google Classroom.');
      return [];
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      loadCourses(accessToken);
    } else {
      setCourses([]);
    }
  }, [accessToken]);

  const handleConnectClick = async (forceSelectAccount = false): Promise<string | null> => {
    setSigningIn(true);
    setErrorMsg(null);
    setSyncCompleteMsg(null);
    try {
      const tok = await onSignIn(forceSelectAccount);
      return tok;
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google sign-in was cancelled or failed.');
      return null;
    } finally {
      setSigningIn(false);
    }
  };

  const syncSingleCourse = async (course: ClassroomCourse, tokenOverride?: string) => {
    const tokenToUse = tokenOverride || accessToken;
    if (!tokenToUse) {
      setErrorMsg('Please connect Google Classroom first to pull your PDFs and notes.');
      return;
    }

    const subject = courseSubjects[course.id] || detectSubjectFromCourseName(course.name);
    setSyncingCourseId(course.id);
    setErrorMsg(null);
    setSyncCompleteMsg(null);
    setSyncProgress(`Pulling all posts, notes, and PDFs for ${course.name}...`);

    try {
      const syncRes = await fetch('/api/classroom/sync-course', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenToUse}`,
        },
        body: JSON.stringify({ courseId: course.id, courseName: course.name }),
      });
      const syncData = await syncRes.json();
      if (syncRes.status === 401) {
        onTokenExpired();
        throw new Error(syncData.error || 'Google token expired. Click Sync All PDFs again.');
      }
      if (!syncRes.ok) {
        throw new Error(syncData.error || `Failed to sync ${course.name}`);
      }

      const textChunks: string[] = [];
      for (const it of syncData.items || []) {
        const header = `[${it.kind.toUpperCase()}] ${it.title}${it.topic ? ` (Exact Classroom Topic: ${it.topic})` : ' (Exact Classroom Topic: Class Materials)'}${it.dueDate ? ` [Due: ${it.dueDate}]` : ''}`;
        textChunks.push(`${header}\n${it.description || ''}`);
      }
      const binaryAttachments: Array<{ mimeType: string; inlineBase64: string; title: string }> = [];
      for (const att of syncData.attachments || []) {
        if (att.textContent) {
          textChunks.push(
            `[${att.isPdf ? 'EXTRACTED PDF' : 'ATTACHED FILE'}: ${att.title} | Exact Classroom Topic: ${att.topic || 'Class Materials'}]\n${att.textContent}`
          );
        }
        if (att.inlineBase64 && att.mimeType) {
          binaryAttachments.push({
            mimeType: att.mimeType,
            inlineBase64: att.inlineBase64,
            title: att.title,
          });
        }
      }

      const attachmentsMeta = (syncData.attachments || []).map((a: any) => ({
        id: a.id,
        title: a.title,
        mimeType: a.mimeType,
        topic: a.topic,
        url: a.url,
        isPdf: Boolean(a.isPdf || a.mimeType === 'application/pdf'),
        textPreview: a.textContent ? String(a.textContent).slice(0, 3500) : undefined,
      }));

      const draftBundle: SyncedSubjectBundle = {
        subject,
        courseId: course.id,
        courseName: course.name,
        syncedAt: 'Just now',
        topics: syncData.topics || [],
        items: syncData.items || [],
        attachmentsMeta,
      };
      const canonicalTopics = getCanonicalTopicsForBundle(draftBundle);

      const combinedText = textChunks.join('\n\n---\n\n');
      let studyGuide = undefined;

      if (combinedText.trim().length > 20 || binaryAttachments.length > 0) {
        setSyncProgress(
          `Organizing ${subject} chapters & study notes for ${course.name}...`
        );
        try {
          const genRes = await fetch('/api/study/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              courseName: course.name,
              subject,
              classroomTopics: canonicalTopics,
              rawResourcesText: combinedText,
              binaryAttachments,
              learnerStyle: learnerProfile?.learnerStyle,
              studyGoal: learnerProfile?.studyGoal,
              includeOptionalFlashcards: learnerProfile?.preferredQuizMode === 'flashcards',
            }),
          });
          const genData = await genRes.json();
          if (!genRes.ok) {
            throw new Error(genData.error || 'AI rate limit reached; saving extracted Classroom files directly.');
          }
          studyGuide = normalizeStudyGuideToTopics(genData, canonicalTopics);
        } catch (aiErr: any) {
          const directNotes = buildSlideNotesFromBundle(draftBundle);
          studyGuide = {
            summary: `${course.name}: Saved ${attachmentsMeta.length} class files organized directly under your Google Classroom topics.`,
            notes: directNotes,
            flashcards: [],
            practiceQuestions: [],
            mapQuiz: { detected: false, title: '', region: 'world', instructions: '', targets: [] },
          };
          setErrorMsg(aiErr?.message || null);
        }
      }

      const bundle: SyncedSubjectBundle = {
        ...draftBundle,
        syncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        studyGuide,
      };

      await onSaveBundle(bundle);
      setSyncProgress('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sync course.');
      setSyncProgress('');
    } finally {
      setSyncingCourseId(null);
    }
  };

  const handleSyncAllPdfsAndFiles = async () => {
    setSyncingAll(true);
    setErrorMsg(null);
    setSyncCompleteMsg(null);
    try {
      let tokenToUse = accessToken;
      let courseList = courses;

      if (!tokenToUse) {
        setSyncProgress(
          user?.email
            ? `Connecting Classroom for ${user.email}...`
            : 'Opening Google Classroom sign-in...'
        );
        tokenToUse = await handleConnectClick(false);
        if (!tokenToUse) {
          setSyncProgress('');
          return;
        }
        courseList = await loadCourses(tokenToUse);
      } else if (courseList.length === 0) {
        courseList = await loadCourses(tokenToUse);
      }

      if (courseList.length === 0) {
        setErrorMsg('No active Google Classroom courses were found for this Google account.');
        return;
      }

      for (let i = 0; i < courseList.length; i++) {
        const c = courseList[i];
        setSyncProgress(`Syncing PDFs & files (${i + 1}/${courseList.length}): ${c.name}...`);
        await syncSingleCourse(c, tokenToUse);
      }
      setSyncCompleteMsg(`Synced all ${courseList.length} classes, PDFs, and study guides!`);
    } finally {
      setSyncingAll(false);
      setSyncProgress('');
    }
  };

  useEffect(() => {
    if (syncAllTrigger > 0 && syncAllTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = syncAllTrigger;
      handleSyncAllPdfsAndFiles();
    }
  }, [syncAllTrigger]);

  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-bold text-white font-display">
              Google Classroom &amp; PDF Sync
            </h3>
            {user && (
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-[11px] font-semibold text-emerald-300 inline-flex items-center gap-1">
                <UserCheck className="w-3 h-3" /> Auto-Signed In ({user.email || user.displayName})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            1-click sync pulls every class PDF, Google Doc, Slide deck, and assignment into organized unit study plans and Kahoot quizzes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSyncAllPdfsAndFiles}
            disabled={syncingAll || syncingCourseId !== null || signingIn}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-semibold text-white transition flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
            {syncingAll ? 'Syncing All PDFs & Files...' : 'Sync All PDFs & Files from Classroom'}
          </button>

          {!user ? (
            <GoogleSignInButton
              onClick={() => handleConnectClick(true)}
              disabled={signingIn}
              label="Sign in with Google"
            />
          ) : (
            <>
              {accessToken && (
                <button
                  type="button"
                  onClick={() => loadCourses(accessToken)}
                  disabled={loadingCourses}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingCourses ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              )}
              <button
                type="button"
                onClick={() => handleConnectClick(true)}
                disabled={signingIn}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition whitespace-nowrap"
              >
                Switch Account
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 transition"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Honest Explanation of Google OAuth Testing/Unverified App Screen */}
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs text-slate-300 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-slate-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Seeing &ldquo;Google hasn&rsquo;t verified this app&rdquo; when connecting Google Classroom?
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowVerificationInfo((v) => !v)}
            className="text-amber-400 hover:text-amber-300 font-semibold shrink-0"
          >
            {showVerificationInfo ? 'Hide steps' : 'How to continue'}
          </button>
        </div>
        {showVerificationInfo && (
          <div className="text-[11px] text-slate-400 leading-relaxed space-y-1 pt-1 border-t border-slate-800/80">
            <p>
              Because Google Classroom and Google Drive scopes require Google Cloud OAuth verification for public publishing, Google shows a verification warning while the OAuth consent screen is in Testing mode.
            </p>
            <p>
              • <strong className="text-slate-200">For students/testers:</strong> Click <strong className="text-amber-300">Advanced</strong> → <strong className="text-amber-300">Go to Study Hub (unsafe)</strong> and grant read-only Classroom &amp; Drive permission. Your login stays remembered automatically on this browser afterward!
            </p>
            <p>
              • <strong className="text-slate-200">To remove the warning permanently:</strong> In Google Cloud Console → <em>Google Auth Platform / OAuth Consent Screen</em>, add trusted testers, set the app to <em>Internal</em> (for a school Workspace org), or submit it for Google OAuth verification.
            </p>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 flex items-start gap-2.5 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      {syncCompleteMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 flex items-center gap-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{syncCompleteMsg}</span>
        </div>
      )}

      {syncProgress && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 flex items-center gap-2.5 text-xs text-amber-200">
          <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
          <span>{syncProgress}</span>
        </div>
      )}

      {!accessToken ? (
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-white">
              {user
                ? `Welcome back, ${user.displayName || 'Student'}! Your account & saved PDFs are loaded.`
                : 'Sign in once with Google — stay signed in automatically'}
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              {user
                ? 'Your saved study plans, notes, and previously synced PDFs are ready in every class above. Click "Sync All PDFs & Files from Classroom" whenever you want to pull new teacher posts.'
                : 'Any student can log in with their Google account. Once signed in, your browser remembers you automatically and syncs PDFs, docs, and unit notes across all 6 subjects.'}
            </p>
          </div>
        </div>
      ) : loadingCourses ? (
        <div className="py-8 text-center text-xs text-slate-400">Loading your Google Classroom courses...</div>
      ) : courses.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400">
          No active Google Classroom courses were found for this account. Try refreshing or switching to your school Google account.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => {
            const assignedSubject = courseSubjects[course.id] || detectSubjectFromCourseName(course.name);
            const isSyncing = syncingCourseId === course.id;
            const existingBundle = syncedBundles[assignedSubject];
            const isThisCourseSynced = existingBundle?.courseId === course.id;
            const pdfCount = isThisCourseSynced
              ? (existingBundle?.attachmentsMeta || []).filter(
                  (a) => a.isPdf || a.mimeType === 'application/pdf' || a.title.toLowerCase().endsWith('.pdf')
                ).length
              : 0;

            return (
              <div
                key={course.id}
                className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{course.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {[course.section, course.room].filter(Boolean).join(' · ') || 'Google Classroom'}
                      {isThisCourseSynced ? ` · ${pdfCount} PDFs synced` : ''}
                    </div>
                  </div>
                  {course.alternateLink && (
                    <a
                      href={course.alternateLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-400 hover:text-white p-1"
                      title="Open in Google Classroom"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <select
                    value={assignedSubject}
                    onChange={(e) =>
                      setCourseSubjects((prev) => ({
                        ...prev,
                        [course.id]: e.target.value as SubjectKey,
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                    aria-label={`Assign subject for ${course.name}`}
                  >
                    <option value="spanish">Spanish Hub</option>
                    <option value="math">Math Hub</option>
                    <option value="english">English Hub</option>
                    <option value="global">Global Studies Hub</option>
                    <option value="bible">Bible Hub</option>
                    <option value="biology">Biology Hub</option>
                  </select>

                  <div className="flex items-center gap-2">
                    {isThisCourseSynced && (
                      <button
                        type="button"
                        onClick={() => onJumpToSubject(assignedSubject)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-semibold hover:bg-emerald-900/60 transition flex items-center gap-1 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Open Class
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={syncingCourseId !== null || syncingAll}
                      onClick={() => syncSingleCourse(course)}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {isSyncing ? 'Syncing...' : isThisCourseSynced ? 'Re-Sync' : 'Sync PDFs & Build'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Summary of Already Synced Subjects */}
      {Object.values(syncedBundles).some(Boolean) && (
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <span className="text-slate-400 font-medium flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Your Saved Class Guides:
          </span>
          {(Object.values(syncedBundles) as SyncedSubjectBundle[]).filter(Boolean).map((b) => {
            const pdfs = (b.attachmentsMeta || []).filter(
              (a) => a.isPdf || a.mimeType === 'application/pdf' || a.title.toLowerCase().endsWith('.pdf')
            ).length;
            return (
              <button
                key={`${b.subject}-${b.courseId}`}
                type="button"
                onClick={() => onJumpToSubject(b.subject)}
                className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-xs text-slate-200 transition inline-flex items-center gap-1.5"
              >
                <FileText className="w-3 h-3 text-rose-400" />
                {b.courseName} · {pdfs} PDFs · {b.items.length} posts
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

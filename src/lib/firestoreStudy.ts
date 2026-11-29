import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebaseAuth';
import type {
  LearnerStyle,
  PreferredQuizMode,
  SubjectKey,
  SyncedSubjectBundle,
  UserLearnerProfile,
} from '../data/scaHubData';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function subscribeToLearnerProfile(
  uid: string,
  onLoaded: (profile: UserLearnerProfile | null) => void,
  onError?: (err: Error) => void
) {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onLoaded(null);
        return;
      }
      const d = snap.data();
      onLoaded({
        uid: String(d.uid || uid),
        email: String(d.email || ''),
        displayName: String(d.displayName || 'Student'),
        learnerStyle: (d.learnerStyle as LearnerStyle) || 'practice',
        preferredQuizMode: (d.preferredQuizMode as PreferredQuizMode) || 'mixed',
        studyGoal: d.studyGoal ? String(d.studyGoal) : undefined,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveLearnerProfile(
  user: User,
  input: {
    learnerStyle: LearnerStyle;
    preferredQuizMode: PreferredQuizMode;
    studyGoal?: string;
  }
): Promise<void> {
  const safeUid = sanitizeId(user.uid, 'user');
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  const safeEmail = (user.email || '').slice(0, 320);
  const safeName = (user.displayName || 'Student').slice(0, 120);
  const safeGoal = (input.studyGoal || '').trim().slice(0, 200);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const payload: Record<string, any> = {
        uid: safeUid,
        email: safeEmail,
        displayName: safeName,
        learnerStyle: input.learnerStyle,
        preferredQuizMode: input.preferredQuizMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeGoal) {
        payload.studyGoal = safeGoal;
      }
      await setDoc(ref, payload);
    } else {
      const payload: Record<string, any> = {
        displayName: safeName,
        email: safeEmail,
        learnerStyle: input.learnerStyle,
        preferredQuizMode: input.preferredQuizMode,
        updatedAt: serverTimestamp(),
      };
      if (safeGoal) {
        payload.studyGoal = safeGoal;
      }
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToUserSubjects(
  uid: string,
  onLoaded: (bundles: Partial<Record<SubjectKey, SyncedSubjectBundle>>) => void,
  onError?: (err: Error) => void
) {
  const path = `users/${uid}/subjects`;
  const q = query(collection(db, 'users', uid, 'subjects'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const result: Partial<Record<SubjectKey, SyncedSubjectBundle>> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as any;
        const subject = data.subject as SubjectKey;
        if (subject) {
          result[subject] = {
            subject,
            courseId: String(data.courseId || ''),
            courseName: String(data.courseName || ''),
            syncedAt: String(data.syncedAt || ''),
            topics: Array.isArray(data.topics) ? data.topics : [],
            items: Array.isArray(data.items) ? data.items : [],
            attachmentsMeta: Array.isArray(data.attachmentsMeta) ? data.attachmentsMeta : [],
            studyGuide: data.studyGuide || undefined,
          };
        }
      });
      onLoaded(result);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

function sanitizeBundleForFirestore(uid: string, bundle: SyncedSubjectBundle) {
  const safeTopics = (bundle.topics || []).slice(0, 50).map((t) => String(t).slice(0, 120));

  const safeItems = (bundle.items || []).slice(0, 100).map((it) => ({
    id: String(it.id || '').slice(0, 128),
    kind: it.kind,
    title: String(it.title || 'Post').slice(0, 200),
    description: String(it.description || '').slice(0, 1500),
    ...(it.topic ? { topic: String(it.topic).slice(0, 120) } : {}),
    ...(it.dueDate ? { dueDate: String(it.dueDate).slice(0, 40) } : {}),
    ...(it.updatedAt ? { updatedAt: String(it.updatedAt).slice(0, 60) } : {}),
    links: (it.links || []).slice(0, 10).map((l) => ({
      title: String(l.title || 'Link').slice(0, 160),
      url: String(l.url || '').slice(0, 500),
      kind: String(l.kind || 'link').slice(0, 32),
    })),
    driveIds: (it.driveIds || []).slice(0, 12).map((d) => ({
      id: String(d.id || '').slice(0, 128),
      title: String(d.title || 'File').slice(0, 160),
    })),
  }));

  const safeAttachments = (bundle.attachmentsMeta || []).slice(0, 60).map((att) => ({
    id: String(att.id || '').slice(0, 128),
    title: String(att.title || 'Attachment').slice(0, 200),
    mimeType: String(att.mimeType || 'application/octet-stream').slice(0, 120),
    ...(att.topic ? { topic: String(att.topic).slice(0, 120) } : {}),
    ...(att.url ? { url: String(att.url).slice(0, 500) } : {}),
    ...(att.textPreview ? { textPreview: String(att.textPreview).slice(0, 3500) } : {}),
    ...(att.isPdf !== undefined ? { isPdf: Boolean(att.isPdf) } : {}),
  }));

  const safeStudyGuide = bundle.studyGuide
    ? {
        summary: String(bundle.studyGuide.summary || '').slice(0, 1800),
        notes: (bundle.studyGuide.notes || []).slice(0, 20).map((n) => ({
          title: String(n.title || '').slice(0, 180),
          topic: String(n.topic || '').slice(0, 100),
          bullets: (n.bullets || []).slice(0, 12).map((b) => String(b).slice(0, 500)),
        })),
        flashcards: (bundle.studyGuide.flashcards || []).slice(0, 40).map((c) => ({
          front: String(c.front || '').slice(0, 300),
          back: String(c.back || '').slice(0, 600),
          category: String(c.category || 'Concept').slice(0, 80),
        })),
        practiceQuestions: (bundle.studyGuide.practiceQuestions || []).slice(0, 25).map((q) => ({
          question: String(q.question || '').slice(0, 600),
          options: (q.options || []).slice(0, 6).map((o) => String(o).slice(0, 300)),
          correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
          ...(q.answerText ? { answerText: String(q.answerText).slice(0, 200) } : {}),
          ...(q.hint ? { hint: String(q.hint).slice(0, 400) } : {}),
          ...(q.steps ? { steps: q.steps.slice(0, 10).map((s) => String(s).slice(0, 300)) } : {}),
          explanation: String(q.explanation || '').slice(0, 600),
          ...(q.difficulty ? { difficulty: String(q.difficulty).slice(0, 40) } : {}),
          ...(q.topic ? { topic: String(q.topic).slice(0, 120) } : {}),
        })),
        ...(bundle.studyGuide.mapQuiz
          ? {
              mapQuiz: {
                detected: Boolean(bundle.studyGuide.mapQuiz.detected),
                title: String(bundle.studyGuide.mapQuiz.title || 'Map Quiz').slice(0, 160),
                region: String(bundle.studyGuide.mapQuiz.region || 'world').slice(0, 60),
                instructions: String(bundle.studyGuide.mapQuiz.instructions || '').slice(0, 400),
                targets: (bundle.studyGuide.mapQuiz.targets || []).slice(0, 35).map((t) => ({
                  country: String(t.country || '').slice(0, 100),
                  capitalOrClue: String(t.capitalOrClue || '').slice(0, 200),
                })),
              },
            }
          : {}),
      }
    : undefined;

  return {
    ownerId: uid,
    subject: bundle.subject,
    courseId: sanitizeId(bundle.courseId, 'course'),
    courseName: String(bundle.courseName || 'Course').slice(0, 200),
    syncedAt: String(bundle.syncedAt || 'Just now').slice(0, 80),
    topics: safeTopics,
    items: safeItems,
    attachmentsMeta: safeAttachments,
    ...(safeStudyGuide ? { studyGuide: safeStudyGuide } : {}),
  };
}

export async function saveUserSubjectBundle(uid: string, bundle: SyncedSubjectBundle): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const path = `users/${safeUid}/subjects/${bundle.subject}`;
  const ref = doc(db, 'users', safeUid, 'subjects', bundle.subject);
  const sanitized = sanitizeBundleForFirestore(safeUid, bundle);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      const updatePayload: Record<string, any> = {
        courseId: sanitized.courseId,
        courseName: sanitized.courseName,
        syncedAt: sanitized.syncedAt,
        topics: sanitized.topics,
        items: sanitized.items,
        attachmentsMeta: sanitized.attachmentsMeta,
        updatedAt: serverTimestamp(),
      };
      if (sanitized.studyGuide) {
        updatePayload.studyGuide = sanitized.studyGuide;
      }
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

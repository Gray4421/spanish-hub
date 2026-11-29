import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 3
) {
  let lastErr: any;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || '');
      const status = err?.status || err?.code;
      const isTransient =
        status === 429 ||
        status === 503 ||
        status === 500 ||
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand');
      if (!isTransient || attempt === maxAttempts - 1) {
        throw err;
      }
      const delay = 700 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

function parseJsonResponse<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  if (!cleaned) return fallback;
  return JSON.parse(cleaned) as T;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice('Bearer '.length).trim() || null;
}

async function googleFetchJson(url: string, accessToken: string): Promise<any> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Google API error (${res.status})`);
    (err as any).status = res.status;
    throw err;
  }
  return data;
}

async function fetchAllClassroomPages(
  baseUrl: string,
  arrayKey: string,
  accessToken: string,
  maxPages = 6
): Promise<any[]> {
  const combined: any[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const pagedUrl = pageToken
      ? `${baseUrl}${sep}pageToken=${encodeURIComponent(pageToken)}`
      : baseUrl;
    const res = await googleFetchJson(pagedUrl, accessToken);
    if (Array.isArray(res?.[arrayKey])) {
      combined.push(...res[arrayKey]);
    }
    pageToken = res?.nextPageToken;
    if (!pageToken) break;
  }
  return combined;
}

function extractDriveIdFromUrl(url: string): string | null {
  const match =
    url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

interface ExtractedAttachment {
  id: string;
  title: string;
  mimeType: string;
  isPdf?: boolean;
  topic?: string;
  textContent?: string;
  inlineBase64?: string;
  url?: string;
}

async function extractDriveAttachment(
  fileId: string,
  fallbackTitle: string,
  topic: string | undefined,
  accessToken: string
): Promise<ExtractedAttachment | null> {
  try {
    const meta = await googleFetchJson(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,webViewLink&supportsAllDrives=true`,
      accessToken
    );

    const mimeType: string = meta.mimeType || 'application/octet-stream';
    const title: string = meta.name || fallbackTitle || 'Untitled File';
    const url: string | undefined = meta.webViewLink;
    const isPdf = mimeType === 'application/pdf' || title.toLowerCase().endsWith('.pdf');
    const fileSize = Number(meta.size || 0);

    if (mimeType === 'application/vnd.google-apps.document') {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const textContent = (await res.text()).slice(0, 15000);
        return { id: fileId, title, mimeType, isPdf: false, topic, textContent, url };
      }
    } else if (mimeType === 'application/vnd.google-apps.presentation') {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const textContent = (await res.text()).slice(0, 15000);
        return { id: fileId, title, mimeType, isPdf: false, topic, textContent, url };
      }
    } else if (mimeType === 'application/vnd.google-apps.spreadsheet') {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/csv`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const textContent = (await res.text()).slice(0, 10000);
        return { id: fileId, title, mimeType, isPdf: false, topic, textContent, url };
      }
    } else if (mimeType.startsWith('text/') || mimeType === 'application/json') {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const textContent = (await res.text()).slice(0, 12000);
        return { id: fileId, title, mimeType, isPdf: false, topic, textContent, url };
      }
    } else if (
      (isPdf ||
        mimeType === 'image/png' ||
        mimeType === 'image/jpeg' ||
        mimeType === 'image/webp') &&
      fileSize <= 12000000
    ) {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        return {
          id: fileId,
          title,
          mimeType: isPdf ? 'application/pdf' : mimeType,
          isPdf,
          topic,
          inlineBase64: buf.toString('base64'),
          url,
        };
      }
    }

    return { id: fileId, title, mimeType, isPdf, topic, url };
  } catch {
    return null;
  }
}

async function extractPdfBatchWithGemini(
  pdfs: ExtractedAttachment[],
  courseName: string
): Promise<Map<string, string>> {
  const summaries = new Map<string, string>();
  if (pdfs.length === 0) return summaries;

  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch {
    return summaries;
  }

  for (let i = 0; i < pdfs.length; i += 3) {
    const batch = pdfs.slice(i, i + 3);
    const parts: any[] = [
      {
        text: `Extract the complete educational slide/chapter content from each attached PDF or exported slide deck in "${courseName}".
Include chapter titles, slide headers, key bullet points, historical dates, people, places, formulas, vocabulary, and definitions directly from the pages.
Return a JSON array of objects, one per attached PDF in the exact same order, with "index" (0..${batch.length - 1}), "title", and "extractedText" (structured slide-by-slide/chapter notes up to 3800 characters per PDF).`,
      },
    ];
    for (let idx = 0; idx < batch.length; idx++) {
      const pdf = batch[idx];
      if (!pdf.inlineBase64) continue;
      parts.push({ text: `PDF #${idx}: ${pdf.title}${pdf.topic ? ` (Topic: ${pdf.topic})` : ''}` });
      parts.push({
        inlineData: {
          mimeType: 'application/pdf',
          data: pdf.inlineBase64,
        },
      });
    }

    try {
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['index', 'title', 'extractedText'],
              properties: {
                index: { type: Type.INTEGER },
                title: { type: Type.STRING },
                extractedText: { type: Type.STRING },
              },
            },
          },
        },
      });
      const parsed = parseJsonResponse<any[]>(response.text, []);
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          const target = batch[Number(row.index)] || batch.find((b) => b.title === row.title);
          if (target && row.extractedText) {
            summaries.set(target.id, String(row.extractedText));
          }
        }
      }
    } catch {
      // Continue remaining batches
    }
  }

  return summaries;
}

function collectMaterialsSummary(
  materials: any[] | undefined,
  textToScan = ''
): {
  links: Array<{ title: string; url: string; kind: string }>;
  driveIds: Array<{ id: string; title: string }>;
} {
  const links: Array<{ title: string; url: string; kind: string }> = [];
  const driveIds: Array<{ id: string; title: string }> = [];
  const seenLocal = new Set<string>();

  if (Array.isArray(materials)) {
    for (const m of materials) {
      if (m.driveFile?.driveFile?.id) {
        const id = m.driveFile.driveFile.id;
        const fileTitle = m.driveFile.driveFile.title || 'Drive File';
        const isPdf = fileTitle.toLowerCase().endsWith('.pdf');
        if (!seenLocal.has(id)) {
          seenLocal.add(id);
          driveIds.push({ id, title: fileTitle });
        }
        if (m.driveFile.driveFile.alternateLink) {
          links.push({
            title: fileTitle,
            url: m.driveFile.driveFile.alternateLink,
            kind: isPdf ? 'pdf' : 'drive',
          });
        }
      } else if (m.link?.url) {
        links.push({
          title: m.link.title || m.link.url,
          url: m.link.url,
          kind: m.link.url.toLowerCase().includes('.pdf') ? 'pdf' : 'link',
        });
        const embeddedId = extractDriveIdFromUrl(m.link.url);
        if (embeddedId && !seenLocal.has(embeddedId)) {
          seenLocal.add(embeddedId);
          driveIds.push({ id: embeddedId, title: m.link.title || 'Linked Drive File' });
        }
      } else if (m.youtubeVideo?.alternateLink) {
        links.push({
          title: m.youtubeVideo.title || 'YouTube Video',
          url: m.youtubeVideo.alternateLink,
          kind: 'youtube',
        });
      } else if (m.form?.formUrl) {
        links.push({
          title: m.form.title || 'Google Form',
          url: m.form.formUrl,
          kind: 'form',
        });
      }
    }
  }

  // Also detect any Drive/Docs URLs pasted directly inside Classroom post text
  const urlMatches = textToScan.match(/https?:\/\/(?:drive|docs)\.google\.com\/[^\s)]+/g) || [];
  for (const url of urlMatches) {
    const embeddedId = extractDriveIdFromUrl(url);
    if (embeddedId && !seenLocal.has(embeddedId)) {
      seenLocal.add(embeddedId);
      driveIds.push({ id: embeddedId, title: 'Classroom Embedded Drive File' });
    }
  }

  return { links, driveIds };
}

function buildLearnerGuidance(learnerStyle?: string, studyGoal?: string): string {
  const styleDesc: Record<string, string> = {
    visual: 'VISUAL LEARNER: Emphasize spatial analogies, mental diagrams, color/structure groupings, cause-effect flowcharts described in bullets, and geographic/diagram hooks.',
    practice: 'HANDS-ON PRACTICE LEARNER: Prioritize concrete step-by-step worked problems, active recall prompts, "try-this-now" practice questions, and clear actionable hints.',
    notes: 'READING & NOTES LEARNER: Produce well-structured Cornell-style outlines, precise definitions, key primary-source/theme references, and concise synthesis bullets.',
    auditory: 'AUDITORY LEARNER: Include memorable spoken mnemonics, rhythmic verbal cues, clear conversational explanations, and read-aloud-friendly summary phrasing.',
  };
  const base = learnerStyle && styleDesc[learnerStyle] ? styleDesc[learnerStyle] : '';
  const goal = studyGoal ? `Student study goal: "${studyGoal}".` : '';
  return [base, goal].filter(Boolean).join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // List active Google Classroom courses across all pages
  app.get('/api/classroom/courses', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google access token. Please sign in with Google.' });
      return;
    }

    try {
      const courses = await fetchAllClassroomPages(
        'https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE&pageSize=50',
        'courses',
        token,
        4
      );
      res.json({ courses });
    } catch (err: any) {
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Failed to load Google Classroom courses.' });
    }
  });

  // Sync a specific Classroom course: paginates all topics, announcements, coursework, materials, and extracts ALL PDFs & Drive files
  app.post('/api/classroom/sync-course', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google access token. Please sign in with Google.' });
      return;
    }

    const { courseId, courseName } = req.body || {};
    if (!courseId) {
      res.status(400).json({ error: 'courseId is required.' });
      return;
    }

    try {
      const base = `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(courseId)}`;
      const [topicsList, announcementsList, courseworkList, materialsList] = await Promise.all([
        fetchAllClassroomPages(`${base}/topics?pageSize=50`, 'topic', token, 4).catch(() => []),
        fetchAllClassroomPages(`${base}/announcements?pageSize=40`, 'announcements', token, 5).catch(() => []),
        fetchAllClassroomPages(`${base}/courseWork?pageSize=50`, 'courseWork', token, 5).catch(() => []),
        fetchAllClassroomPages(`${base}/courseWorkMaterials?pageSize=50`, 'courseWorkMaterial', token, 5).catch(() => []),
      ]);

      const topicsMap: Record<string, string> = {};
      for (const t of topicsList) {
        if (t.topicId && t.name) topicsMap[t.topicId] = t.name;
      }

      const items: Array<{
        id: string;
        kind: 'announcement' | 'assignment' | 'material';
        title: string;
        description: string;
        topic?: string;
        dueDate?: string;
        updatedAt?: string;
        links: Array<{ title: string; url: string; kind: string }>;
        driveIds: Array<{ id: string; title: string }>;
      }> = [];

      for (const a of announcementsList) {
        const { links, driveIds } = collectMaterialsSummary(a.materials, a.text || '');
        items.push({
          id: a.id,
          kind: 'announcement',
          title: 'Class Announcement',
          description: a.text || '',
          updatedAt: a.updateTime || a.creationTime,
          links,
          driveIds,
        });
      }

      for (const cw of courseworkList) {
        const { links, driveIds } = collectMaterialsSummary(cw.materials, cw.description || '');
        let dueDate: string | undefined;
        if (cw.dueDate?.year && cw.dueDate?.month && cw.dueDate?.day) {
          dueDate = `${cw.dueDate.month}/${cw.dueDate.day}/${cw.dueDate.year}`;
        }
        items.push({
          id: cw.id,
          kind: 'assignment',
          title: cw.title || 'Assignment',
          description: cw.description || '',
          topic: cw.topicId ? topicsMap[cw.topicId] : undefined,
          dueDate,
          updatedAt: cw.updateTime || cw.creationTime,
          links,
          driveIds,
        });
      }

      for (const mat of materialsList) {
        const { links, driveIds } = collectMaterialsSummary(mat.materials, mat.description || '');
        items.push({
          id: mat.id,
          kind: 'material',
          title: mat.title || 'Study Material',
          description: mat.description || '',
          topic: mat.topicId ? topicsMap[mat.topicId] : undefined,
          updatedAt: mat.updateTime || mat.creationTime,
          links,
          driveIds,
        });
      }

      const seenDrive = new Set<string>();
      const allDriveRefs: Array<{ id: string; title: string; topic?: string }> = [];
      for (const it of items) {
        for (const d of it.driveIds) {
          if (!seenDrive.has(d.id)) {
            seenDrive.add(d.id);
            allDriveRefs.push({ id: d.id, title: d.title, topic: it.topic });
          }
        }
      }
      allDriveRefs.sort((a, b) => {
        const aPdf = a.title.toLowerCase().endsWith('.pdf') ? 0 : 1;
        const bPdf = b.title.toLowerCase().endsWith('.pdf') ? 0 : 1;
        return aPdf - bPdf;
      });
      const driveQueue = allDriveRefs.slice(0, 48);

      const attachments: ExtractedAttachment[] = [];
      for (let i = 0; i < driveQueue.length; i += 5) {
        const chunk = driveQueue.slice(i, i + 5);
        const results = await Promise.all(
          chunk.map((d) => extractDriveAttachment(d.id, d.title, d.topic, token))
        );
        for (const r of results) {
          if (r) attachments.push(r);
        }
      }

      const pdfsWithBinary = attachments.filter((a) => a.isPdf && a.inlineBase64);
      const pdfSummaries = await extractPdfBatchWithGemini(
        pdfsWithBinary.slice(0, 24),
        courseName || 'Course'
      );

      const finalAttachments: ExtractedAttachment[] = [];
      let imageBase64Kept = 0;
      for (const att of attachments) {
        if (att.isPdf) {
          const extracted = pdfSummaries.get(att.id);
          finalAttachments.push({
            id: att.id,
            title: att.title,
            mimeType: att.mimeType,
            isPdf: true,
            topic: att.topic,
            url: att.url,
            textContent: extracted || att.textContent || `PDF Document attached in Google Classroom: ${att.title}`,
            inlineBase64: !extracted && att.inlineBase64 && imageBase64Kept < 2 ? (imageBase64Kept++, att.inlineBase64) : undefined,
          });
        } else if (att.inlineBase64 && att.mimeType.startsWith('image/') && imageBase64Kept < 3) {
          imageBase64Kept++;
          finalAttachments.push(att);
        } else {
          finalAttachments.push({
            id: att.id,
            title: att.title,
            mimeType: att.mimeType,
            isPdf: false,
            topic: att.topic,
            url: att.url,
            textContent: att.textContent,
          });
        }
      }

      res.json({
        courseId,
        courseName: courseName || 'Course',
        topics: Object.values(topicsMap),
        items,
        attachments: finalAttachments,
      });
    } catch (err: any) {
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Failed to sync Google Classroom course.' });
    }
  });

  // Transform synced Google Classroom resources & PDFs into personalized exact-topic notes, flashcards, quizzes, and map quizzes
  app.post('/api/study/generate', async (req: Request, res: Response) => {
    try {
      const {
        courseName,
        subject,
        classroomTopics,
        rawResourcesText,
        binaryAttachments,
        focusTopic,
        learnerStyle,
        studyGoal,
        includeOptionalFlashcards,
      } = req.body || {};
      const ai = getGeminiClient();
      const learnerGuidance = buildLearnerGuidance(learnerStyle, studyGoal);
      const subj = String(subject || '').toLowerCase();
      const skipDefaultFlashcards =
        (subj === 'english' || subj === 'global') && !includeOptionalFlashcards;

      const exactTopicsList: string[] = Array.isArray(classroomTopics)
        ? classroomTopics.map((t: any) => String(t).trim()).filter(Boolean)
        : [];

      const topicConstraint =
        exactTopicsList.length > 0
          ? `EXACT GOOGLE CLASSROOM CHAPTER / TOPIC LIST (MANDATORY):
${exactTopicsList.map((t) => `- "${t}"`).join('\n')}
CRITICAL RULE FOR CHAPTER MATCHING:
Every single note "topic", flashcard "category", and practiceQuestion "topic" MUST be copied CHARACTER-FOR-CHARACTER from one of the exact Classroom topic strings listed above (or "Class Materials" ONLY if an item has no topic). DO NOT rename them, DO NOT invent "Chapter 1 / Chapter 2" labels unless that exact string is in the list above, and DO NOT create extra topics.`
          : `CHAPTER NAMING RULE:
Use the exact Unit/Topic/File title from the provided Classroom materials as "topic" / "category". DO NOT invent extra chapters.`;

      const subjectTailoring =
        subj === 'english'
          ? `SUBJECT TAILORING (ENGLISH):
- Pull reading notes, character/theme points, literary devices, and grammar rules ONLY from the teacher's Classroom Docs, PDFs, and posts below.
- ${skipDefaultFlashcards ? 'Return an EMPTY array [] for "flashcards" (students in English do not want flashcards unless opted in).' : 'Include 6-10 vocab flashcards ONLY from terms explicitly found in the Classroom materials.'}`
          : subj === 'global'
          ? `SUBJECT TAILORING (GLOBAL STUDIES):
- Pull "notes" DIRECTLY from the attached PDF slide decks, Google Slides, and Classroom posts below—exact headings, dates, people, places, and events from their slides.
- ${skipDefaultFlashcards ? 'Return an EMPTY array [] for "flashcards" (students in Global Studies do not want flashcards unless opted in).' : 'Include 6-10 key-term flashcards ONLY from their slides.'}`
          : subj === 'bible'
          ? `SUBJECT TAILORING (BIBLE):
- Pull lesson outlines, Scripture passage context, biblical principles, and teacher study guide points strictly from the Bible Classroom posts, Docs, Slides, and PDFs below.
- For "flashcards": extract real Scripture Memory Verses / Key Passages / Doctrinal Truths that appear in the Classroom materials ("front" = Scripture reference or lesson question/principle, "back" = full verse text or key truth from class, "category" = exact Classroom topic).
- Never invent verses or theology notes that are not in the provided Classroom materials.`
          : subj === 'math'
          ? `SUBJECT TAILORING (MATH):
- Pull exact formulas, theorem rules, and worked example steps ONLY from the Math Classroom PDFs and assignments below.
- Keep "practiceQuestions" strictly aligned to those exact Classroom topics with accurate "answerText", "hint", "steps", and "explanation".`
          : `SUBJECT TAILORING (${subject}):
- Group every note section, flashcard category, and practice question strictly under the exact Classroom topics below using ONLY facts from the provided files and posts.`;

      const promptText = `You are a study organizer for Spartanburg Christian Academy.
Organize ONLY the real Google Classroom posts, assignments, Google Docs, Slide decks, and PDFs provided below for "${courseName || subject}" (Subject: ${subject}).

STRICT GROUNDING RULE (NON-NEGOTIABLE):
- ONLY include facts, definitions, formulas, dates, readings, Bible passages, and questions that come DIRECTLY from the provided Classroom materials below.
- DO NOT add extra outside textbook material, random trivia, or invented chapters.
- If a topic has limited text, summarize only what is actually there cleanly without padding with outside facts.

${topicConstraint}
${focusTopic ? `\nSpecial focus requested by student: ${focusTopic}` : ''}
${learnerGuidance ? `\nPersonalization Profile:\n${learnerGuidance}` : ''}

${subjectTailoring}

Output JSON Instructions:
1. "summary": 1-2 crisp sentences summarizing ONLY the real Classroom units/topics present in the materials below.
2. "notes": Detailed note sections grouped strictly by exact Classroom topic ("topic" = exact Classroom topic string, "title" = clear section/file title, "bullets" = factual study bullets directly from the materials).
3. "flashcards": ${skipDefaultFlashcards ? 'Set to [] (empty array).' : 'Focused cards extracted directly from the materials ("front", "back", "category" = exact Classroom topic string).'}
4. "practiceQuestions": 6-12 focused questions grounded 100% in the materials below (always set "topic" to the exact matching Classroom topic string).
5. "mapQuiz": ONLY if the provided materials explicitly assign/mention a map quiz, countries, capitals, or geography regions, set "detected": true and populate "title", "region", "instructions", and targets from those materials. Otherwise set "detected": false and "targets": [].

Class Materials, Slides & Extracted PDFs:
${(rawResourcesText || '').slice(0, 60000)}`;

      const parts: any[] = [{ text: promptText }];
      if (Array.isArray(binaryAttachments)) {
        for (const att of binaryAttachments.slice(0, 4)) {
          if (att?.inlineBase64 && att?.mimeType) {
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.inlineBase64,
              },
            });
          }
        }
      }

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: ['summary', 'notes', 'flashcards', 'practiceQuestions', 'mapQuiz'],
            properties: {
              summary: { type: Type.STRING },
              notes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['title', 'topic', 'bullets'],
                  properties: {
                    title: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['front', 'back', 'category'],
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    category: { type: Type.STRING },
                  },
                },
              },
              practiceQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    answerText: { type: Type.STRING },
                    hint: { type: Type.STRING },
                    steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                    explanation: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    topic: { type: Type.STRING },
                  },
                },
              },
              mapQuiz: {
                type: Type.OBJECT,
                required: ['detected', 'title', 'region', 'instructions', 'targets'],
                properties: {
                  detected: { type: Type.BOOLEAN },
                  title: { type: Type.STRING },
                  region: { type: Type.STRING },
                  instructions: { type: Type.STRING },
                  targets: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['country', 'capitalOrClue'],
                      properties: {
                        country: { type: Type.STRING },
                        capitalOrClue: { type: Type.STRING },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonResponse<any>(response.text, {
        summary: '',
        notes: [],
        flashcards: [],
        practiceQuestions: [],
        mapQuiz: { detected: false, title: '', region: 'world', instructions: '', targets: [] },
      });
      res.json(parsed);
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to generate study material from resources.' });
    }
  });

  // Build focused Kahoot / Quiz questions directly from a specific PDF or Unit text
  app.post('/api/study/generate-quiz-from-topic', async (req: Request, res: Response) => {
    try {
      const { subject, topicTitle, sourceText, learnerStyle } = req.body || {};
      const ai = getGeminiClient();
      const learnerGuidance = buildLearnerGuidance(learnerStyle);

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create a focused 8-question practice/Kahoot quiz strictly about "${topicTitle || subject}" for Spartanburg Christian Academy.
${learnerGuidance ? `Personalization: ${learnerGuidance}` : ''}
Source Classroom study content:
${String(sourceText || '').slice(0, 15000)}

Strict Grounding Rules:
- Every single question MUST come 100% from the Source Classroom study content provided above — NEVER invent outside trivia or unrelated chapters.
- Set every question's "topic" to "${topicTitle || subject}".
- Keep 4 concise options each with 0-based "correctIndex".
- Provide a crisp 1-sentence "explanation" grounded in the text and a short "hint".`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['question', 'options', 'correctIndex', 'explanation'],
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                hint: { type: Type.STRING },
                explanation: { type: Type.STRING },
                topic: { type: Type.STRING },
              },
            },
          },
        },
      });

      const questions = parseJsonResponse<any[]>(response.text, []);
      if (!Array.isArray(questions) || questions.length === 0) {
        res.status(502).json({ error: 'Could not build questions for that PDF/topic. Try another unit.' });
        return;
      }
      res.json({
        questions: questions.map((q) => ({
          ...q,
          topic: topicTitle || q.topic || subject,
        })),
      });
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to generate focused quiz.' });
    }
  });

  // Generate Math practice problems strictly tailored to synced class notes & chosen Classroom chapter
  app.post('/api/study/generate-math-practice', async (req: Request, res: Response) => {
    try {
      const { topic, difficulty, contextNotes, learnerStyle } = req.body || {};
      const ai = getGeminiClient();
      const learnerGuidance = buildLearnerGuidance(learnerStyle);

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create 6 interactive Math practice problems for a Spartanburg Christian Academy student based ONLY on their synced Classroom chapter & notes below.
Exact Classroom Chapter / Topic: ${topic || 'Class Math Topic'}
Difficulty: ${difficulty || 'mixed'}
${learnerGuidance ? `Personalization: ${learnerGuidance}` : ''}
Reference Google Classroom Notes & PDFs:
${String(contextNotes || '').slice(0, 10000)}

Requirements:
- Practice ONLY the exact concepts, formulas, and problem types shown in the reference notes/topic above (do NOT jump to unrelated chapters).
- Every problem must have "question", 4 distinct multiple-choice "options", exact "correctIndex" (0-3), short "answerText", a helpful "hint", step-by-step "steps", "explanation", and "difficulty".
- Verify all arithmetic carefully so every answer is 100% accurate.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: [
                'question',
                'options',
                'correctIndex',
                'answerText',
                'hint',
                'steps',
                'explanation',
                'difficulty',
              ],
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                answerText: { type: Type.STRING },
                hint: { type: Type.STRING },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                explanation: { type: Type.STRING },
                difficulty: { type: Type.STRING },
              },
            },
          },
        },
      });

      const problems = parseJsonResponse<any[]>(response.text, []);
      if (!Array.isArray(problems) || problems.length === 0) {
        res.status(502).json({ error: 'The math generator returned an empty problem set. Please try again.' });
        return;
      }
      res.json({ problems });
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to generate math practice problems.' });
    }
  });

  // Generate a targeted Map Quiz for any part of the world or Classroom geography notes
  app.post('/api/study/generate-map-quiz', async (req: Request, res: Response) => {
    try {
      const { regionPrompt, contextNotes } = req.body || {};
      const ai = getGeminiClient();

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create a Global Studies interactive Map Quiz for the requested region or class notes.
Requested Part of the World / Topic: ${regionPrompt || 'Europe'}
${contextNotes ? `Class notes / map list:\n${String(contextNotes).slice(0, 12000)}` : ''}

Rules:
- Populate ALL fields: "title", "region", "instructions", and "targets".
- Set "region" to the closest match among: "europe", "middle-east", "africa", "asia", "south-america", "north-america", "world".
- Provide 8 to 18 sovereign country targets in "targets".
- Each target "country" MUST be an exact sovereign country name from standard world maps (e.g., "France", "Germany", "United Kingdom", "United States of America", "Russia", "Turkey", "Saudi Arabia", "Iraq", "Iran", "Egypt", "Dem. Rep. Congo", "South Africa", "Czechia", "Bosnia and Herz.", "China", "Japan", "India", "Brazil", "Argentina", "Mexico", "Guatemala", "Honduras", "Panama", "Costa Rica").
- Provide a helpful "capitalOrClue" (capital city or historical/geographic fact) for every target country.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: ['title', 'region', 'instructions', 'targets'],
            properties: {
              title: { type: Type.STRING },
              region: { type: Type.STRING },
              instructions: { type: Type.STRING },
              targets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['country', 'capitalOrClue'],
                  properties: {
                    country: { type: Type.STRING },
                    capitalOrClue: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const quiz = parseJsonResponse<any>(response.text, {});
      if (!quiz || !Array.isArray(quiz.targets) || quiz.targets.length === 0) {
        res.status(502).json({ error: 'Could not generate map country targets for that region. Try a broader region name like "Central America", "Balkans", or "Southeast Asia".' });
        return;
      }
      res.json({ quiz });
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to generate map quiz.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Spartanburg Christian Academy Study Hub listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

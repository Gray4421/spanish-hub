export type SubjectKey = 'spanish' | 'math' | 'english' | 'global' | 'bible' | 'biology';

export type LearnerStyle = 'visual' | 'practice' | 'notes' | 'auditory';
export type PreferredQuizMode = 'choice' | 'type' | 'flashcards' | 'mixed';

export interface UserLearnerProfile {
  uid: string;
  email: string;
  displayName: string;
  learnerStyle: LearnerStyle;
  preferredQuizMode: PreferredQuizMode;
  studyGoal?: string;
}

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  room?: string;
  alternateLink?: string;
}

export interface ClassroomItem {
  id: string;
  kind: 'announcement' | 'assignment' | 'material';
  title: string;
  description: string;
  topic?: string;
  dueDate?: string;
  updatedAt?: string;
  links: Array<{ title: string; url: string; kind: string }>;
  driveIds: Array<{ id: string; title: string }>;
}

export interface ClassroomAttachment {
  id: string;
  title: string;
  mimeType: string;
  topic?: string;
  textContent?: string;
  inlineBase64?: string;
  url?: string;
}

export interface StudyNoteSection {
  title: string;
  topic: string;
  bullets: string[];
}

export interface StudyFlashcard {
  front: string;
  back: string;
  category: string;
}

export interface PracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  answerText?: string;
  hint?: string;
  steps?: string[];
  explanation: string;
  difficulty?: string;
  topic?: string;
}

export interface MapQuizTarget {
  country: string;
  capitalOrClue: string;
}

export interface MapQuizData {
  id?: string;
  detected?: boolean;
  title: string;
  region: string;
  instructions: string;
  targets: MapQuizTarget[];
  sourceLabel?: string;
}

export interface GeneratedStudyGuide {
  summary: string;
  notes: StudyNoteSection[];
  flashcards: StudyFlashcard[];
  practiceQuestions: PracticeQuestion[];
  mapQuiz?: MapQuizData;
}

export interface SyncedSubjectBundle {
  subject: SubjectKey;
  courseId: string;
  courseName: string;
  syncedAt: string;
  topics: string[];
  items: ClassroomItem[];
  attachmentsMeta: Array<{
    id: string;
    title: string;
    mimeType: string;
    topic?: string;
    url?: string;
    textPreview?: string;
    isPdf?: boolean;
  }>;
  studyGuide?: GeneratedStudyGuide;
}

export function flashcardsToQuestions(cards: StudyFlashcard[]): PracticeQuestion[] {
  if (!cards || cards.length === 0) return [];
  const allBacks = Array.from(new Set(cards.map((c) => c.back.trim()).filter(Boolean)));
  return cards.map((card, idx) => {
    const distractors = allBacks
      .filter((b) => b !== card.back.trim())
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(`Concept review option ${distractors.length + 1}`);
    }
    const rawOpts = [card.back.trim(), ...distractors];
    const shift = idx % rawOpts.length;
    const options = [...rawOpts.slice(shift), ...rawOpts.slice(0, shift)];
    const correctIndex = options.indexOf(card.back.trim());
    return {
      question: `Which definition or meaning matches "${card.front}"?`,
      options,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      explanation: `${card.front}: ${card.back}`,
      topic: card.category,
    };
  });
}

export function sortChapterLabels(labels: string[]): string[] {
  return [...labels].sort((a, b) => {
    if (a === 'Class Materials') return 1;
    if (b === 'Class Materials') return -1;
    const na = a.match(/\d+/);
    const nb = b.match(/\d+/);
    if (na && nb) {
      const diff = Number(na[0]) - Number(nb[0]);
      if (diff !== 0) return diff;
    } else if (na) {
      return -1;
    } else if (nb) {
      return 1;
    }
    return a.localeCompare(b);
  });
}

export function cleanTopicName(raw?: string): string {
  return (raw || '').trim().replace(/\s+/g, ' ');
}

export function isSlideOrPdfAttachment(att: {
  title: string;
  mimeType?: string;
  isPdf?: boolean;
}): boolean {
  const lower = (att.title || '').toLowerCase();
  const mime = (att.mimeType || '').toLowerCase();
  return (
    Boolean(att.isPdf) ||
    mime === 'application/pdf' ||
    mime.includes('presentation') ||
    mime.includes('powerpoint') ||
    lower.endsWith('.pdf') ||
    lower.endsWith('.ppt') ||
    lower.endsWith('.pptx') ||
    lower.includes('slide') ||
    lower.includes('notes')
  );
}

/**
 * Returns the canonical list of exact Google Classroom chapters/topics for a synced bundle.
 * Never invents fake "Chapter X" names—preserves the exact Classroom Topic strings.
 */
export function getCanonicalTopicsForBundle(bundle?: SyncedSubjectBundle): string[] {
  if (!bundle) return [];
  const topicSet = new Map<string, string>(); // lowercase -> canonical exact label

  const addTopic = (raw?: string) => {
    const cleaned = cleanTopicName(raw);
    if (!cleaned) return;
    if (
      cleaned.toLowerCase() === 'all' ||
      cleaned.toLowerCase() === 'general unit' ||
      cleaned.toLowerCase() === 'course notes' ||
      cleaned.toLowerCase() === 'slides & pdfs'
    ) {
      return;
    }
    const key = cleaned.toLowerCase();
    if (!topicSet.has(key)) {
      topicSet.set(key, cleaned);
    }
  };

  for (const t of bundle.topics || []) addTopic(t);
  for (const it of bundle.items || []) {
    if (it.topic) addTopic(it.topic);
  }
  for (const att of bundle.attachmentsMeta || []) {
    if (att.topic) addTopic(att.topic);
  }

  // Only add note/question topics if there are NO official Classroom topics yet, or if already known
  if (topicSet.size === 0) {
    for (const n of bundle.studyGuide?.notes || []) addTopic(n.topic);
    for (const q of bundle.studyGuide?.practiceQuestions || []) addTopic(q.topic);
  }

  const hasUntopickedContent =
    (bundle.items || []).some((it) => !cleanTopicName(it.topic)) ||
    (bundle.attachmentsMeta || []).some((att) => !cleanTopicName(att.topic));

  const sorted = sortChapterLabels(Array.from(topicSet.values()));
  if (hasUntopickedContent && !topicSet.has('class materials')) {
    sorted.push('Class Materials');
  }
  return sorted;
}

/**
 * Resolves any generated note/question/flashcard label back onto one exact Classroom topic string
 * so every tab (Notes, Practice, Kahoot, Flashcards, PDFs) matches 100%.
 */
export function resolveTopicToCanonical(
  rawTopic: string | undefined,
  canonicalTopics: string[],
  fallbackTitle?: string
): string {
  const cleaned = cleanTopicName(rawTopic);
  if (canonicalTopics.length === 0) {
    return cleaned || cleanTopicName(fallbackTitle) || 'Class Materials';
  }

  if (cleaned) {
    const lower = cleaned.toLowerCase();
    // 1. Exact case-insensitive match
    const exact = canonicalTopics.find((t) => t.toLowerCase() === lower);
    if (exact) return exact;

    // 2. Direct substring match either direction
    const sub = canonicalTopics.find(
      (t) =>
        t.toLowerCase().includes(lower) ||
        (lower.includes(t.toLowerCase()) && t.length >= 3)
    );
    if (sub) return sub;

    // 3. Matching explicit chapter/unit/module/lesson number
    const numMatch = lower.match(/(?:ch(?:apter)?\.?|unit|module|lesson|week)\s*(\d+[a-z]?)/i);
    if (numMatch) {
      const targetNum = numMatch[1].toLowerCase();
      const byNum = canonicalTopics.find((t) => {
        const tm = t.toLowerCase().match(/(?:ch(?:apter)?\.?|unit|module|lesson|week)\s*(\d+[a-z]?)/i);
        return tm && tm[1] === targetNum;
      });
      if (byNum) return byNum;
    }

    // 4. Keyword token overlap
    const words = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
    if (words.length > 0) {
      let bestTopic = '';
      let bestScore = 0;
      for (const t of canonicalTopics) {
        if (t === 'Class Materials') continue;
        const tl = t.toLowerCase();
        const hits = words.filter((w) => tl.includes(w)).length;
        if (hits > bestScore) {
          bestScore = hits;
          bestTopic = t;
        }
      }
      if (bestScore > 0 && bestTopic) return bestTopic;
    }
  }

  // Fallback check against title if provided
  if (fallbackTitle) {
    const fl = fallbackTitle.toLowerCase();
    const titleHit = canonicalTopics.find(
      (t) => t !== 'Class Materials' && fl.includes(t.toLowerCase())
    );
    if (titleHit) return titleHit;
  }

  return canonicalTopics.includes('Class Materials')
    ? 'Class Materials'
    : cleaned || canonicalTopics[0];
}

export function normalizeStudyGuideToTopics(
  guide: GeneratedStudyGuide | undefined,
  canonicalTopics: string[]
): GeneratedStudyGuide | undefined {
  if (!guide) return undefined;
  return {
    ...guide,
    notes: (guide.notes || []).map((n) => ({
      ...n,
      topic: resolveTopicToCanonical(n.topic, canonicalTopics, n.title),
    })),
    flashcards: (guide.flashcards || []).map((fc) => ({
      ...fc,
      category: resolveTopicToCanonical(fc.category, canonicalTopics, fc.front),
    })),
    practiceQuestions: (guide.practiceQuestions || []).map((q) => ({
      ...q,
      topic: resolveTopicToCanonical(q.topic, canonicalTopics, q.question),
    })),
  };
}

function parseTextToBullets(raw: string): string[] {
  const lines = raw
    .split(/\r?\n|(?:\s*[•▪‣●]\s*)/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter((line) => line.length >= 12);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const key = line.toLowerCase().slice(0, 60);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(line);
    }
    if (unique.length >= 10) break;
  }

  if (unique.length > 0) return unique;

  return raw
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 15)
    .slice(0, 8);
}

export function buildSlideNotesFromBundle(bundle?: SyncedSubjectBundle): StudyNoteSection[] {
  if (!bundle) return [];
  const canonical = getCanonicalTopicsForBundle(bundle);
  const sections: StudyNoteSection[] = [];
  const seenTitles = new Set<string>();

  for (const att of bundle.attachmentsMeta || []) {
    if (!att.textPreview || att.textPreview.trim().length < 20) continue;
    const bullets = parseTextToBullets(att.textPreview);
    if (bullets.length === 0) continue;

    const cleanTitle = att.title.replace(/\.(pdf|pptx?|docx?)$/i, '').trim();
    const normKey = cleanTitle.toLowerCase();
    if (seenTitles.has(normKey)) continue;
    seenTitles.add(normKey);

    const exactTopic = att.topic
      ? resolveTopicToCanonical(att.topic, canonical, cleanTitle)
      : canonical.includes('Class Materials')
      ? 'Class Materials'
      : 'Class Materials';

    sections.push({
      title: cleanTitle,
      topic: exactTopic,
      bullets,
    });
  }

  for (const item of bundle.items || []) {
    if (!item.description || item.description.trim().length < 25) continue;
    const normKey = item.title.toLowerCase().trim();
    if (seenTitles.has(normKey)) continue;
    const bullets = parseTextToBullets(item.description);
    if (bullets.length === 0) continue;

    seenTitles.add(normKey);
    const exactTopic = item.topic
      ? resolveTopicToCanonical(item.topic, canonical, item.title)
      : canonical.includes('Class Materials')
      ? 'Class Materials'
      : 'Class Materials';

    sections.push({
      title: item.title,
      topic: exactTopic,
      bullets,
    });
  }

  return sections;
}

export function mergeStudyNotesWithSlides(
  bundle?: SyncedSubjectBundle
): Array<StudyNoteSection & { sourceKind: 'ai' | 'slide' }> {
  if (!bundle) return [];
  const canonical = getCanonicalTopicsForBundle(bundle);

  const aiNotes = (bundle.studyGuide?.notes || [])
    .filter((n) => !n.title.toLowerCase().includes('connecting google classroom'))
    .map((n) => ({
      ...n,
      topic: resolveTopicToCanonical(n.topic, canonical, n.title),
      sourceKind: 'ai' as const,
    }));

  const slideNotes = buildSlideNotesFromBundle(bundle).map((n) => ({
    ...n,
    topic: resolveTopicToCanonical(n.topic, canonical, n.title),
    sourceKind: 'slide' as const,
  }));

  const merged: Array<StudyNoteSection & { sourceKind: 'ai' | 'slide' }> = [];
  const seen = new Set<string>();

  // For Global Studies, prioritize pulled PDF slide notes right alongside synthesized notes
  const ordered =
    bundle.subject === 'global' ? [...slideNotes, ...aiNotes] : [...aiNotes, ...slideNotes];

  for (const sec of ordered) {
    const key = `${sec.topic.toLowerCase()}::${sec.title.trim().toLowerCase().slice(0, 40)}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(sec);
    }
  }

  const orderIndex = new Map(canonical.map((t, i) => [t, i]));
  return merged.sort((a, b) => {
    const ia = orderIndex.get(a.topic) ?? 999;
    const ib = orderIndex.get(b.topic) ?? 999;
    if (ia !== ib) return ia - ib;
    return a.topic.localeCompare(b.topic);
  });
}

/**
 * Extracts raw text strictly for one exact Classroom topic (or entire course if All).
 */
export function getTopicContextText(
  bundle: SyncedSubjectBundle | undefined,
  topic: string
): string {
  if (!bundle) return '';
  const canonical = getCanonicalTopicsForBundle(bundle);
  const isAll = !topic || topic === 'All';

  const attParts = (bundle.attachmentsMeta || [])
    .filter((a) => {
      if (isAll) return true;
      const t = a.topic
        ? resolveTopicToCanonical(a.topic, canonical, a.title)
        : 'Class Materials';
      return t === topic;
    })
    .map((a) => `[FILE: ${a.title}]\n${a.textPreview || ''}`);

  const itemParts = (bundle.items || [])
    .filter((it) => {
      if (isAll) return true;
      const t = it.topic
        ? resolveTopicToCanonical(it.topic, canonical, it.title)
        : 'Class Materials';
      return t === topic;
    })
    .map((it) => `[${it.kind.toUpperCase()}: ${it.title}]\n${it.description || ''}`);

  return [...attParts, ...itemParts].filter((s) => s.trim().length > 0).join('\n\n');
}

// Exact country name normalization to match world-atlas/countries-110m.json properties.name
const COUNTRY_ALIASES: Record<string, string> = {
  'united states': 'United States of America',
  'usa': 'United States of America',
  'u.s.': 'United States of America',
  'u.s.a.': 'United States of America',
  'us': 'United States of America',
  'uk': 'United Kingdom',
  'great britain': 'United Kingdom',
  'britain': 'United Kingdom',
  'england': 'United Kingdom',
  'czech republic': 'Czechia',
  'bosnia': 'Bosnia and Herz.',
  'bosnia and herzegovina': 'Bosnia and Herz.',
  'dr congo': 'Dem. Rep. Congo',
  'democratic republic of the congo': 'Dem. Rep. Congo',
  'democratic republic of congo': 'Dem. Rep. Congo',
  'republic of the congo': 'Congo',
  'republic of congo': 'Congo',
  'ivory coast': "Côte d'Ivoire",
  'cote divoire': "Côte d'Ivoire",
  "cote d'ivoire": "Côte d'Ivoire",
  'dominican republic': 'Dominican Rep.',
  'central african republic': 'Central African Rep.',
  'equatorial guinea': 'Eq. Guinea',
  'south sudan': 'S. Sudan',
  'western sahara': 'W. Sahara',
  'north macedonia': 'Macedonia',
  'eswatini': 'eSwatini',
  'swaziland': 'eSwatini',
  'burma': 'Myanmar',
  'turkiye': 'Turkey',
  'türkiye': 'Turkey',
  'korean republic': 'South Korea',
  'republic of korea': 'South Korea',
  'russian federation': 'Russia',
  'uae': 'United Arab Emirates',
  'east timor': 'Timor-Leste',
  'solomon islands': 'Solomon Is.',
  'falkland islands': 'Falkland Is.',
};

export function resolveAtlasCountryName(input: string, validNames: Set<string>): string | null {
  const clean = input.trim();
  if (validNames.has(clean)) return clean;

  const lower = clean.toLowerCase();
  const alias = COUNTRY_ALIASES[lower];
  if (alias && validNames.has(alias)) return alias;

  for (const name of validNames) {
    if (name.toLowerCase() === lower) return name;
  }
  for (const name of validNames) {
    if (name.toLowerCase().includes(lower) || lower.includes(name.toLowerCase())) {
      if (lower.length >= 4) return name;
    }
  }
  return null;
}

export function detectSubjectFromCourseName(courseName: string): SubjectKey {
  const n = courseName.toLowerCase();
  if (n.includes('spanish') || n.includes('español') || n.includes('espanol')) return 'spanish';
  if (
    n.includes('math') ||
    n.includes('algebra') ||
    n.includes('geometry') ||
    n.includes('calculus') ||
    n.includes('precalc') ||
    n.includes('statistics')
  ) {
    return 'math';
  }
  if (
    n.includes('english') ||
    n.includes('lit') ||
    n.includes('composition') ||
    n.includes('rhetoric') ||
    n.includes('ela') ||
    n.includes('writing')
  ) {
    return 'english';
  }
  if (
    n.includes('bible') ||
    n.includes('scripture') ||
    n.includes('theology') ||
    n.includes('christian') ||
    n.includes('gospel') ||
    n.includes('testament') ||
    n.includes('apologetics') ||
    n.includes('chapel')
  ) {
    return 'bible';
  }
  if (
    n.includes('biology') ||
    n.includes('bio') ||
    n.includes('anatomy') ||
    n.includes('genetics') ||
    n.includes('life science') ||
    n.includes('ecology')
  ) {
    return 'biology';
  }
  if (
    n.includes('global') ||
    n.includes('history') ||
    n.includes('world') ||
    n.includes('geography') ||
    n.includes('social studies') ||
    n.includes('civics') ||
    n.includes('gov')
  ) {
    return 'global';
  }
  return 'global';
}

export const PRESET_MAP_QUIZZES: MapQuizData[] = [
  {
    id: 'europe',
    title: 'Europe Countries & Capitals',
    region: 'europe',
    instructions: 'Click the highlighted target country on the map or identify the country shown.',
    sourceLabel: 'Global Studies Atlas',
    targets: [
      { country: 'United Kingdom', capitalOrClue: 'London · Island nation in NW Europe' },
      { country: 'France', capitalOrClue: 'Paris · Western Europe, borders Spain and Germany' },
      { country: 'Spain', capitalOrClue: 'Madrid · Iberian Peninsula' },
      { country: 'Portugal', capitalOrClue: 'Lisbon · Western coast of the Iberian Peninsula' },
      { country: 'Germany', capitalOrClue: 'Berlin · Central Europe powerhouse' },
      { country: 'Italy', capitalOrClue: 'Rome · Boot-shaped Mediterranean peninsula' },
      { country: 'Poland', capitalOrClue: 'Warsaw · East-Central Europe on the Baltic Sea' },
      { country: 'Ukraine', capitalOrClue: 'Kyiv · Largest country wholly within Europe' },
      { country: 'Greece', capitalOrClue: 'Athens · Southeastern Europe, Aegean Sea' },
      { country: 'Sweden', capitalOrClue: 'Stockholm · Scandinavian Peninsula' },
      { country: 'Norway', capitalOrClue: 'Oslo · Western coast of Scandinavia' },
      { country: 'Netherlands', capitalOrClue: 'Amsterdam · Low Countries on the North Sea' },
      { country: 'Switzerland', capitalOrClue: 'Bern · Landlocked Alpine nation' },
      { country: 'Austria', capitalOrClue: 'Vienna · Central European Alpine country' },
    ],
  },
  {
    id: 'middle-east',
    title: 'Middle East & North Africa',
    region: 'middle-east',
    instructions: 'Locate key Middle Eastern and North African nations on the map.',
    sourceLabel: 'Global Studies Atlas',
    targets: [
      { country: 'Turkey', capitalOrClue: 'Ankara · Bridges Eastern Europe and Western Asia' },
      { country: 'Egypt', capitalOrClue: 'Cairo · Nile River & Suez Canal' },
      { country: 'Saudi Arabia', capitalOrClue: 'Riyadh · Largest state on the Arabian Peninsula' },
      { country: 'Iraq', capitalOrClue: 'Baghdad · Tigris and Euphrates rivers (Mesopotamia)' },
      { country: 'Iran', capitalOrClue: 'Tehran · Persian Gulf & Zagros Mountains' },
      { country: 'Israel', capitalOrClue: 'Jerusalem · Eastern Mediterranean coast' },
      { country: 'Jordan', capitalOrClue: 'Amman · East of the Jordan River' },
      { country: 'Syria', capitalOrClue: 'Damascus · Borders Turkey, Iraq, and Lebanon' },
      { country: 'Lebanon', capitalOrClue: 'Beirut · Small coastal nation north of Israel' },
      { country: 'Yemen', capitalOrClue: 'Sanaa · Southern tip of the Arabian Peninsula' },
      { country: 'Oman', capitalOrClue: 'Muscat · Southeastern coast of the Arabian Peninsula' },
      { country: 'United Arab Emirates', capitalOrClue: 'Abu Dhabi · Persian Gulf federation' },
    ],
  },
  {
    id: 'africa',
    title: 'Africa Key Nations',
    region: 'africa',
    instructions: 'Find major countries across North, West, East, Central, and Southern Africa.',
    sourceLabel: 'Global Studies Atlas',
    targets: [
      { country: 'Morocco', capitalOrClue: 'Rabat · Northwest Africa across from Spain' },
      { country: 'Algeria', capitalOrClue: 'Algiers · Largest country in Africa' },
      { country: 'Egypt', capitalOrClue: 'Cairo · Northeast corner of Africa' },
      { country: 'Nigeria', capitalOrClue: 'Abuja · Most populous nation in Africa' },
      { country: 'Ghana', capitalOrClue: 'Accra · West African Gulf of Guinea coast' },
      { country: 'Ethiopia', capitalOrClue: 'Addis Ababa · Horn of Africa highlands' },
      { country: 'Kenya', capitalOrClue: 'Nairobi · East African Indian Ocean coast' },
      { country: 'Tanzania', capitalOrClue: 'Dodoma · Home to Mount Kilimanjaro' },
      { country: 'Dem. Rep. Congo', capitalOrClue: 'Kinshasa · Vast Central African Congo Basin' },
      { country: 'South Africa', capitalOrClue: 'Pretoria / Cape Town · Southern tip of Africa' },
      { country: 'Madagascar', capitalOrClue: 'Antananarivo · Large island off SE Africa' },
      { country: 'Sudan', capitalOrClue: 'Khartoum · South of Egypt along the Nile' },
    ],
  },
  {
    id: 'asia',
    title: 'East, South & Southeast Asia',
    region: 'asia',
    instructions: 'Identify major Asian nations and strategic geographic regions.',
    sourceLabel: 'Global Studies Atlas',
    targets: [
      { country: 'China', capitalOrClue: 'Beijing · East Asia, Yangtze and Yellow rivers' },
      { country: 'Japan', capitalOrClue: 'Tokyo · Island archipelago in the Pacific' },
      { country: 'South Korea', capitalOrClue: 'Seoul · Southern half of the Korean Peninsula' },
      { country: 'North Korea', capitalOrClue: 'Pyongyang · Northern half of the Korean Peninsula' },
      { country: 'India', capitalOrClue: 'New Delhi · South Asian subcontinent' },
      { country: 'Pakistan', capitalOrClue: 'Islamabad · Indus River valley west of India' },
      { country: 'Afghanistan', capitalOrClue: 'Kabul · Landlocked crossroads of Central & South Asia' },
      { country: 'Vietnam', capitalOrClue: 'Hanoi · Eastern coast of mainland Southeast Asia' },
      { country: 'Thailand', capitalOrClue: 'Bangkok · Center of mainland Southeast Asia' },
      { country: 'Indonesia', capitalOrClue: 'Jakarta · Largest island archipelago nation' },
      { country: 'Philippines', capitalOrClue: 'Manila · Western Pacific island nation' },
      { country: 'Mongolia', capitalOrClue: 'Ulaanbaatar · Between Russia and China' },
    ],
  },
  {
    id: 'south-america',
    title: 'Latin America & South America',
    region: 'south-america',
    instructions: 'Locate countries across South America on the map.',
    sourceLabel: 'Global Studies Atlas',
    targets: [
      { country: 'Brazil', capitalOrClue: 'Brasília · Largest country in South America' },
      { country: 'Argentina', capitalOrClue: 'Buenos Aires · Pampas & Andes in southern South America' },
      { country: 'Chile', capitalOrClue: 'Santiago · Long narrow Pacific coast along the Andes' },
      { country: 'Peru', capitalOrClue: 'Lima · Andes & historic heartland of the Inca Empire' },
      { country: 'Colombia', capitalOrClue: 'Bogotá · Northwestern corner bordering Panama' },
      { country: 'Venezuela', capitalOrClue: 'Caracas · Northern Caribbean coast' },
      { country: 'Ecuador', capitalOrClue: 'Quito · Straddles the Equator on the Pacific' },
      { country: 'Bolivia', capitalOrClue: 'Sucre / La Paz · Landlocked Andean highland nation' },
      { country: 'Paraguay', capitalOrClue: 'Asunción · Landlocked between Brazil and Argentina' },
      { country: 'Uruguay', capitalOrClue: 'Montevideo · Atlantic coast south of Brazil' },
    ],
  },
];




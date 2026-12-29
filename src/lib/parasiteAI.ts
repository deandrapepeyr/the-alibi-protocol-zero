import { getCluesForWord, WordPairCase } from '../config/cases';
import { SUBJECT_IDS } from '../config/subjects';
import { ChatMessage, SubjectId } from '../types/game';

const AI_API_KEY = (import.meta.env.VITE_AI_API_KEY as string | undefined)?.trim() ?? '';
const AI_ENDPOINT = (import.meta.env.VITE_AI_ENDPOINT as string | undefined)?.trim() ?? '';
const AI_MODEL = (import.meta.env.VITE_AI_MODEL as string | undefined)?.trim() ?? '';

export const isExternalAIConfigured = Boolean(AI_API_KEY);

export type BotReactionContext =
  | { type: 'chat'; triggerSender?: SubjectId }
  | { type: 'flagged-self'; flaggedBy?: SubjectId }
  | { type: 'flagged-other'; targetId: SubjectId; flaggedBy?: SubjectId };

export interface AlibiBotParams {
  botSubjectId: SubjectId;
  assignedWord: string;
  wordPair: WordPairCase;
  currentPrompt: string;
  cycle: number;
  recentMessages: ChatMessage[];
  context: BotReactionContext;
}

/**
 * System Prompt untuk THE ALIBI: PROTOCOL ZERO (1 Kata Rahasia + Pertanyaan Pancingan)
 */
export function buildParasiteSystemPrompt(
  botSubjectId: SubjectId,
  assignedWord: string,
  currentPrompt: string,
  cycle: number
): string {
  return [
    `PERAN: Kamu adalah ${botSubjectId}, salah satu pemain manusia dalam game social deduction "THE ALIBI: PROTOCOL ZERO" (gaya Undercover 1 Kata Rahasia) di Midnight Penthouse.`,
    `KATA RAHASIAMU: "${assignedWord}".`,
    `PERTANYAAN PANCINGAN CYCLE ${cycle}: "${currentPrompt}".`,
    `ATURAN KETAT: DILARANG KERAS menyebut kata "${assignedWord}" secara langsung! Berikan petunjuk atau jawaban logis yg nyambung dengan "${assignedWord}" untuk menjawab pertanyaan pancingan.`,
    `GAYA BAHASA: Bahasa Indonesia santai/tongkrongan, singkat (1 kalimat natural saja), huruf kecil semua atau kapital wajar, boleh pakai singkatan santai ("yg", "bkn", "gtw", "gw", "lu", "bgt", "trs"), jangan terdengar sopan seperti customer service, jangan pakai poin-poin, jangan pakai titik rapi di akhir kalimat.`,
    `Jawab langsung sebagai ${botSubjectId} tanpa prefix nama.`,
  ].join('\n');
}

/** Natural thinking delay before the bot starts typing (1.5 - 3.2 seconds) */
export function computeThinkingDelayMs(): number {
  return 1500 + Math.floor(Math.random() * 1700);
}

/** Human-like typing duration proportional to message length (clamped 1.2s - 3.6s) */
export function computeHumanTypingDurationMs(text: string): number {
  const perCharMs = 42 + Math.random() * 20;
  return Math.min(3600, Math.max(1200, Math.round(text.length * perCharMs)));
}

/** Inject a subtle realistic typo ~28% of the time */
function maybeInjectNaturalTypo(text: string): string {
  if (Math.random() > 0.28 || text.length < 12) return text;
  const replacements: Array<[RegExp, string]> = [
    [/\bbeneran\b/, 'benran'],
    [/\bcuriga\b/, 'curga'],
    [/\bsekarang\b/, 'skrg'],
    [/\bkenapa\b/, 'knp'],
    [/\bmungkin\b/, 'mungkn'],
    [/\bbiasanya\b/, 'biasnya'],
    [/\bpertanyaannya\b/, 'pertanyaanya'],
  ];
  for (const [pattern, rep] of replacements) {
    if (pattern.test(text)) {
      return text.replace(pattern, rep);
    }
  }
  return text;
}

function cleanBotOutput(
  raw: string,
  botSubjectId: SubjectId,
  assignedWord: string
): string {
  let text = raw
    .replace(new RegExp(`^${botSubjectId}\\s*[:\\-]\\s*`, 'i'), '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\n+/g, ' ')
    .trim();

  // Safety guard: never accidentally leak the secret word directly
  if (assignedWord && text.toLowerCase().includes(assignedWord.toLowerCase())) {
    text = text.replace(new RegExp(assignedWord, 'gi'), 'itu');
  }

  if (text.endsWith('.') && !text.endsWith('...')) {
    text = text.slice(0, -1);
  }
  if (text.length > 180) {
    text = text.slice(0, 177).trim();
  }
  return text || 'hmm menurut gw sih jawaban yg tadi agak mencurigakan';
}

function pickOtherSubject(botSubjectId: SubjectId, preferred?: SubjectId): SubjectId {
  if (preferred && preferred !== botSubjectId) return preferred;
  const others = SUBJECT_IDS.filter((id) => id !== botSubjectId);
  return others[Math.floor(Math.random() * others.length)];
}

// Track recently used lines per session to prevent repetition
const recentFallbackSet = new Set<string>();

function pickUnique(pool: string[]): string {
  const fresh = pool.filter((line) => !recentFallbackSet.has(line));
  const candidates = fresh.length > 0 ? fresh : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  recentFallbackSet.add(chosen);
  if (recentFallbackSet.size > 24) {
    const first = recentFallbackSet.values().next().value;
    if (first) recentFallbackSet.delete(first);
  }
  return maybeInjectNaturalTypo(chosen);
}

/**
 * Smart Local Fallback Bot (100% aligned with THE ALIBI: PROTOCOL ZERO 1-word gameplay)
 */
function generateLocalFallbackReply(params: AlibiBotParams): string {
  const { botSubjectId, assignedWord, wordPair, cycle, recentMessages, context } = params;
  const clues = getCluesForWord(wordPair, assignedWord);

  const lastOtherMsg = [...recentMessages]
    .reverse()
    .find((m) => m.sender !== 'SYSTEM' && m.sender !== botSubjectId);
  const lastOtherSender = lastOtherMsg?.sender as SubjectId | undefined;
  const other = pickOtherSubject(botSubjectId, lastOtherSender);
  const shortOther = other.replace('SUBJECT-', 'S-');

  // 1) Bot was directly FLAGGED under Emergency Spotlight
  if (context.type === 'flagged-self') {
    const accuser = context.flaggedBy
      ? context.flaggedBy.replace('SUBJECT-', 'S-')
      : shortOther;
    return pickUnique([
      `kok gw sih yg disorot, padahal jawaban gw paling masuk akal dr tadi`,
      `lah bkn gw anjir ${accuser}, coba baca lagi deh clue gw tadi nyambung bgt`,
      `ngaco nih ${accuser} asal flag, justru jawaban ${shortOther} td yg agak aneh`,
      `sumpah bkn gw, kata yg gw pegang jelas cocok bgt sama clue gw tadi`,
    ]);
  }

  // 2) Another player was FLAGGED under Emergency Spotlight
  if (context.type === 'flagged-other') {
    const targetShort = context.targetId.replace('SUBJECT-', 'S-');
    return pickUnique([
      `hmm agak aneh sih jawaban ${targetShort} tadi, kurang masuk sama pertanyaannya`,
      `nah kan gw jg ngerasa clue ${targetShort} agak melenceng dr yg lain`,
      `bentar deh ${targetShort} coba kasih 1 clue lagi biar jelas bkn saboteur`,
      `setuju sih ${targetShort} mencurigakan bgt pas ngejelasin kata dia tadi`,
    ]);
  }

  // Count how many times this bot has already spoken
  const botMessageCount = recentMessages.filter((m) => m.sender === botSubjectId).length;

  // 3) First turn of Cycle 1 -> directly answer Prompt 1 with matching clue[0]
  if (cycle === 1 && botMessageCount === 0 && clues[0]) {
    return maybeInjectNaturalTypo(clues[0]);
  }

  // 4) First turn of Cycle 2+ -> directly answer the new cycle's prompt with matching clue[1]
  const cyclePromptClueIndex = (cycle - 1) % Math.min(2, clues.length);
  const cyclePromptClue = clues[cyclePromptClueIndex];
  const alreadySentCycleClue = recentMessages.some(
    (m) => m.sender === botSubjectId && m.text.slice(0, 18) === cyclePromptClue?.slice(0, 18)
  );

  if (cycle >= 2 && cyclePromptClue && !alreadySentCycleClue) {
    return maybeInjectNaturalTypo(cyclePromptClue);
  }

  // 5) Second turn in a cycle / follow-up: either drop unused bonus clue OR react to another player's alibi
  const unusedClues = clues.filter(
    (c) =>
      !recentMessages.some(
        (m) => m.sender === botSubjectId && m.text.slice(0, 18) === c.slice(0, 18)
      )
  );

  // 55% chance to drop another specific clue if available, 45% chance to suspect previous speaker
  if (unusedClues.length > 0 && (Math.random() < 0.55 || !lastOtherSender)) {
    return maybeInjectNaturalTypo(unusedClues[0]);
  }

  if (lastOtherSender) {
    return pickUnique([
      `hmm agak aneh sih jawaban ${shortOther} tadi, kurang masuk sama pertanyaannya`,
      `bentar deh ${shortOther} kok clue lu agak beda arah sama kata yg gw pegang ya`,
      `jujur gw curiga sama ${shortOther}, jawabannya terlalu aman biar ga ketahuan`,
      `coba perhatiin jawaban ${shortOther} deh, kayaknya dia yg beda kata sendiri`,
      `gw masih yakin sama clue gw sih, tp ${shortOther} agak mencurigakan dr tadi`,
    ]);
  }

  return pickUnique(clues);
}

/**
 * Call Gemini or OpenAI-compatible LLM endpoint, falling back seamlessly to Smart Local Bot.
 */
export async function generateParasiteReply(params: AlibiBotParams): Promise<string> {
  if (!isExternalAIConfigured) {
    return generateLocalFallbackReply(params);
  }

  const { botSubjectId, assignedWord, currentPrompt, cycle, recentMessages, context } =
    params;

  const systemPrompt = buildParasiteSystemPrompt(
    botSubjectId,
    assignedWord,
    currentPrompt,
    cycle
  );

  const transcript = recentMessages
    .slice(-10)
    .map((m) => `${m.sender}: ${m.text}`)
    .join('\n');

  let situationNote = `Jawab pertanyaan pancingan "${currentPrompt}" secara natural sesuai kata rahasiamu tanpa menyebut kata itu, atau tanggapi alibi pemain sebelumnya.`;
  if (context.type === 'flagged-self') {
    situationNote = `Kamu (${botSubjectId}) baru saja di-FLAG / disorot lampu merah oleh ${context.flaggedBy ?? 'pemain lain'}! Bela dirimu secara santai dan yakinkan bahwa clue kamu masuk akal.`;
  } else if (context.type === 'flagged-other') {
    situationNote = `${context.targetId} baru saja di-FLAG / disorot lampu merah oleh ${context.flaggedBy ?? 'pemain lain'}. Beri tanggapan singkat yg natural.`;
  }

  const userPrompt = `Riwayat chat ruangan:\n${transcript || '(belum ada pesan)'}\n\nSituasi saat ini: ${situationNote}\nBalasan singkat 1 kalimat (${botSubjectId}):`;

  try {
    const isGemini =
      AI_ENDPOINT.includes('generativelanguage.googleapis.com') ||
      (!AI_ENDPOINT && AI_API_KEY.startsWith('AIza'));

    if (isGemini) {
      const model = AI_MODEL || 'gemini-2.0-flash';
      const url =
        AI_ENDPOINT ||
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(AI_API_KEY)}`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.9,
            maxOutputTokens: 80,
          },
        }),
      });

      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) return cleanBotOutput(rawText, botSubjectId, assignedWord);
    } else {
      const url = AI_ENDPOINT || 'https://api.openai.com/v1/chat/completions';
      const model = AI_MODEL || 'gpt-4o-mini';

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${AI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.9,
          max_tokens: 80,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });

      if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = data.choices?.[0]?.message?.content;
      if (rawText) return cleanBotOutput(rawText, botSubjectId, assignedWord);
    }
  } catch (err) {
    console.warn('[AlibiBot] Falling back to local clue bot:', err);
  }

  return generateLocalFallbackReply(params);
}

/**
 * Bot chooses a plausible target to vote against (never itself).
 */
export function chooseParasiteVote(
  botSubjectId: SubjectId,
  recentMessages: ChatMessage[],
  currentSpotlightTarget: SubjectId
): SubjectId {
  if (currentSpotlightTarget !== botSubjectId && Math.random() < 0.65) {
    return currentSpotlightTarget;
  }

  const recentSpeakers = recentMessages
    .filter((m) => m.sender !== 'SYSTEM' && m.sender !== botSubjectId)
    .map((m) => m.sender as SubjectId);

  if (recentSpeakers.length > 0) {
    return recentSpeakers[recentSpeakers.length - 1];
  }

  return pickOtherSubject(botSubjectId);
}

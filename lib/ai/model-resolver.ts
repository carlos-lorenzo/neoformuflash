import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import type { AiProvider } from '@neoformuflash/contracts';

/**
 * Fallback cheap-tier models used when live provider discovery fails or is
 * unavailable. Updated to current-generation provider model IDs.
 */
export const DEFAULT_MODELS: Record<AiProvider, string> = {
  openai: 'gpt-6-luna',
  anthropic: 'claude-haiku-5-5',
  google: 'gemini-flash-lite-latest',
  deepseek: 'deepseek-flash',
};

const MODEL_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const DISCOVERY_TIMEOUT_MS = 4_000;

interface CacheEntry {
  model: string;
  expiresAt: number;
}

const modelCache = new Map<AiProvider, CacheEntry>();

export function clearModelCache(): void {
  modelCache.clear();
}

export interface OpenAiModelCandidate {
  id: string;
  created?: number;
}

export interface AnthropicModelCandidate {
  id: string;
  created_at?: string;
}

export interface GoogleModelCandidate {
  name: string;
  supportedGenerationMethods?: string[];
}

export interface DeepSeekModelCandidate {
  id: string;
}

const OPENAI_EXCLUDED_RE =
  /(audio|realtime|tts|transcribe|whisper|embedding|moderation|image|dall-e|sora|search|codex|instruct|diarize|computer-use|deep-research|oss)/i;
const OPENAI_CHEAP_RE =
  /^gpt-(\d+)(?:\.(\d+))?-(luna|nano|mini)(?:-(\d{4}-\d{2}-\d{2}))?$/i;

const OPENAI_TIER_RANK: Record<string, number> = {
  luna: 3,
  nano: 2,
  mini: 1,
};

/**
 * Pick the newest cheap-tier OpenAI chat model (luna > nano > mini at the same
 * generation, preferring rolling un-dated aliases over dated snapshots).
 */
export function pickLatestOpenAiCheapModel(models: OpenAiModelCandidate[]): string | null {
  let best: {
    id: string;
    major: number;
    minor: number;
    tierRank: number;
    isAlias: number;
    dateScore: number;
    created: number;
  } | null = null;

  for (const m of models) {
    if (!m.id || OPENAI_EXCLUDED_RE.test(m.id)) continue;
    const match = m.id.match(OPENAI_CHEAP_RE);
    if (!match) continue;

    const major = Number(match[1]);
    const minor = match[2] ? Number(match[2]) : 0;
    const tier = match[3]!.toLowerCase();
    const tierRank = OPENAI_TIER_RANK[tier] ?? 0;
    const dateStr = match[4];
    const isAlias = dateStr ? 0 : 1;
    const dateScore = dateStr ? Number(dateStr.replace(/-/g, '')) : 0;
    const created = m.created ?? 0;

    if (!best) {
      best = { id: m.id, major, minor, tierRank, isAlias, dateScore, created };
      continue;
    }

    const cmp =
      major - best.major ||
      minor - best.minor ||
      tierRank - best.tierRank ||
      isAlias - best.isAlias ||
      dateScore - best.dateScore ||
      created - best.created;

    if (cmp > 0) {
      best = { id: m.id, major, minor, tierRank, isAlias, dateScore, created };
    }
  }

  return best?.id ?? null;
}

const ANTHROPIC_HAIKU_NEW_RE = /^claude-haiku-(\d+)-(\d+)(?:-(\d{8}))?$/i;
const ANTHROPIC_HAIKU_OLD_RE = /^claude-(\d+)-(\d+)-haiku(?:-(\d{8}))?$/i;

/**
 * Pick the newest Anthropic Haiku model (preferring rolling alias over dated
 * snapshot within the same major.minor generation).
 */
export function pickLatestAnthropicCheapModel(models: AnthropicModelCandidate[]): string | null {
  let best: {
    id: string;
    major: number;
    minor: number;
    isAlias: number;
    dateScore: number;
    createdAtMs: number;
  } | null = null;

  for (const m of models) {
    if (!m.id) continue;
    const match = m.id.match(ANTHROPIC_HAIKU_NEW_RE) ?? m.id.match(ANTHROPIC_HAIKU_OLD_RE);
    if (!match) continue;

    const major = Number(match[1]);
    const minor = Number(match[2]);
    const dateStr = match[3];
    const isAlias = dateStr ? 0 : 1;
    const dateScore = dateStr ? Number(dateStr) : 0;
    const createdAtMs = m.created_at ? Date.parse(m.created_at) || 0 : 0;

    if (!best) {
      best = { id: m.id, major, minor, isAlias, dateScore, createdAtMs };
      continue;
    }

    const cmp =
      major - best.major ||
      minor - best.minor ||
      isAlias - best.isAlias ||
      dateScore - best.dateScore ||
      createdAtMs - best.createdAtMs;

    if (cmp > 0) {
      best = { id: m.id, major, minor, isAlias, dateScore, createdAtMs };
    }
  }

  return best?.id ?? null;
}

const GOOGLE_EXCLUDED_RE = /(exp|preview|tts|image|thinking|live|audio|robotics|computer-use)/i;
const GOOGLE_FLASH_LITE_RE = /^gemini-(\d+)(?:\.(\d+))?-flash-lite(?:-\d+)?$/i;
const GOOGLE_FLASH_RE = /^gemini-(\d+)(?:\.(\d+))?-flash(?:-\d+)?$/i;

/**
 * Pick the newest Google Gemini cheap-tier model:
 *   1. `gemini-flash-lite-latest` rolling alias if listed
 *   2. Highest stable `gemini-X.Y-flash-lite`
 *   3. `gemini-flash-latest` or highest stable `gemini-X.Y-flash`
 */
export function pickLatestGoogleCheapModel(models: GoogleModelCandidate[]): string | null {
  const usable = models
    .filter(
      (m) =>
        m.name &&
        (!m.supportedGenerationMethods ||
          m.supportedGenerationMethods.includes('generateContent'))
    )
    .map((m) => m.name.replace(/^models\//, ''));

  if (usable.includes('gemini-flash-lite-latest')) {
    return 'gemini-flash-lite-latest';
  }

  let bestLite: { id: string; major: number; minor: number; isAlias: number } | null = null;
  for (const id of usable) {
    if (GOOGLE_EXCLUDED_RE.test(id)) continue;
    const match = id.match(GOOGLE_FLASH_LITE_RE);
    if (!match) continue;
    const major = Number(match[1]);
    const minor = match[2] ? Number(match[2]) : 0;
    const isAlias = /-\d+$/.test(id) ? 0 : 1;
    if (
      !bestLite ||
      major - bestLite.major > 0 ||
      (major === bestLite.major && minor - bestLite.minor > 0) ||
      (major === bestLite.major && minor === bestLite.minor && isAlias > bestLite.isAlias)
    ) {
      bestLite = { id, major, minor, isAlias };
    }
  }
  if (bestLite) return bestLite.id;

  if (usable.includes('gemini-flash-latest')) {
    return 'gemini-flash-latest';
  }

  let bestFlash: { id: string; major: number; minor: number; isAlias: number } | null = null;
  for (const id of usable) {
    if (GOOGLE_EXCLUDED_RE.test(id)) continue;
    const match = id.match(GOOGLE_FLASH_RE);
    if (!match) continue;
    const major = Number(match[1]);
    const minor = match[2] ? Number(match[2]) : 0;
    const isAlias = /-\d+$/.test(id) ? 0 : 1;
    if (
      !bestFlash ||
      major - bestFlash.major > 0 ||
      (major === bestFlash.major && minor - bestFlash.minor > 0) ||
      (major === bestFlash.major && minor === bestFlash.minor && isAlias > bestFlash.isAlias)
    ) {
      bestFlash = { id, major, minor, isAlias };
    }
  }
  return bestFlash?.id ?? null;
}

/**
 * Pick the preferred cheap DeepSeek non-reasoning model.
 */
export function pickLatestDeepSeekCheapModel(models: DeepSeekModelCandidate[]): string | null {
  const ids = new Set(models.map((m) => m.id));
  if (ids.has('deepseek-flash')) return 'deepseek-flash';
  if (ids.has('deepseek-chat')) return 'deepseek-chat';
  return null;
}

async function discoverModel(provider: AiProvider, apiKey: string): Promise<string | null> {
  switch (provider) {
    case 'openai': {
      const client = new OpenAI({ apiKey, timeout: DISCOVERY_TIMEOUT_MS });
      const page = await client.models.list();
      return pickLatestOpenAiCheapModel(page.data ?? []);
    }
    case 'anthropic': {
      const client = new Anthropic({ apiKey, timeout: DISCOVERY_TIMEOUT_MS });
      const page = await client.models.list({ limit: 100 });
      return pickLatestAnthropicCheapModel(page.data ?? []);
    }
    case 'google': {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',
        {
          headers: { 'x-goog-api-key': apiKey },
          signal: AbortSignal.timeout(DISCOVERY_TIMEOUT_MS),
        }
      );
      if (!res.ok) return null;
      const body = (await res.json()) as { models?: GoogleModelCandidate[] };
      return pickLatestGoogleCheapModel(body.models ?? []);
    }
    case 'deepseek': {
      const res = await fetch('https://api.deepseek.com/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(DISCOVERY_TIMEOUT_MS),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { data?: DeepSeekModelCandidate[] };
      return pickLatestDeepSeekCheapModel(body.data ?? []);
    }
  }
}

/**
 * Resolve the latest cheaper-tier model ID for `provider`.
 * Caches the resolved model ID per provider (never stores API keys) for 6 hours
 * and falls back cleanly to `DEFAULT_MODELS[provider]` on any error.
 */
export async function resolveModel(provider: AiProvider, apiKey: string): Promise<string> {
  const now = Date.now();
  const cached = modelCache.get(provider);
  if (cached && cached.expiresAt > now) {
    return cached.model;
  }

  try {
    const discovered = await discoverModel(provider, apiKey);
    const model = discovered ?? DEFAULT_MODELS[provider];
    modelCache.set(provider, { model, expiresAt: now + MODEL_CACHE_TTL_MS });
    return model;
  } catch {
    return DEFAULT_MODELS[provider];
  }
}

import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearModelCache,
  DEFAULT_MODELS,
  pickLatestAnthropicCheapModel,
  pickLatestDeepSeekCheapModel,
  pickLatestGoogleCheapModel,
  pickLatestOpenAiCheapModel,
} from './model-resolver';

describe('model-resolver', () => {
  beforeEach(() => {
    clearModelCache();
  });

  it('provides current-generation fallback defaults', () => {
    expect(DEFAULT_MODELS.openai).toBe('gpt-6-luna');
    expect(DEFAULT_MODELS.anthropic).toBe('claude-haiku-5-5');
    expect(DEFAULT_MODELS.google).toBe('gemini-flash-lite-latest');
    expect(DEFAULT_MODELS.deepseek).toBe('deepseek-flash');
  });

  describe('pickLatestOpenAiCheapModel', () => {
    it('prefers newer generation and luna over nano/mini, ignoring audio/realtime models', () => {
      const picked = pickLatestOpenAiCheapModel([
        { id: 'gpt-4o-mini', created: 100 },
        { id: 'gpt-5-nano', created: 200 },
        { id: 'gpt-5-mini', created: 200 },
        { id: 'gpt-6-luna-2026-09-01', created: 300 },
        { id: 'gpt-6-luna', created: 301 },
        { id: 'gpt-6-luna-realtime-preview', created: 400 },
        { id: 'gpt-6-luna-tts', created: 400 },
        { id: 'gpt-6-astra', created: 400 },
      ]);
      expect(picked).toBe('gpt-6-luna');
    });

    it('falls back to newer minor version or nano/mini when luna is absent', () => {
      expect(
        pickLatestOpenAiCheapModel([
          { id: 'gpt-5-mini' },
          { id: 'gpt-5.1-nano' },
          { id: 'gpt-5.1-mini' },
        ])
      ).toBe('gpt-5.1-nano');
    });

    it('returns null when no cheap chat model matches', () => {
      expect(pickLatestOpenAiCheapModel([{ id: 'gpt-6-astra' }])).toBeNull();
    });
  });

  describe('pickLatestAnthropicCheapModel', () => {
    it('picks the highest Haiku generation and prefers rolling alias over dated snapshot', () => {
      const picked = pickLatestAnthropicCheapModel([
        { id: 'claude-3-5-haiku-20241022' },
        { id: 'claude-haiku-4-5-20251001' },
        { id: 'claude-haiku-4-5' },
        { id: 'claude-haiku-5-5-20260901' },
        { id: 'claude-haiku-5-5' },
        { id: 'claude-sonnet-5-5' },
      ]);
      expect(picked).toBe('claude-haiku-5-5');
    });

    it('supports dated snapshots when no alias exists', () => {
      const picked = pickLatestAnthropicCheapModel([
        { id: 'claude-haiku-4-5-20251001' },
        { id: 'claude-haiku-5-5-20260901' },
      ]);
      expect(picked).toBe('claude-haiku-5-5-20260901');
    });
  });

  describe('pickLatestGoogleCheapModel', () => {
    it('prefers gemini-flash-lite-latest when present and usable for generateContent', () => {
      const picked = pickLatestGoogleCheapModel([
        { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-flash-lite-latest', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] },
      ]);
      expect(picked).toBe('gemini-flash-lite-latest');
    });

    it('picks highest stable flash-lite version when -latest alias is absent and ignores previews', () => {
      const picked = pickLatestGoogleCheapModel([
        { name: 'models/gemini-2.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-4.0-flash-lite-preview', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.5-flash-lite-tts', supportedGenerationMethods: ['generateContent'] },
      ]);
      expect(picked).toBe('gemini-3.5-flash-lite');
    });

    it('falls back to flash when no flash-lite model is available', () => {
      const picked = pickLatestGoogleCheapModel([
        { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] },
      ]);
      expect(picked).toBe('gemini-flash-latest');
    });
  });

  describe('pickLatestDeepSeekCheapModel', () => {
    it('prefers deepseek-flash over deepseek-chat and ignores deepseek-reasoner', () => {
      expect(
        pickLatestDeepSeekCheapModel([
          { id: 'deepseek-chat' },
          { id: 'deepseek-reasoner' },
          { id: 'deepseek-flash' },
        ])
      ).toBe('deepseek-flash');

      expect(
        pickLatestDeepSeekCheapModel([{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner' }])
      ).toBe('deepseek-chat');
    });
  });
});

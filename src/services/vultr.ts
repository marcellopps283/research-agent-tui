/**
 * Vultr Inference Service — OpenAI SDK Integration
 * 
 * Uses the official 'openai' package pointed at Vultr's inference endpoint.
 */
import OpenAI from 'openai';

const VULTR_API_KEY = process.env.VULTR_API_KEY || 'NF3WVWI6SO4KKVDAVCSCSOA2AZQGULJLTCXQ';
const VULTR_BASE_URL = 'https://api.vultrinference.com/v1';

// Dual-Model Architecture Tiers
export type ModelTier = 'tier1' | 'tier2' | 'tier3';

export const MODEL_TIERS: Record<ModelTier, string> = {
  tier1: 'deepseek-ai/DeepSeek-V4-Flash',     // Reasoning & Architect
  tier2: 'Qwen/Qwen3.6-27B',                  // Fast Execution & Extraction
  tier3: 'MiniMaxAI/MiniMax-M2.7'             // Cheap Background Compaction
};

export const DEFAULT_MODEL = MODEL_TIERS.tier1;

export const openai = new OpenAI({
  apiKey: VULTR_API_KEY,
  baseURL: VULTR_BASE_URL,
});

export function getModelName(tier: ModelTier = 'tier1'): string {
  return MODEL_TIERS[tier];
}

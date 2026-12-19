import { Env } from "../types";

export interface ModelPricingRate {
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
}

export interface PricingConfiguration {
  geminiModels: Record<string, ModelPricingRate>;
  defaultGeminiRate: ModelPricingRate;
  deepgramPerTokenGrantUsd: number;
}

/**
 * Configurable default estimated pricing rates (USD).
 * Separate from actual Google Cloud / Deepgram monthly invoices.
 * Can be overridden via Worker env GEMINI_MODEL_PRICING_JSON without code changes.
 */
export const DEFAULT_PRICING_CONFIG: PricingConfiguration = {
  geminiModels: {
    "gemini-3.1-flash-lite": { inputPer1MTokensUsd: 0.075, outputPer1MTokensUsd: 0.3 },
    "gemini-3.5-flash-lite": { inputPer1MTokensUsd: 0.075, outputPer1MTokensUsd: 0.3 },
    "gemini-flash-latest": { inputPer1MTokensUsd: 0.1, outputPer1MTokensUsd: 0.4 },
    "gemini-3.8-flash": { inputPer1MTokensUsd: 0.15, outputPer1MTokensUsd: 0.6 },
    "gemini-2.5-flash": { inputPer1MTokensUsd: 0.15, outputPer1MTokensUsd: 0.6 },
  },
  defaultGeminiRate: { inputPer1MTokensUsd: 0.1, outputPer1MTokensUsd: 0.4 },
  // Estimated average Deepgram temporary token usage (~30 min live interview audio at Nova streaming rate)
  deepgramPerTokenGrantUsd: 0.015,
};

export function getPricingConfig(env?: Env): PricingConfiguration {
  if (!env?.GEMINI_MODEL_PRICING_JSON) {
    return DEFAULT_PRICING_CONFIG;
  }
  try {
    const parsed = JSON.parse(env.GEMINI_MODEL_PRICING_JSON) as Partial<PricingConfiguration>;
    return {
      geminiModels: {
        ...DEFAULT_PRICING_CONFIG.geminiModels,
        ...(parsed.geminiModels || {}),
      },
      defaultGeminiRate: parsed.defaultGeminiRate || DEFAULT_PRICING_CONFIG.defaultGeminiRate,
      deepgramPerTokenGrantUsd:
        typeof parsed.deepgramPerTokenGrantUsd === "number"
          ? parsed.deepgramPerTokenGrantUsd
          : DEFAULT_PRICING_CONFIG.deepgramPerTokenGrantUsd,
    };
  } catch {
    return DEFAULT_PRICING_CONFIG;
  }
}

export function estimateGeminiCostUsd(
  model: string,
  inputTokens: number,
  outputTokens: number,
  env?: Env
): number {
  const cfg = getPricingConfig(env);
  const rate = cfg.geminiModels[model] || cfg.defaultGeminiRate;
  const inCost = (Math.max(0, inputTokens) / 1_000_000) * rate.inputPer1MTokensUsd;
  const outCost = (Math.max(0, outputTokens) / 1_000_000) * rate.outputPer1MTokensUsd;
  return Number((inCost + outCost).toFixed(6));
}

export interface ModelPricingProfile {
  name: string
  inputPer1MTokensUsd: number
  cachedInputPer1MTokensUsd: number
  outputPer1MTokensUsd: number
}

export interface TokenFinOpsInput {
  initialMonthlyRequests: number
  monthlyGrowthRate: number
  avgInputTokens: number
  avgOutputTokens: number
  promptCacheHitRate: number
  months?: number
}

export interface ModelTcoProjection {
  model: string
  month1CostUsd: number
  month12CostUsd: number
  annualTotalUsd: number
  costPer1kRequestsUsd: number
}

export const REFERENCE_MODEL_PROFILES: ModelPricingProfile[] = [
  {
    name: 'Frontier Reasoning Tier',
    inputPer1MTokensUsd: 3.0,
    cachedInputPer1MTokensUsd: 0.3,
    outputPer1MTokensUsd: 15.0,
  },
  {
    name: 'Balanced Production Tier',
    inputPer1MTokensUsd: 1.25,
    cachedInputPer1MTokensUsd: 0.125,
    outputPer1MTokensUsd: 5.0,
  },
  {
    name: 'High-Throughput Flash Tier',
    inputPer1MTokensUsd: 0.15,
    cachedInputPer1MTokensUsd: 0.015,
    outputPer1MTokensUsd: 0.6,
  },
]

export function projectModelTco(
  profile: ModelPricingProfile,
  input: TokenFinOpsInput
): ModelTcoProjection {
  const months = input.months ?? 12
  const cacheRate = Math.min(1, Math.max(0, input.promptCacheHitRate))
  const uncachedInputRate = 1 - cacheRate

  const costPerRequest =
    (input.avgInputTokens / 1_000_000) *
      (uncachedInputRate * profile.inputPer1MTokensUsd +
        cacheRate * profile.cachedInputPer1MTokensUsd) +
    (input.avgOutputTokens / 1_000_000) * profile.outputPer1MTokensUsd

  let annualTotal = 0
  let month1Cost = 0
  let finalMonthCost = 0

  for (let month = 0; month < months; month += 1) {
    const monthlyVolume = input.initialMonthlyRequests * Math.pow(1 + input.monthlyGrowthRate, month)
    const cost = monthlyVolume * costPerRequest
    if (month === 0) month1Cost = cost
    if (month === months - 1) finalMonthCost = cost
    annualTotal += cost
  }

  return {
    model: profile.name,
    month1CostUsd: Number(month1Cost.toFixed(2)),
    month12CostUsd: Number(finalMonthCost.toFixed(2)),
    annualTotalUsd: Number(annualTotal.toFixed(2)),
    costPer1kRequestsUsd: Number((costPerRequest * 1000).toFixed(4)),
  }
}

/**
 * Evaluates tiered routing (e.g., 75% Flash + 25% Frontier) vs sending 100% of traffic to a frontier model.
 */
export function calculateTieredRoutingSavings(
  frontier: ModelTcoProjection,
  flash: ModelTcoProjection,
  flashShare = 0.75
): { blendedAnnualUsd: number; annualSavingsUsd: number; savingsPercent: number } {
  const clampedShare = Math.min(1, Math.max(0, flashShare))
  const blendedAnnualUsd =
    frontier.annualTotalUsd * (1 - clampedShare) + flash.annualTotalUsd * clampedShare
  const annualSavingsUsd = Math.max(0, frontier.annualTotalUsd - blendedAnnualUsd)
  const savingsPercent =
    frontier.annualTotalUsd === 0 ? 0 : (annualSavingsUsd / frontier.annualTotalUsd) * 100

  return {
    blendedAnnualUsd: Number(blendedAnnualUsd.toFixed(2)),
    annualSavingsUsd: Number(annualSavingsUsd.toFixed(2)),
    savingsPercent: Number(savingsPercent.toFixed(1)),
  }
}

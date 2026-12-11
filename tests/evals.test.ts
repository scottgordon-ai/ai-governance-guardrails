import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { evaluateRagCase, runRagEvalSuite, type RagEvalCase } from '../src/evals/rag-eval'
import {
  REFERENCE_MODEL_PROFILES,
  projectModelTco,
  calculateTieredRoutingSavings,
} from '../src/evals/token-finops'

describe('RAG Citation Grounding & Faithfulness Eval Harness', () => {
  it('passes all baseline enterprise governance RAG cases', () => {
    const fixturePath = path.resolve(process.cwd(), 'data', 'sample-rag-cases.json')
    const cases = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as RagEvalCase[]
    const summary = runRagEvalSuite(cases)

    expect(summary.totalCases).toBe(3)
    expect(summary.passedCases).toBe(3)
    expect(summary.avgCitationValidity).toBe(1)
    expect(summary.avgFaithfulness).toBeGreaterThanOrEqual(0.75)
  })

  it('flags hallucinated citations and ungrounded claims', () => {
    const badCase: RagEvalCase = {
      id: 'hallucinated-01',
      question: 'Are static keys allowed?',
      retrievedChunks: [
        {
          id: 'policy-1',
          title: 'IAM Policy',
          content: 'Static API keys are prohibited. Use Managed Identity RBAC.',
        },
      ],
      modelAnswer: 'Static keys are allowed for legacy microservices using wildcard tokens.',
      citedChunkIds: ['policy-999'],
      expectedTerms: ['prohibited', 'Managed Identity'],
    }

    const score = evaluateRagCase(badCase)
    expect(score.passed).toBe(false)
    expect(score.hallucinatedCitations).toEqual(['policy-999'])
    expect(score.missingTerms).toEqual(['prohibited', 'Managed Identity'])
  })
})

describe('12-Month LLM Token FinOps Projection', () => {
  it('computes accurate prompt-caching TCO and tiered routing savings', () => {
    const input = {
      initialMonthlyRequests: 50_000,
      monthlyGrowthRate: 0.1,
      avgInputTokens: 2_500,
      avgOutputTokens: 450,
      promptCacheHitRate: 0.6,
    }

    const frontier = projectModelTco(REFERENCE_MODEL_PROFILES[0]!, input)
    const flash = projectModelTco(REFERENCE_MODEL_PROFILES[2]!, input)

    expect(frontier.annualTotalUsd).toBeGreaterThan(flash.annualTotalUsd * 10)
    expect(frontier.month12CostUsd).toBeGreaterThan(frontier.month1CostUsd)

    const routing = calculateTieredRoutingSavings(frontier, flash, 0.75)
    expect(routing.savingsPercent).toBeGreaterThan(70)
    expect(routing.blendedAnnualUsd).toBeLessThan(frontier.annualTotalUsd)
  })
})

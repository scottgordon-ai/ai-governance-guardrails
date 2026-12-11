export interface SourceChunk {
  id: string
  title: string
  content: string
}

export interface RagEvalCase {
  id: string
  question: string
  retrievedChunks: SourceChunk[]
  modelAnswer: string
  citedChunkIds: string[]
  expectedTerms: string[]
}

export interface RagCaseScore {
  caseId: string
  citationValidityRate: number
  termRecallRate: number
  faithfulnessScore: number
  hallucinatedCitations: string[]
  missingTerms: string[]
  passed: boolean
}

export interface RagSuiteSummary {
  totalCases: number
  passedCases: number
  passRate: number
  avgFaithfulness: number
  avgCitationValidity: number
  results: RagCaseScore[]
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was',
  'were', 'must', 'have', 'has', 'not', 'all', 'any', 'can', 'will', 'within',
  'per', 'under', 'over', 'before', 'after', 'only', 'using', 'used', 'should',
])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token))
}

export function evaluateRagCase(evalCase: RagEvalCase, minPassFaithfulness = 0.7): RagCaseScore {
  const validChunkIds = new Set(evalCase.retrievedChunks.map((c) => c.id))
  const hallucinatedCitations = evalCase.citedChunkIds.filter((id) => !validChunkIds.has(id))

  const citationValidityRate =
    evalCase.citedChunkIds.length === 0
      ? 0
      : (evalCase.citedChunkIds.length - hallucinatedCitations.length) / evalCase.citedChunkIds.length

  const lowerAnswer = evalCase.modelAnswer.toLowerCase()
  const missingTerms = evalCase.expectedTerms.filter(
    (term) => !lowerAnswer.includes(term.toLowerCase())
  )
  const termRecallRate =
    evalCase.expectedTerms.length === 0
      ? 1
      : (evalCase.expectedTerms.length - missingTerms.length) / evalCase.expectedTerms.length

  const contextTokens = new Set(
    evalCase.retrievedChunks.flatMap((chunk) => tokenize(chunk.content))
  )
  const answerTokens = tokenize(evalCase.modelAnswer)
  const groundedTokens = answerTokens.filter((token) => contextTokens.has(token))
  const faithfulnessScore =
    answerTokens.length === 0 ? 0 : groundedTokens.length / answerTokens.length

  const passed =
    hallucinatedCitations.length === 0 &&
    citationValidityRate >= 1 &&
    termRecallRate >= 0.8 &&
    faithfulnessScore >= minPassFaithfulness

  return {
    caseId: evalCase.id,
    citationValidityRate: Number(citationValidityRate.toFixed(3)),
    termRecallRate: Number(termRecallRate.toFixed(3)),
    faithfulnessScore: Number(faithfulnessScore.toFixed(3)),
    hallucinatedCitations,
    missingTerms,
    passed,
  }
}

export function runRagEvalSuite(cases: RagEvalCase[]): RagSuiteSummary {
  const results = cases.map((c) => evaluateRagCase(c))
  const passedCases = results.filter((r) => r.passed).length
  const totalCases = results.length
  const avgFaithfulness =
    totalCases === 0
      ? 0
      : results.reduce((acc, r) => acc + r.faithfulnessScore, 0) / totalCases
  const avgCitationValidity =
    totalCases === 0
      ? 0
      : results.reduce((acc, r) => acc + r.citationValidityRate, 0) / totalCases

  return {
    totalCases,
    passedCases,
    passRate: totalCases === 0 ? 0 : Number((passedCases / totalCases).toFixed(3)),
    avgFaithfulness: Number(avgFaithfulness.toFixed(3)),
    avgCitationValidity: Number(avgCitationValidity.toFixed(3)),
    results,
  }
}

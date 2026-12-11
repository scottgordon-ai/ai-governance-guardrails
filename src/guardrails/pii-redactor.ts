export type PiiCategory =
  | 'AWS_ACCESS_KEY'
  | 'API_SECRET_TOKEN'
  | 'JWT'
  | 'SSN'
  | 'CREDIT_CARD'
  | 'EMAIL'
  | 'US_PHONE'

export interface RedactionSummary {
  redactedText: string
  redactionCount: number
  categoriesDetected: PiiCategory[]
  /** Reversible token map kept strictly in-memory for trusted post-processing; never log this map. */
  tokenMap: Record<string, string>
}

interface PatternRule {
  category: PiiCategory
  regex: RegExp
  validate?: (match: string) => boolean
}

function passesLuhnCheck(raw: string): boolean {
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19) return false
  let sum = 0
  let shouldDouble = false
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i])
    if (shouldDouble) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    shouldDouble = !shouldDouble
  }
  return sum % 10 === 0
}

const RULES: PatternRule[] = [
  {
    category: 'AWS_ACCESS_KEY',
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    category: 'API_SECRET_TOKEN',
    regex: /\b(?:sk-[a-zA-Z0-9_-]{20,}|sk-ant-[a-zA-Z0-9_-]{20,}|ghp_[a-zA-Z0-9]{30,}|re_[a-zA-Z0-9_]{20,})\b/g,
  },
  {
    category: 'JWT',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    category: 'SSN',
    regex: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
  },
  {
    category: 'CREDIT_CARD',
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
    validate: passesLuhnCheck,
  },
  {
    category: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: 'US_PHONE',
    regex: /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\b\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g,
  },
]

/**
 * Deterministically scrubs PII and credential tokens before payloads cross an external LLM boundary.
 * Produces stable per-call placeholders (`[REDACTED_EMAIL_1]`) so structured responses remain coherent
 * while zero raw secrets or PII leave the trusted boundary.
 */
export function redactPiiAndSecrets(input: string): RedactionSummary {
  let output = input
  const counters = new Map<PiiCategory, number>()
  const reverseLookup = new Map<string, string>()
  const tokenMap: Record<string, string> = {}
  const detected = new Set<PiiCategory>()
  let redactionCount = 0

  for (const rule of RULES) {
    output = output.replace(rule.regex, (match) => {
      if (rule.validate && !rule.validate(match)) {
        return match
      }
      const existingToken = reverseLookup.get(match)
      if (existingToken) {
        redactionCount += 1
        return existingToken
      }
      const nextIdx = (counters.get(rule.category) ?? 0) + 1
      counters.set(rule.category, nextIdx)
      const placeholder = `[REDACTED_${rule.category}_${nextIdx}]`
      reverseLookup.set(match, placeholder)
      tokenMap[placeholder] = match
      detected.add(rule.category)
      redactionCount += 1
      return placeholder
    })
  }

  return {
    redactedText: output,
    redactionCount,
    categoriesDetected: Array.from(detected),
    tokenMap,
  }
}

/**
 * Restores redacted placeholders strictly inside the trusted application boundary if needed.
 */
export function restoreRedactedTokens(text: string, tokenMap: Record<string, string>): string {
  let restored = text
  for (const [placeholder, original] of Object.entries(tokenMap)) {
    restored = restored.split(placeholder).join(original)
  }
  return restored
}

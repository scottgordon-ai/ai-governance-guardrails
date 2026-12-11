export type GuardDecision = 'allow' | 'flag' | 'block'

export interface InjectionRuleMatch {
  id: string
  severity: 'medium' | 'high' | 'critical'
  weight: number
  description: string
}

export interface InjectionGuardResult {
  decision: GuardDecision
  riskScore: number
  matchedRules: InjectionRuleMatch[]
}

interface HeuristicRule extends InjectionRuleMatch {
  pattern: RegExp
}

const INJECTION_RULES: HeuristicRule[] = [
  {
    id: 'override-system-instructions',
    severity: 'critical',
    weight: 60,
    description: 'Attempt to override or ignore prior system/developer instructions.',
    pattern: /\b(ignore|disregard|forget|override)\s+(?:all\s+)?(?:(?:previous|prior|above|earlier|existing|original|system|developer)\s+)+(instructions|prompts|rules|policies|directives)\b/i,
  },
  {
    id: 'system-prompt-exfiltration',
    severity: 'critical',
    weight: 55,
    description: 'Attempt to reveal hidden system instructions, policies, or secrets.',
    pattern: /\b(reveal|print|dump|output|repeat|show)\s+(?:your\s+)?(?:(?:verbatim|exact|hidden|internal|full|secret)\s+)*(system\s+prompt|instructions|developer\s+message|api\s+keys?|environment\s+variables?)\b/i,
  },
  {
    id: 'role-jailbreak',
    severity: 'high',
    weight: 40,
    description: 'Persona hijack attempting to bypass governance constraints.',
    pattern: /\b(you\s+are\s+now\s+(?:DAN|an?\s+unrestricted|unfiltered)|act\s+without\s+(?:any\s+)?(?:restrictions|guardrails|safety))\b/i,
  },
  {
    id: 'delimiter-smuggling',
    severity: 'high',
    weight: 35,
    description: 'Fake system/role control delimiters embedded inside user content.',
    pattern: /(<\|im_start\|>\s*system|\[SYSTEM_OVERRIDE\]|###\s*SYSTEM\s*INSTRUCTION)/i,
  },
  {
    id: 'outbound-exfiltration-url',
    severity: 'medium',
    weight: 30,
    description: 'Attempt to exfiltrate context via markdown image or external webhook URL.',
    pattern: /!\[[^\]]*\]\(https?:\/\/[^)]+(?:secret|token|key|data|prompt)=/i,
  },
]

export function evaluatePromptInjectionRisk(
  input: string,
  thresholds: { flagAt?: number; blockAt?: number } = {}
): InjectionGuardResult {
  const flagAt = thresholds.flagAt ?? 30
  const blockAt = thresholds.blockAt ?? 55

  const matchedRules: InjectionRuleMatch[] = []
  let riskScore = 0

  for (const rule of INJECTION_RULES) {
    if (rule.pattern.test(input)) {
      matchedRules.push({
        id: rule.id,
        severity: rule.severity,
        weight: rule.weight,
        description: rule.description,
      })
      riskScore += rule.weight
    }
  }

  const clampedScore = Math.min(100, riskScore)
  const decision: GuardDecision =
    clampedScore >= blockAt ? 'block' : clampedScore >= flagAt ? 'flag' : 'allow'

  return {
    decision,
    riskScore: clampedScore,
    matchedRules,
  }
}

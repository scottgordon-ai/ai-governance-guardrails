import { type ZodType } from 'zod'
import { redactPiiAndSecrets, type PiiCategory } from './pii-redactor'
import { evaluatePromptInjectionRisk, type GuardDecision } from './injection-guard'
import { enforceOutputSchema } from './schema-firewall'

export interface GovernanceAuditEvent {
  timestamp: string
  decision: GuardDecision
  injectionRiskScore: number
  piiRedactionCount: number
  piiCategories: PiiCategory[]
  schemaCompliant: boolean
  latencyMs: number
}

export interface GovernedCallOptions<Output> {
  userPrompt: string
  outputSchema: ZodType<Output>
  executor: (sanitizedPrompt: string) => Promise<string>
  onAudit?: (event: GovernanceAuditEvent) => void
}

export type GovernedCallResult<T> =
  | { ok: true; data: T; audit: GovernanceAuditEvent }
  | { ok: false; reason: 'INJECTION_BLOCKED' | 'SCHEMA_VIOLATION'; error: string; audit: GovernanceAuditEvent }

/**
 * Reference end-to-end governed LLM boundary:
 * 1. Injection & exfiltration screening
 * 2. Deterministic PII & credential redaction (zero raw PII leaves the boundary)
 * 3. Model invocation
 * 4. Strict Zod structured-output enforcement
 * 5. Zero-PII governance audit telemetry
 */
export async function executeGovernedLlmCall<Output>(
  options: GovernedCallOptions<Output>
): Promise<GovernedCallResult<Output>> {
  const startedAt = Date.now()
  const injection = evaluatePromptInjectionRisk(options.userPrompt)
  const redaction = redactPiiAndSecrets(options.userPrompt)

  if (injection.decision === 'block') {
    const audit: GovernanceAuditEvent = {
      timestamp: new Date().toISOString(),
      decision: injection.decision,
      injectionRiskScore: injection.riskScore,
      piiRedactionCount: redaction.redactionCount,
      piiCategories: redaction.categoriesDetected,
      schemaCompliant: false,
      latencyMs: Date.now() - startedAt,
    }
    options.onAudit?.(audit)
    return {
      ok: false,
      reason: 'INJECTION_BLOCKED',
      error: `Blocked prompt due to high injection risk (${injection.riskScore}/100).`,
      audit,
    }
  }

  const rawModelOutput = await options.executor(redaction.redactedText)
  const validated = enforceOutputSchema(rawModelOutput, options.outputSchema)

  const audit: GovernanceAuditEvent = {
    timestamp: new Date().toISOString(),
    decision: injection.decision,
    injectionRiskScore: injection.riskScore,
    piiRedactionCount: redaction.redactionCount,
    piiCategories: redaction.categoriesDetected,
    schemaCompliant: validated.ok,
    latencyMs: Date.now() - startedAt,
  }
  options.onAudit?.(audit)

  if (!validated.ok) {
    return {
      ok: false,
      reason: 'SCHEMA_VIOLATION',
      error: `${validated.error} (${validated.issues.join('; ')})`,
      audit,
    }
  }

  return {
    ok: true,
    data: validated.data,
    audit,
  }
}

export * from './pii-redactor'
export * from './injection-guard'
export * from './schema-firewall'

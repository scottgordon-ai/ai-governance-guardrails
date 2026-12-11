import { type ZodType } from 'zod'

export interface SchemaFirewallSuccess<T> {
  ok: true
  data: T
  extractedFromFence: boolean
}

export interface SchemaFirewallFailure {
  ok: false
  error: string
  issues: string[]
}

export type SchemaFirewallResult<T> = SchemaFirewallSuccess<T> | SchemaFirewallFailure

function extractJsonPayload(raw: string): { jsonText: string; extractedFromFence: boolean } {
  const trimmed = raw.trim()
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenceMatch && fenceMatch[1]) {
    return { jsonText: fenceMatch[1].trim(), extractedFromFence: true }
  }
  return { jsonText: trimmed, extractedFromFence: false }
}

/**
 * Enforces strict Zod runtime schema validation on untrusted LLM text output.
 * Prevents hallucinated fields, missing citations, or malformed JSON from reaching downstream systems.
 */
export function enforceOutputSchema<Output>(
  rawOutput: string,
  schema: ZodType<Output>
): SchemaFirewallResult<Output> {
  const { jsonText, extractedFromFence } = extractJsonPayload(rawOutput)

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(jsonText)
  } catch (err) {
    return {
      ok: false,
      error: 'Model output was not valid JSON.',
      issues: [err instanceof Error ? err.message : 'JSON parse error'],
    }
  }

  const result = schema.safeParse(parsedJson)
  if (!result.success) {
    return {
      ok: false,
      error: 'Model output violated required Zod schema contract.',
      issues: result.error.issues.map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`),
    }
  }

  return {
    ok: true,
    data: result.data,
    extractedFromFence,
  }
}

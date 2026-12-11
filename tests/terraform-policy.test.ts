import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function readTf(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8')
}

describe('Terraform Policy-as-Code Security Baselines', () => {
  it('enforces least-privilege IAM, KMS rotation, and VPCE isolation in AWS Bedrock module', () => {
    const mainTf = readTf('terraform/aws-bedrock-guardrails/main.tf')
    const varsTf = readTf('terraform/aws-bedrock-guardrails/variables.tf')

    expect(mainTf).toContain('enable_key_rotation     = true')
    expect(mainTf).toContain('aws:SourceVpce')
    expect(mainTf).toContain('kms:ViaService')
    expect(mainTf).toContain('bedrock:InvokeModel')
    expect(mainTf).not.toContain('bedrock:*')
    expect(mainTf).not.toContain('kms:*')
    expect(mainTf).not.toMatch(/resources\s*=\s*\[\s*"\*"\s*\]/)
    expect(varsTf).toContain('!endswith(arn, "*")')
  })

  it('disables static API keys and public network access in Azure OpenAI module', () => {
    const mainTf = readTf('terraform/azure-openai-guardrails/main.tf')

    expect(mainTf).toContain('public_network_access_enabled = false')
    expect(mainTf).toContain('local_auth_enabled            = false')
    expect(mainTf).toContain('azurerm_private_endpoint')
    expect(mainTf).toContain('Cognitive Services OpenAI User')
  })
})

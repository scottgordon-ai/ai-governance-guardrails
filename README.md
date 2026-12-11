# AI Governance Guardrails

[![CI — Guardrails, Evals & Terraform Policy](https://github.com/scottgordon-ai/ai-governance-guardrails/actions/workflows/ci.yml/badge.svg)](https://github.com/scottgordon-ai/ai-governance-guardrails/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

**Production-ready reference architecture for enterprise AI governance and hardened cloud-native foundations** — maintained by **[Scott Gordon Advisory](https://scottgordon.ai)**.

Combines hardened **AWS Bedrock** & **Azure OpenAI** Terraform modules, deterministic **PII & secret redaction**, **prompt-injection risk scoring**, **strict Zod structured-output enforcement**, and an offline **RAG grounding & 12-month LLM Token FinOps harness**.

---

## Architecture Overview

```mermaid
flowchart LR
    Client["Application / Agent Request"] --> Inj["Injection & Exfiltration Guard\n(Risk Score: allow / flag / block)"]
    Inj --> Pii["Deterministic PII & Secret Redactor\n(SSN, Luhn CC, Email, AWS/API Keys)"]
    Pii --> Boundary["Hardened Cloud AI Boundary\nAWS Bedrock (VPCE + Explicit ARNs)\nAzure OpenAI (Private Endpoint + Entra ID)"]
    Boundary --> Schema["Zod Structured-Output Firewall\n(JSON Fence Extraction + Runtime Contract)"]
    Schema --> App["Trusted Downstream System"]
    Pii -. Zero-PII Metadata .-> Audit["KMS-Encrypted Audit Telemetry\n(Categories & Counts Only)"]
    Schema -. Offline CI Gate .-> Eval["RAG Grounding & Token FinOps Harness"]
```

---

## What's Inside

| Module | Path | Highlights |
| :--- | :--- | :--- |
| **PII & Secret Firewall** | [`src/guardrails/pii-redactor.ts`](./src/guardrails/pii-redactor.ts) | Scrubs AWS keys, API tokens, JWTs, SSNs, Luhn-validated credit cards, emails, and US phone numbers with reversible in-memory placeholders and zero raw PII in logs. |
| **Prompt Injection Guard** | [`src/guardrails/injection-guard.ts`](./src/guardrails/injection-guard.ts) | Scores instruction overrides, system-prompt exfiltration, persona jailbreaks, delimiter smuggling, and markdown exfiltration links (`allow` / `flag` / `block`). |
| **Schema Firewall** | [`src/guardrails/schema-firewall.ts`](./src/guardrails/schema-firewall.ts) | Enforces strict runtime Zod contracts on untrusted model output with fenced-JSON extraction. |
| **RAG & FinOps Evals** | [`src/evals/`](./src/evals) | Deterministic citation validity, lexical faithfulness, unsupported-claim detection, and 12-month prompt-caching / tiered-routing TCO modeling. |
| **AWS Bedrock Terraform** | [`terraform/aws-bedrock-guardrails/`](./terraform/aws-bedrock-guardrails) | Explicit foundation model ARNs (zero wildcards), `aws:SourceVpce` restriction, KMS CMK with annual rotation, `kms:ViaService` conditions, encrypted CloudWatch logs. |
| **Azure OpenAI Terraform** | [`terraform/azure-openai-guardrails/`](./terraform/azure-openai-guardrails) | `local_auth_enabled = false` (zero static API keys), `public_network_access_enabled = false`, Private Endpoint, and least-privilege Entra ID Managed Identity RBAC. |
| **Diagnostic Rubric** | [`docs/diagnostic-rubric.md`](./docs/diagnostic-rubric.md) | 5-domain AI & Cloud-Native readiness scorecard (IAM, Zero-Retention PII, RAG Evals, LLM FinOps, Shadow AI). |

---

## Quick Start (Zero API Keys Required)

```bash
git clone https://github.com/scottgordon-ai/ai-governance-guardrails.git
cd ai-governance-guardrails
npm install

# Run strict TypeScript check, full unit test suite (including Terraform policy checks), and RAG/FinOps evals
npm run verify

# Run the live governed LLM boundary demo (PII redaction + injection block)
npm run demo
```

---

## Hardened Cloud Controls Enforced in CI

Every commit is automatically verified by [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) and [`tests/terraform-policy.test.ts`](./tests/terraform-policy.test.ts):
- Zero wildcard IAM actions (`bedrock:*`, `kms:*`) or wildcard resources (`"*"`)
- Explicit Bedrock model ARN validation (`!endswith(arn, "*")`) and private VPC endpoint enforcement (`aws:SourceVpce`)
- Azure OpenAI static API keys disabled (`local_auth_enabled = false`) and public network ingress disabled (`public_network_access_enabled = false`)
- Automated `terraform fmt -check -recursive` verification

---

## About Scott Gordon Advisory

Built and maintained by **Scott Gordon** — Principal Advisor at **[Scott Gordon Advisory](https://scottgordon.ai)** (Fractional AI Governance & Cloud-Native Architecture).

- **2-Week AI & Cloud-Native Diagnostic:** Posture audit, RAG/PII risk scan, token unit-economics benchmark, and prioritized 90-day execution roadmap.
- **Fractional AI & Cloud-Native Architect:** Weekly leadership sync + 24-hour async architecture & PR review SLA across Terraform/IaC, IAM, and production RAG pipelines.

[scottgordon.ai](https://scottgordon.ai) · [Book a 20-Minute Fit Call](https://calendar.app.google/sXnXpsqJErrw3QUD9) · [LinkedIn](https://www.linkedin.com/in/scott-gordon-advisory/)

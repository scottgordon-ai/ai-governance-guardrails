# AI & Cloud-Native Governance Diagnostic Rubric

A practical scoring rubric used during 2-week architecture diagnostics to establish empirical ground truth before scaling production AI workloads.

| Domain | Red (High Exposure) | Yellow (Partial Controls) | Green (Audit-Ready) |
| :--- | :--- | :--- | :--- |
| **1. Cloud & Identity Posture (IAM)** | Static API keys in `.env`/CI, wildcard IAM policies (`bedrock:*`), public model endpoints. | Short-lived credentials on some services; mixed VPC & public endpoints. | OIDC / Managed Identity everywhere (`local_auth_enabled = false`), explicit model ARNs, Private Endpoints / `aws:SourceVpce`. |
| **2. Data & PII Zero-Retention** | Raw customer PII/secrets sent directly to third-party LLM APIs; prompts logged verbatim. | Ad-hoc regex filters in one service; vendor zero-data-retention unverified. | Deterministic boundary redaction + zero-PII audit telemetry + contractual Zero Data Retention (ZDR) across all model vendors. |
| **3. RAG & Output Reliability** | No offline eval set; unparsed LLM prose fed into downstream workflows; unverified citations. | Manual spot-checks before releases; basic JSON parsing without retries. | Automated CI eval suite (faithfulness + citation validity gates) + strict Zod/Pydantic schema firewall on every structured call. |
| **4. LLM FinOps & Unit Economics** | All traffic routed to frontier reasoning models; no prompt caching or spend alerts. | Basic usage dashboard; manual model selection per feature. | Tiered model routing (Flash/Balanced/Frontier), prompt caching (>50% hit rate), automated GCP/AWS budget caps & per-feature TCO tracking. |
| **5. Shadow AI & Vendor Governance** | Engineers pasting proprietary code/data into unapproved consumer AI accounts. | Written acceptable-use memo with no technical enforcement. | Approved enterprise AI endpoints, egress controls, vendor security checklist, and quarterly model/access reviews. |

---

*Need an independent, fixed-scope assessment across these five domains? Visit **[scottgordon.ai](https://scottgordon.ai)** for details on the 2-Week AI & Cloud-Native Diagnostic.*

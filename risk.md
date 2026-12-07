# Software Risk Analysis

## 1. Document Metadata
* **Project / System Name:** WaterYouPrompting
* **Author / Owner:** Naina Kalra, Diego Lobera, Maria Bacchetta
* **Date & Version:** 2026-12-07 | v1.0
* **Review Cadence:** [e.g., Weekly sprint review / Bi-weekly]

## 2. Scope & Context
* **In Scope:** [Modules, services, infrastructure, or release milestones covered]
* **Out of Scope:** [Unrelated systems or future phases]
* **Key Assumptions:** [e.g., Third-party API SLA holds at 99.9%]

## 3. Risk Scoring Scale
* **Likelihood (1–5):** 1 = Rare (<10%), 2 = Unlikely (10–25%), 3 = Possible (25–50%), 4 = Likely (50–75%), 5 = Almost Certain (>75%)
* **Impact (1–5):** 1 = Negligible, 2 = Minor, 3 = Moderate (delays/rework), 4 = Major (outage/budget hit), 5 = Severe (data loss/compliance failure)
* **Risk Score:** `Likelihood × Impact` (1–25)
  * **15–25:** High / Critical
  * **8–14:** Medium
  * **1–7:** Low

## 4. Risk Register

| ID | Category | Risk Description | Likelihood (1–5) | Impact (1–5) | Score | Strategy | Mitigation & Contingency Plan | Owner | Status |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- |
| R-01 | Technical | Third-party payment API rate limits under peak load | 3 | 4 | 12 | Mitigate | Add exponential backoff, queue retries, and cache idempotency keys | @dev | Open |
| R-02 | Security | Misconfigured cloud bucket exposes PII | 2 | 5 | 10 | Avoid / Mitigate | Enforce IaC policy checks in CI and restrict IAM roles to least privilege | @sec | In Progress |
| R-03 | Schedule | Key engineer out for two weeks mid-sprint | 3 | 3 | 9 | Mitigate | Pair-program critical path tasks and document architecture decisions early | @em | Open |

> **Response Strategies:** **Avoid** (eliminate cause), **Mitigate** (lower likelihood or impact), **Transfer** (insure/outsource), **Accept** (monitor low-priority risks).

## 5. Monitoring & Escalation
* **Early Warning Triggers:** [Specific metrics, test failures, or schedule slip thresholds]
* **Escalation Path:** [Who gets paged or looped in when a risk crosses a threshold]

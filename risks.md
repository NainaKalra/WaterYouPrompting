# Software Risk Analysis

## Document Metadata
* **Project / System Name:** WaterYouPrompting
* **Author / Owner:** Naina Kalra, Diego Lobera, Maria Bacchetta
* **Date & Version:** 2026-12-07 | v1.0
* **Review Cadence:** [e.g., Weekly sprint review / Bi-weekly]

## Scope & Context
* **In Scope:** Classifying user prompts as easy or hard and giving an estimate of water saved. 
* **Out of Scope:** Giving an exact amount of water saved


## Risk Register


| Risk | Mitigation |
| :--- | :--- |
| Misclassification (hard prompts flagged as easy, or the reverse) | Data Augmentation |
| Inaccurate environmental claims | Keep disclaimer, update citations based on new research |
| UI changes in ChatGPT, Gemeni and Claude which breaks prompt detection | Test regularly, fail silently

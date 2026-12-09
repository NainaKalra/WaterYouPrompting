# WaterYouPrompting 

A Chrome extension that helps you think before you prompt.

## What does it do?

When you type a question into ChatGPT, this extension checks it first:

- **If your question is simple** (like "what is the capital of France" or "define gravity") — it gently reminds you that a quick Google search might be faster, and asks if you'd like to search instead.
- **If your question actually needs AI** (like debugging code, writing something creative, or personal advice) — it stays out of your way and lets you continue normally.

The goal is **not to block AI**. It's to make people pause for a second and ask: "do I really need AI for this?" Small changes like this can reduce unnecessary computing power and energy use over time.

## Why we built this

Generative AI uses real energy and resources every time it runs, including precious drinking water. A lot of simple questions people ask AI could just as easily be answered with a normal search engine. This extension nudges users toward the right tool for the right question — so they make conscious decisions. 

## How it works

1. **Detects** your prompt when you submit it on ChatGPT, Gemeni or Claude
2. **Classifies** it as either "easy to search" or "needs AI," using a mix of simple rules and a small trained model
3. **Shows a gentle nudge** if the question looks easy to search, with the option to search instead or continue with AI anyway
4. **Logs your choice locally** on your own device (not on any server) so you can see your own usage patterns over time

## Tech stack

- Chrome Extension (Manifest V3)
- HTML, CSS, JavaScript
- Python (for training the classifier)
- scikit-learn (TF-IDF + Logistic Regression model)
- Local storage only — no cloud, no external servers, your data stays on your device

## Project status

Work in progress — student project, currently in development.

## Project documents

- `requirements.md` — what the project needs to do
- `Risk.md` — known risks and how we're handling them
- 'vectorizer.json' - turns text into numbers
- 'model_coefficients.json' - turns numbers into EASY or HARD

## Demo
WaterYouPrompting gives users a gentle nudge to choose the right tool for the task, without blocking useful AI interactions.
1. Simple greetings and low-effort prompts
When a user enters a short greeting such as hey, the extension suggests skipping the prompt instead of using an AI request.
<img width="1437" height="587" alt="Screenshot 2026-12-08 at 7 23 07 PM" src="https://github.com/user-attachments/assets/b1ceceef-4f74-4e91-b0e2-e154a6d12684" />


3. Questions that are easy to search
For straightforward factual questions, the extension offers a quick-search option while still allowing the user to continue with AI.
<img width="1179" height="482" alt="Screenshot 2026-12-08 at 7 23 25 PM" src="https://github.com/user-attachments/assets/97bfbbb4-4562-4ca5-bef5-a4dc58c69325" />


5. Complex prompts are allowed through
When a prompt appears to need AI assistance, the extension stays out of the way and lets the user continue normally.
<img width="1357" height="870" alt="Screenshot 2026-12-08 at 7 23 48 PM" src="https://github.com/user-attachments/assets/790c06b1-4603-4a0e-a8bc-700ece72eb2a" />


7. Duplicate prompt detection
If the user submits a question they have already asked, the extension flags the repeat and suggests tweaking it before sending again.
<img width="1138" height="460" alt="Screenshot 2026-12-08 at 7 22 33 PM" src="https://github.com/user-attachments/assets/d43118f3-43e5-455c-8938-f9229e8372f8" />


9. Personal water-use estimate
The dashboard summarizes estimated water savings and the user's prompt activity. These figures are estimates, not exact measurements.
<img width="435" height="609" alt="Screenshot 2026-12-08 at 7 24 58 PM" src="https://github.com/user-attachments/assets/e4e82971-bd7d-4731-a7be-57eef89dd5d7" />

## DEMO Video

https://github.com/user-attachments/assets/784249ea-53d7-4d8a-bfcc-6e97c5abc28f


## Disclaimer

Any environmental impact numbers shown in this extension (like energy or water use) are estimates based on published research, shown as ranges with sources — not exact measurements. We take this seriously and don't want to make claims we can't back up.

## References

Elsworth, C., Huang, K., Patterson, D., Schneider, I., Sedivy, R., Goodman, S., Townsend, B., Ranganathan, P., Dean, J., Vahdat, A., Gomes, B., & Manyika, J. (2025). *Measuring the environmental impact of delivering AI at Google Scale.* https://doi.org/10.48550/arXiv.2508.15734. 

Li, P., Yang, J., Islam, M. A., & Ren, S. (2025). *Making AI less "thirsty": Uncovering and addressing the secret water footprint of AI models* Communications of the ACM, 68(7), 54–61. https://doi.org/10.1145/3724499

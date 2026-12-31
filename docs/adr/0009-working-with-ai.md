# 9. AI writes the code, the owner makes the decisions

2026-12-29

## Context

An AI agent starts each task without remembering the last one. It writes code faster than a person can read it, and it can sound sure while being wrong. What isn't written down gets decided again, differently.

## Decision

- **The rules are in the repository**, for any agent: `AGENTS.md` for everyone, `CODING_STANDARDS.md` for code and tests, `SECURITY_STANDARDS.md` for accounts and personal data, `API_STANDARDS.md` for routes, `PRODUCT.md` for what the app does, and one skill for each procedure. [Claude Code](https://code.claude.com/docs/en/memory) and [Codex](https://learn.chatgpt.com/docs/build-skills) both read them.
- **An issue says how to know it's done**, with something that passes or fails.
- **The proof is a test that fails without the change**, not the agent's word.
- **Sensitive changes get a second review**, by an agent that didn't write them and doesn't know what the first one concluded.
- **A deeper review, with a tool from outside, is suggested and never automatic.** The owner decides each time. Each thing it finds leaves a test, a question for the second review and the reason it got through, so the same mistake isn't paid for twice.
- **The owner makes the decisions listed in `AGENTS.md`**, deploys, and says what reaches `main` ([ADR 10](0010-develop-branch.md)).
- **A correction becomes a rule**, in the file where the next agent will look.

## Alternatives

- **One agent that writes and reviews.** It tends to agree with itself. The second review of the shared rules ([ADR 7](0007-shared-rules.md)) found that one request could make the API answer with hundreds of megabytes, after every test had passed.
- **Everything in one long file.** Agents follow short instructions better. [Claude Code recommends](https://code.claude.com/docs/en/memory) fewer than 200 lines.

## Consequences

- A rule that a script can check moves to lint or CI, where it can't be forgotten.
- The second review costs time and tokens, so it isn't for every change.
- The first extra review, on 2026-12-30, found a leak that a written rule already forbade ([#123](https://github.com/samuelpietra/retrovia/pull/123)) and links that a migration had broken ([#121](https://github.com/samuelpietra/retrovia/pull/121)). A rule alone didn't stop the first one, so a lesson is a test and a question too.
- Files the agents would only write for each other, such as reports in JSON, are left out until something reads them.

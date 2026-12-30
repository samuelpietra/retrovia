# 10. AI merges into develop, the owner into main

2026-12-29

## Context

Waiting for the owner on every pull request stops the work whenever they are away. Merging into `main` without them would put code there that nobody looked at, and there is no test environment yet where they could see it running.

## Decision

- **`develop` is `main` plus the issues that wait for the owner.** The AI merges into it when every check is green.
- **Each issue is one commit.** Its pull request into `develop` is squashed, and neither branch has merge commits. Taking an issue back means reverting one commit.
- **The owner decides what goes to `main`, and it goes in one pull request from `develop`.** An issue that isn't approved is reverted in `develop` first.
- **That pull request is merged with "Rebase and merge".** It [adds each commit to `main`](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges) on its own, without a merge commit.
- **`develop` always starts from the latest `main`.** GitHub deletes it when its pull request is merged, and the AI creates it again from `main`. Neither branch ever needs a force push.
- **`develop` stays at most five commits ahead of `main`.** Later issues build on earlier ones, so a long line makes one hard to leave out. The owner raises the limit as the rounds go well.
- **It is temporary.** Once there is a deploy to a test environment, the AI merges into `main`, that environment shows it, and the owner decides what goes to production.

## Alternatives

- **Leave the pull requests open until the owner comes back.** Each one would start without the one before it, and they would conflict at the end.
- **Squash `develop` into `main`.** Five issues would become one commit, and none could be taken back alone.
- **A merge commit.** It keeps each issue, but `main` stops being a straight line.
- **One pull request into `main` for each issue.** The owner already approved it, so a second one only repeats the work.
- **Merge into `main` right away.** It is where this is going, but today a mistake would only be seen after it was there.

## Consequences

- The commits in `main` lose GitHub's "Verified" mark, because it [can't sign a rebase](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification).
- GitHub can require a straight history and green checks on each branch. It can't tell the owner from the AI, which uses the owner's account, so who merges into `main` is a rule of `AGENTS.md`.
- An issue stays open until its commit reaches `main`, because GitHub [only closes it there](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue).
- CodeQL checks pull requests into `develop` only while the branch [is protected](https://docs.github.com/en/code-security/concepts/code-scanning/setup-types).

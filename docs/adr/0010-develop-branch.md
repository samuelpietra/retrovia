# 10. AI merges into develop, the owner into main

2026-12-29

## Context

Waiting for the owner on every pull request stops the work whenever they are away. Merging into `main` without them would put code there that nobody looked at, and there is no test environment yet where they could see it running.

## Decision

- **`develop` is `main` plus the issues that wait for the owner.** The AI merges into it when every check is green.
- **Both branches only take one squash commit for each pull request.** Neither has merge commits, so an issue can be taken back by reverting one commit.
- **The owner decides what goes to `main`, issue by issue.** Each approved one gets a pull request of its own from the latest `main`, with only its commit.
- **`develop` always starts from the latest `main`.** After `main` moves, `develop` is rebuilt: `main` first, then the issues that still wait. It is the only shared branch where a force push is allowed.
- **At most five issues wait at a time.** Later ones build on earlier ones, so a long line makes one hard to leave out.
- **It is temporary.** Once there is a deploy to a test environment, the AI merges into `main`, that environment shows it, and the owner decides what goes to production.

## Alternatives

- **Leave the pull requests open until the owner comes back.** Each one would start without the one before it, and they would conflict at the end.
- **One pull request from `develop` into `main`.** Squashed, five issues would become one commit. With a merge commit, `main` would stop being a straight line.
- **Merge into `main` right away.** It is where this is going, but today a mistake would only be seen after it was there.

## Consequences

- Each issue has two pull requests, one into `develop` and one into `main`, and its checks run twice.
- GitHub can require a straight history and green checks on each branch. It can't tell the owner from the AI, which uses the owner's account, so who merges into `main` is a rule of `AGENTS.md`.
- An issue stays open until its commit reaches `main`, because GitHub [only closes it there](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue).
- CodeQL checks pull requests into `develop` only while the branch [is protected](https://docs.github.com/en/code-security/concepts/code-scanning/setup-types).

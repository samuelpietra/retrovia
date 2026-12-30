# 10. AI merges into develop, the owner into main

2026-12-29

## Context

Waiting for the owner on every pull request stops the work whenever they are away. Merging into `main` without them would put code there that nobody looked at, and there is no test environment yet where they could see it running.

## Decision

- **`develop` is `main` plus the issues that wait for the owner.** The AI merges into it when every check is green.
- **`develop` has the same rules on GitHub as `main`**: a pull request, green checks and no force push.
- **The owner decides what goes to `main`**, looking at several issues together. One that isn't approved is reverted in `develop` first.
- **It goes with a merge commit.** Each issue keeps its own commit, so one can still be reverted later. A squash would turn them all into one.
- **At most five issues wait at a time.** Later ones build on earlier ones, and that makes taking one back harder.
- **It is temporary.** Once there is a deploy to a test environment, the AI merges into `main`, that environment shows it, and the owner decides what goes to production.

## Alternatives

- **Leave the pull requests open until the owner comes back.** Each one would start without the one before it, and they would conflict at the end.
- **Merge into `main` right away.** It is where this is going, but today a mistake would only be seen after it was there.

## Consequences

- An issue stays open until its commit reaches `main`, because GitHub [only closes it there](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue).
- CodeQL checks pull requests into `develop` only while the branch [is protected](https://docs.github.com/en/code-security/concepts/code-scanning/setup-types).

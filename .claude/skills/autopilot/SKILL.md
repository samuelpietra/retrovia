---
name: autopilot
description: Deliver Retrovia issues one after the other into develop while the owner is away, and report when they come back. Use when the owner asks for it.
---

# Autopilot

Nothing here reaches `main` or production. `develop` is `main` plus the issues that wait for the owner.

## Before the owner leaves

Read the next issues and collect every decision that belongs to the owner, listed in `AGENTS.md`. Ask them all at once, each with a recommendation. An issue that still misses one stays out of the queue.

## One issue at a time

1. Take the next issue, as the `ticket` skill says. A blocker counts as done when it is in `develop`.
2. Create its branch from `develop` and follow the `ticket` skill. The proof compares with `develop`: `npm run proof -- origin/develop`.
3. Open the pull request into `develop`.
4. Merge it when every check is green and the second review, if the issue needs one, has nothing left. Squash it, with `Closes #<n>` in the commit message: GitHub closes the issue when that commit reaches `main`.
5. Take the next one.

A choice that isn't the owner's never stops the work: take the one you recommend and write it in the pull request.

## When to stop

- **Five issues wait for the owner.** The more there are, the harder it is to take one back.
- **The same problem survived three attempts.** Write what was tried in the issue, add `needs:owner` and take another one.
- **`develop` is broken.** Revert the last merge first, and look for the cause after.
- **No issue is ready.**

## The report

One line for each issue: what a person can do now, with links to the issue and the pull request. Then what stopped and why, and what needs a decision. Keep the details for when the owner asks.

The owner says what stays, what changes and what goes back. To take an issue back, revert its commit in `develop`. When everything left is approved, open one pull request from `develop` into `main` and merge it with a merge commit, so each issue keeps its own commit.

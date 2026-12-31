---
name: autopilot
description: Deliver several Retrovia issues into develop, in parallel when they don't conflict, while the owner is away, and report when they come back. Use when the owner asks for it.
---

# Autopilot

Nothing here reaches `main` or production. `develop` is the latest `main` plus the issues that wait for the owner, one squash commit each.

## Before the owner leaves

Read the next issues and collect every decision that belongs to the owner, listed in `AGENTS.md`. Ask them all at once, each with a recommendation. An issue that still misses one stays out of the queue.

## Several issues at once

Each issue has its own agent, branch and pull request. Two issues go one after the other when:

- one needs what the other delivers;
- both change the database schema;
- both change the same screen, route or shared rule.

`develop` and its limit belong to everyone. Before starting an issue, count the commits already there and the issues in progress, whoever is working on them. If together they reach the limit, don't start.

## Each issue

First, check that `develop` has everything in `main`: `git merge-base --is-ancestor origin/main origin/develop`. If not, stop and find out how something reached `main` without it.

1. Take an issue that nobody is working on, as the `ticket` skill says. A blocker counts as done when it is in `develop`.
2. Create its branch from `develop` and follow the `ticket` skill. The proof compares with `develop`: `npm run proof -- origin/develop`.
3. Open the pull request into `develop`.
4. If another issue was merged in the meantime, merge `develop` into the branch and wait for the checks again.
5. Count the commits in `develop` once more, then merge when every check is green and the second review, if the issue needs one, has nothing left. Squash it, with `Closes #<n>` in the commit message: GitHub closes the issue when that commit reaches `main`.
6. Take the next one.

A choice that isn't the owner's never stops the work: take the one you recommend and write it in the pull request.

## When to stop

- **`develop` is five commits ahead of `main`**, counting every one: `git rev-list --count origin/main..origin/develop`. Only the owner raises the limit.
- **The same problem survived three attempts.** Write what was tried in the issue, add `needs:owner` and take another one.
- **`develop` is broken.** Nobody merges anything else. Revert the merge that broke it first, and look for the cause after.
- **No issue is ready.**

## The report

One line for each issue: what a person can do now, with links to the issue and the pull request. Then what stopped and why, and what needs a decision. Keep the details for when the owner asks.

## Into main

Only after the owner says what goes, what changes and what is dropped.

1. Revert in `develop` what wasn't approved, with a pull request. The revert goes to `main` too, and `Closes #<n>` closes the issue there, so open it again if it still has to be done.
2. Open one pull request from `develop` into `main`, with one line and a link for each issue.
3. When every check is green, merge it with "Rebase and merge". Never squash it: each issue has to stay as its own commit.
4. GitHub deletes `develop`. Create it again from the latest `main`, with the same name, so its rules on GitHub apply again.

Never force push `main` or `develop`.

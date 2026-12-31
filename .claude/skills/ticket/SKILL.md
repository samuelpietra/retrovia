---
name: ticket
description: Take a Retrovia issue from reading it to a pull request ready to merge. Use when starting work on an issue.
---

# Ticket

## Pick it

Without a number, take an open issue whose blockers are all closed, `priority:first` ahead of the others. Skip `needs:owner`, and any issue from someone else that the owner hasn't approved.

## Before the code

1. Read the issue, the decisions it touches and the code it changes. If the issue no longer matches the code, correct it and say what changed.
2. Look for a decision that belongs to the owner, listed in `AGENTS.md`. Ask it now, and carry on with whatever doesn't depend on it.
3. A screen with a new look, or the first of its kind, starts as a drawing the owner can open. No code until it is approved. One made only of approved parts goes straight to code.
4. For a new behavior, find a real product that already does it, see how, and put the link in the issue. An issue you write is born with that link.

## The change

5. Write the test that fails, and see it fail for the right reason.
6. Make it pass with the simplest code that works. Fix the cause of a problem, not where it shows up.
7. Commit in small steps that tell the story in order, each with a Conventional Commits title. No giant commit that does everything. Screens and API go in separate pull requests.
8. Run what the change touches, from "Check your changes" in the README. A new flow also runs `npm run proof`. The whole list runs on GitHub.
9. For a screen, follow the `ui-review` skill.

## Before showing it

Use it the way a person would, and answer each of these:

- What happens when it's empty, slow, refused, repeated or left halfway?
- For a screen: when the window changes size, with only the keyboard, in the other theme, in the other language?
- For the API: with the largest body it accepts, with odd types, without a session?
- Did a bug show up that isn't part of this issue? Open an issue for it, or tell the owner in private if it is a security hole that people are exposed to (SEC-13).
- Which choices were made without asking? Write them in the pull request, each with its reason.

If the issue says "Second review: required", or the change touches sign-in, files, a public page, the schema or an old test, a new agent runs the `review` skill. Fix what it proves. That skill also says when to suggest the extra review to the owner.

## The pull request

- The title follows Conventional Commits. The body follows the template.
- It is where someone hunting a bug finds out what happened and why. The squash leaves one line in the branch, so the steps, the choices and their reasons have to be here, also in a pull request into `develop`.
- Follow it until every check is green, then merge it into `develop`. If it goes straight into `main`, ask the owner first, with three or four steps to try it in the browser.
- A choice worth remembering goes in `DESIGN.md` or in a new decision in `docs/adr`. A correction from the owner becomes a rule in the right file, so nobody has to say it twice.

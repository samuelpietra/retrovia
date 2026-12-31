---
name: review
description: Second review of a change by an agent that didn't write it. Use for sign-in, files, public pages, the schema and changed tests, or when an issue asks for it.
---

# Second review

Whoever wrote the code doesn't review it. Give a new agent the branch and the issue, never your conclusions.

## For the reviewer

Read the issue, `AGENTS.md`, `PRODUCT.md`, `CODING_STANDARDS.md`, `SECURITY_STANDARDS.md` and the whole diff. Build `main` and the branch, and compare how they behave. Don't edit, commit or comment on GitHub.

Look for what would hurt someone in production:

- **Access.** A way to skip a check, or to reach something that belongs to someone else.
- **Leaks.** A password, an email or a sign that an account exists, in an answer, a log, an error or the time it takes.
- **Data.** A migration or a delete that loses something.
- **Lost behavior.** Something `main` refused or did that the branch doesn't.
- **Odd requests.** Empty, enormous, repeated, the wrong type. An answer that takes too long or grows too large.
- **Tests that lie**, as `CODING_STANDARDS.md` defines them, and old tests that check less than before.
- **Docs that say something the code doesn't do.**

Then answer these. Each one comes from a mistake that got past the tests and the first review:

- **What do two requests tell together?** Each answer can be safe alone. Chain the routes as a stranger would, such as signing up with someone's email and then signing in, and compare every difference: status, body, headers, time and emails sent.
- **Does it work with what already exists?** Tests start from an empty database. Fill one with the version in `main`, run the migration and use what was there: a link already sent, an open session, an old record.
- **What does the library do that nobody asked for?** Look for what it deletes, expires, retries or sends by default, and for what the next issue will turn on.
- **Does an old test defend the mistake?** A test can demand exactly what a rule forbids. Read the ones around the change against `AGENTS.md` and `SECURITY_STANDARDS.md`, not only against the code.

Prove each suspicion by running the app or writing a test that fails. Drop what you can't prove, and leave taste out.

## The answer

At most eight findings, the worst first. For each: the file and line, what happens to whom, how it was proven and the smallest fix. Then say what was checked and is fine.

## The extra review

A deeper review with a tool from outside. It costs far more than this one, so it only runs with the owner's yes. Suggest it, with the reason and an estimate of the cost:

- after a large change to signing in or to who can see what;
- with the first upload of files;
- with a migration that changes data people already have;
- before the app opens to the public;
- when many changes to security, the API or the database are waiting together to go to `main`.

For security, use the diff review of [security-audit](https://github.com/cloudflare/security-audit-skill), never the full audit unless the owner asks for it. For code that is more than the problem needs, use `ponytail-review`, from [Ponytail](https://github.com/DietrichGebert/ponytail). Keep both outside the repository, and prove each finding before showing it.

## What a finding leaves behind

Fixing it isn't enough. The pull request that fixes a finding of the extra review also brings:

1. **A test or a lint rule** that fails if the mistake comes back. When neither can catch it, the pull request says why.
2. **A question in this file**, wide enough to catch similar mistakes. If a question here should have caught it, rewrite that one instead of adding another.
3. **Why it got through**: a missing rule, a missing test, or a rule that nobody followed.

The same mistake found twice means the lesson didn't work. Tell the owner.

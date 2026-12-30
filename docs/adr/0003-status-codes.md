# 3. Pick the status code that says what happened

2026-12-29

## Context

An API that answers `200`, `400` or `500` to everything makes the web app read the body to find out what happened, and makes a problem harder to trace. HTTP already has [a code for most cases](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status).

## Decision

Each route uses the most precise code for each outcome, and its docs list all of them.

| Code  | When                                                         | Example                                 |
| ----- | ------------------------------------------------------------ | --------------------------------------- |
| `200` | It worked, and the answer has data                           | Listing vehicles, editing a visit       |
| `201` | Something was created                                        | A new vehicle                           |
| `202` | The request was accepted, and the work happens later         | Signing up, asking for a password reset |
| `204` | It worked, and there is nothing to send back                 | Signing out, deleting a fill-up         |
| `400` | The API can't read the request                               | Malformed JSON                          |
| `401` | The person is not signed in                                  | An ended session                        |
| `403` | The API understood and refuses                               | Signing up while it is closed           |
| `404` | It doesn't exist, or belongs to someone else                 | Another person's vehicle                |
| `409` | The request is fine, but clashes with what is already stored | Two changes to the same record at once  |
| `410` | It existed, and doesn't work anymore                         | An expired link to confirm the email    |
| `413` | The file is too large                                        | A photo over the limit                  |
| `415` | The file type is not accepted                                | A spreadsheet sent as an invoice        |
| `422` | The data was read, but breaks a rule                         | An odometer that is not a whole number  |
| `429` | Too many tries. The answer says when to try again            | The 6th wrong password in a minute      |
| `503` | The API is running, but something it needs is not            | The database is down                    |

- **`500` is never chosen.** It means a bug.
- **Someone else's data answers `404`, not `403`**, because a `403` would confirm that it exists.
- **Signing in before confirming the email answers `401`, as a wrong password does.** Anyone can sign up with someone else's email and a password of their own, so a different answer would tell who already has an account. OWASP asks for [one answer for every failure](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#authentication-and-error-messages). With the right password, the email gets a new link.
- **Sign-up and password reset give the same `202` to any address**, so nobody can find out who has an account. [ADR 5](0005-accounts.md) has the details.
- **A new code enters the table with the first route that needs it.** The list is a guide, not a goal.

## Consequences

- Nest answers `201` to every `POST` and `200` to the rest, so a route that means something else has to [say so](https://docs.nestjs.com/controllers) with `@HttpCode()`.
- The web app picks the text of an error from its status. A code with a meaning of its own on one screen, such as `403` on sign-up, gets its text with that screen.

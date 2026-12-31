# Security standards

What keeps people's accounts and data safe. Each rule has an ID, so a review can point to it. The reasons and the numbers are in the linked decisions. Loosening a rule needs [the owner's yes](AGENTS.md#never-without-the-owners-yes).

## What never gets out

- **SEC-1. Never reveal whether an email has an account**, on the screen, in an answer or in how long it takes ([ADR 5](docs/adr/0005-accounts.md)).
- **SEC-2. Nothing identifies a person before they sign in**: no id, name, email or password in a URL, a cookie or an answer. A random code with no meaning, such as the token of a link, is fine.
- **SEC-3. Protect the password.** It never shows up in a log, an error, a URL or an answer.
- **SEC-4. An API log has the account's id, never the email.** The message of an error can have the email, so log its code ([ADR 12](docs/adr/0012-email.md)).

## Signing in

- **SEC-5. Better Auth signs people in, behind our own routes.** Its routes stay closed, and only what the app needs is on ([ADR 13](docs/adr/0013-better-auth.md)).
- **SEC-6. A link sent by email expires, and opening it changes nothing by itself**, because mail scanners open links too. The database only has the hash of its token ([ADR 12](docs/adr/0012-email.md)).
- **SEC-7. A route that checks a password or sends an email has a limit of tries** ([ADR 13](docs/adr/0013-better-auth.md)).

## Who can see what

- **SEC-8. Every API route needs a session** unless it is marked with `@Public()`.
- **SEC-9. A session doesn't say whose record it is.** Who can open it is checked in one place, and everything inside it asks that place. Here, the record is the car ([OWN-2](PRODUCT.md#who-has-the-car)).
- **SEC-10. Someone else's record answers `404`**, the same as one that doesn't exist ([ADR 3](docs/adr/0003-status-codes.md)).
- **SEC-11. The browser only runs our scripts and only talks to our address** ([ADR 11](docs/adr/0011-content-security-policy.md)). An exception names one exact address, never every `https:` one.

## Threats

The [threat model](docs/threat-model.md) says what can go wrong with the most sensitive data of the product, and which issue brings each protection.

- **SEC-12. Read it before working on an issue it names**, and cite the threat in the pull request, such as `T1`.
- **SEC-13. A hole in something that people already use isn't written in public first.** The repository is public, so it goes to the owner in private, and into an issue or the threat model once it is fixed.

# 13. Sign in with Better Auth, on our own routes and database

2026-12-30

## Context

#8 is the first issue that needs a session. The first choice was [express-session](https://github.com/expressjs/session) with a small store of our own, and it was almost ready when the owner asked why a complete library had been left out.

The answer didn't hold. The choice had been made by looking only at #8, while a code that expires (#82), passkeys (#83) and Google (#84) were already in the backlog, each asking for one more library. The other reason was the number of security advisories of Better Auth, and that number says little by itself:

| Package                                                          | Advisories | Critical |
| ---------------------------------------------------------------- | ---------- | -------- |
| [Next.js](https://github.com/vercel/next.js), already in use     | 84         | 7        |
| [Better Auth](https://github.com/better-auth/better-auth)        | 27         | 3        |
| [Auth.js](https://github.com/nextauthjs/next-auth) (`next-auth`) | 14         | 3        |
| express-session                                                  | 0          | 0        |

They were counted on 2026-12-30 in npm's advisory database, over every published version. The version in use, 1.7.32, has none. By their titles, about 19 of the 27 are about extras that Retrovia doesn't turn on, such as signing in by phone. express-session has zero because it only keeps sessions: everything else would be our code, with nobody outside looking for mistakes in it.

## Decision

**[Better Auth](https://better-auth.com) takes care of sessions and of checking the password.** It runs inside our API and stores everything in our PostgreSQL.

- **Only what Retrovia already needs is on.** Passkeys, Google and the code that expires stay in the backlog, each with its own issue and its own yes from the owner.
- **Our routes call it, and its own routes stay closed.** It has [an API for the server](https://better-auth.com/docs/concepts/api), so a controller calls a function. The status codes, the API docs, the generated client and the screens stay as they are, and a route that nobody asked for is never open. It also needs no adapter for Nest: the one that exists is [maintained by the community](https://better-auth.com/docs/integrations/nestjs).
- **The tables have its names and columns**: `User`, `Account`, `Session` and `Verification`. It checks them, and refuses to work when one is missing. `Account` there is a way to sign in, such as a password, while the screens and the API still say "account" for the person's.
- **The password keeps its Argon2id hash** from [ADR 5](0005-accounts.md), in place of the scrypt that comes with the library.
- **A session ends after 30 days without use**, and using the app renews it at most once a day. The library does both with two settings. There is no limit for someone who keeps using it.
- **Every session of a person can end at once.** Tested with more than one browser in the same account: signing out everywhere and resetting the password ended every session on the next request. Changing the password can do the same or keep the one in use. This was the owner's condition for the change.

- **The browser that signed up enters as soon as the email is confirmed.** Signing up leaves a cookie with a random proof of who chose the password. It has nothing made from the password, the database only has its hash, and it looks the same when the email already has an account. The proof only works together with the link, the one time the link activates the account. Any other browser goes to sign-in, because the link alone only proves who reads the email. If someone signs up again with the same address, the password changes and the first proof stops working.

Signing up and confirming the email stay as our code, on the new tables, because the library is weaker in two points of [ADR 12](0012-email.md):

- When someone signs up again before confirming, it keeps the first password. With ours, the newest one wins, so a stranger who signs up first with someone's address doesn't hold it.
- Its link confirms the email as soon as it is opened, by a person or by a mail scanner, and a new link doesn't cancel the previous one.

### Who uses it

[Rallly](https://github.com/lukevella/rallly), [Formbricks](https://github.com/formbricks/formbricks), [Dokploy](https://github.com/Dokploy/dokploy) and [Novu](https://github.com/novuhq/novu) have it in their `package.json`. Novu is the closest to this repository, with an API in NestJS. It has around [20 million downloads a week](https://socket.dev/npm/package/better-auth), and its team [joined Vercel](https://better-auth.com/blog/better-auth-joins-vercel) in July 2026.

### What the change costs

Before it, the accounts were 947 of the 6,860 lines of the project, tests included. The tables change and so do the lines that read and write them. No screen, text, email or address changes. Nobody has a real account yet, so nobody has to sign in again.

Leaving it later is possible: the accounts and the hashes are in our database, in an open format, and only the API knows the library. What would be lost are the open sessions.

## Alternatives

- **express-session with our own store.** It does what #8 asks with fewer packages: Better Auth brings 16 others. Each new way to sign in would need its own library and its own glue, in the part of the app where a mistake costs the most. Changing after people have accounts would cost much more than now.
- **Auth.js.** With an email and a password it [only works with JWT](https://github.com/nextauthjs/next-auth/blob/main/packages/core/src/providers/credentials.ts), so a session couldn't be ended from the server. It is now maintained by the Better Auth team, who [recommend Better Auth for new projects](https://better-auth.com/blog/authjs-joins-better-auth).
- **`@nestjs/authentication`.** It is the official package, but its first stable version is from December 2026. The same reason kept `@nestjs/mail` out.
- **A service, such as [Clerk](https://clerk.com/pricing).** Its free plan covers 50,000 people, but passkeys, a second factor and sessions longer than 7 days cost $25 a month. The accounts would live on someone else's servers.

## Consequences

- **It moves fast.** From November 24 to December 23 there were five versions with fixes. Dependabot brings them every week, and they can't wait.
- A choice that lasts now starts by reading every open issue on the same subject, backlog included, and says what leaving it would cost. The rule is in [AGENTS.md](../../AGENTS.md).
- **The limit of tries is [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting)**, because the library only counts tries on its own routes, and by IP address. Here, five tries a minute for each email that is typed, with or without an account. Changing address doesn't help someone who guesses, but anyone can keep a person from signing in for a minute. Each IP address also has a limit in an hour: 30 tries to sign in, like [Discourse](https://github.com/discourse/discourse/blob/main/config/site_settings.yml), 10 sign-ups, 10 new links and 10 requests for a new password. It slows down someone who tries a common password on many accounts, or fills inboxes: one address can cause 60 emails in an hour at most, because signing in before confirming sends a link too. Every request counts, also the right passwords, so a large office can reach it. IPv6 addresses count by their /64 network, which one person has whole. The count is in memory, so restarting the API clears it. The address comes from the platform in front of the web app, so the API can never be open to the internet by itself: it would believe any address it was told (#6).
- **The cookie has the session's token and a signature**, so someone who reads the database can't use what is there. Running the API needs `BETTER_AUTH_SECRET`, which makes the signature. Changing it signs everyone out.
- **The session has no IP address and no browser.** The library can keep both, and nothing in Retrovia needs them.
- **Only `apps/api/src/auth` knows the library**, and the lint refuses it anywhere else. The rest of the API asks `AuthService` to sign in, start or end a session and say who is signed in. The rules of Retrovia would stay if the library left.

- **The library creates, expires and spends the link that sets a new password**, and ends every session. The database has the token's hash, a newer link replaces the last one unless both are asked for at the same moment, and setting the password doesn't sign in, as [OWASP asks](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). An account that waits for its confirmation gets that link instead.

- **Two things around the new password are ours.** The library ends the sessions before the new password is there, so someone signing in with the old one at that moment would stay in: signing in checks again that the password is the same, and setting a new one ends the sessions again. The library also looks for a link by what was sent, without the hash, so the stored name is one that it never looks for. A second review found and proved both.

## When to look again

Confirming the email is our code, because the library's own doesn't follow our rules. It can replace ours when its link:

- has nothing that identifies the person;
- only confirms after the person acts, not when an email scanner opens it;
- stops working when a newer one is sent;
- keeps the newest password when someone signs up again before confirming.

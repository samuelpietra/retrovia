# 12. Confirm the email with a link, and send it with nodemailer

2026-12-30

## Context

Anyone could create an account with an address that isn't theirs or doesn't exist. Someone who mistypes the address would send their reminders to a stranger. An account that waits for a link solves both, but then an email that never arrives keeps the person out of the app.

## Decision

Sending:

- **[nodemailer](https://nodemailer.com) over SMTP.** Every provider speaks SMTP, so choosing one (#38) is a matter of settings. Only `email.service.ts` knows the package.
- **Nothing leaves this computer without encryption.** By default, nodemailer [only encrypts when the server offers it](https://nodemailer.com/smtp). Here, a server that doesn't gets neither the password nor the email.
- **The answer doesn't wait for the email.** Waiting would show who has an account, and a slow mail server would hold the screen. Measured on 2026-12-30 with 150 requests of each kind against the built API: a median of 34.3 ms for a new email, 34.0 ms for one waiting to be confirmed and 34.1 ms for a confirmed one.
- **Stopping the API waits for the emails on their way**, so a deploy doesn't lose them. A mail server that goes silent is given up after 10 seconds.
- **In development and in tests, every email stays in [Mailpit](https://mailpit.axllent.org)**, a local inbox in Docker Compose.

The link:

- **It has 32 random bytes and the database only has their SHA-256**, so someone who reads the database can't confirm an account. It is all the link has: no id of the account, because [nothing identifies a person before they sign in](../../SECURITY_STANDARDS.md). A slow hash, as passwords have, is for what a person can guess.
- **It works for 24 hours**, and a new link replaces the previous one. An old one confirms nothing, but still asks for another, so its hash stays in the database for the 7 days of #37.
- **Opening it activates nothing by itself.** The page it opens has to send a `POST`, because [mail scanners open links](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about) before the person does.
- **Opening it again gives the same answer as the first time.** People click twice, and the account is active either way.
- **Its token leaves the address as soon as the page opens.** The browser would keep it in the history, and could tell it to the next site. The server moves it to a cookie that no script reads, that only this page gets and that lasts 10 minutes, then sends the browser to the same page without it. Later, loading that page again leads to sign-up, and the link in the email still works. [Django does the same](https://github.com/django/django/blob/main/django/contrib/auth/views.py) with its session. Every page also sends `Referrer-Policy: no-referrer`, as [OWASP asks](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) for the link that resets a password (#41).
- **Signing up again before confirming replaces the password too**, so nobody can hold someone else's address. The password and the link change together: a link never activates a password from another sign-up.

The language comes from `Accept-Language`, the header HTTP has for it.

## Alternatives

- **`@nestjs/mail`.** It is the official package and has no dependencies, but its first stable version is from December 2026. On 2026-12-30, GitHub had 145 public `package.json` files with it and 598,000 with nodemailer. An email that doesn't arrive locks a person out, so experience counts more here. It is worth another look later.
- **A queue in the database.** It would send again after a failure. Until then, a person whose email failed can sign up again or ask for another link. #38, which brings real emails, is the time to decide.
- **A code to type instead of a link.** It has to be short, so it needs a limit of tries, and the person has to go back to the first screen.

## Consequences

- Running the API needs `SMTP_URL`, `EMAIL_FROM` and `WEB_URL`. It refuses to start without them.
- When an email fails, the log has the id of the account and the error code, never the address. The message of the error can have it.
- **An account can be confirmed with a password its owner didn't choose.** Someone signs up with another person's address, and that person opens the newest link. It is most likely when both sign up on the same day. The account is still empty then, and setting a new password with a link (#41) takes it back and ends every session. That is enough, and confirming doesn't ask for the password (#103).
- Anyone can make the app send some emails to an address. The limits are in [ADR 13](0013-better-auth.md).

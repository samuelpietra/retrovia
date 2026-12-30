# 5. Follow OWASP and NIST for passwords and account privacy

2026-12-29

## Context

Invoices carry names, addresses and tax numbers, and a password is the only thing between them and a stranger. [OWASP](https://owasp.org) and [NIST](https://pages.nist.gov/800-63-4/sp800-63b/authenticators) publish rules for this, based on how passwords leak and get guessed. Rules that look strict, such as asking for a symbol, are often not the ones that help.

## Decision

Passwords:

- **12 to 128 characters.** This is above the 8 that [OWASP ASVS 6.2.1](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x15-V6-Authentication.md) requires and below the 15 it recommends. The maximum only stops someone from sending a huge text to be hashed. Both sources ask for at least 64.
- **Only what every keyboard has:** letters without accents, digits and symbols. This is an exception, explained below.
- **No rule asks for uppercase, digits or symbols.** NIST forbids those rules. `Password@123` passes all of them.
- **The most used passwords are refused**, whatever their case. ASVS 6.2.4 asks for at least the 3,000 most used that fit the other rules. The API has 10,000, from [SecLists](https://github.com/danielmiessler/SecLists).
- **Argon2id with 19 MiB, 2 passes and 1 lane**, the [minimum OWASP recommends](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). The settings are stored with each hash, so they can get stronger later.

Typing a password:

- **A new password is typed once, with a button to show it**, at sign-up, on a reset and when changing it. Typing it twice only catches typos, and seeing the password catches them too. Neither OWASP nor NIST asks for a second field at sign-up, and NIST recommends the option to show the password. In [a test by Zuko](https://www.zuko.io/blog/should-you-use-confirm-password-on-your-forms-and-websites-case-study) on its own sign-up form, removing the second field came with 56.3% more sign-ups, while password resets stayed at 10% per user. The heading and the button changed in the same test and the article gives no sample size, so the size of the gain is not proven.
- **Changing it asks for the current password**, as the [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) requires. Someone who finds the account open can't replace the password.

Account privacy:

- **Nobody can find out who has an account.** Sign-up answers `202` with an empty body for a new email and for a repeated one, as the [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) suggests. The screen will say to check the email, and only the email will say that an account exists.
- **The time doesn't tell either.** The password is hashed before the database is asked. Measured on 2026-12-29 with 300 requests of each kind against the built API: a median of 43.7 ms for a new email and 44.3 ms for a repeated one.
- **The log has the id of the account, not the email**, because logs leak too.

## The exceptions

NIST requires 15 characters when the password is the only factor. We ask for 12: most people don't use a password manager and have to remember it. So Retrovia follows these rules but **doesn't comply with NIST**. When a second factor arrives (#82), NIST accepts 8, and the minimum is worth another look.

NIST also says a password should accept spaces and any Unicode character. It is a recommendation, and we don't follow it. Nobody expects a password to take a space, and one at the end is easy to type by accident and hard to notice. An accented letter may not be on the keyboard of the next device, and the person would be locked out.

OWASP asks people to [type the new password twice on a reset](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). We ask once there too: the button to show it catches the same typos, and someone who still gets it wrong can ask for another link.

## Alternatives

- **The `argon2` package.** It does the same work with one more native dependency to keep up to date. Node has [Argon2 built in](https://nodejs.org/api/crypto.html#cryptoargon2algorithm-parameters-callback), and what is left to write is the text that holds the settings, the salt and the hash.
- **scrypt**, which Nest's authentication package and [Better Auth](0013-better-auth.md) use. OWASP recommends it only where Argon2id is not available.
- **Asking [Have I Been Pwned](https://haveibeenpwned.com/API/v3#PwnedPasswords) about each password.** It knows many more leaked passwords, but sign-up would depend on another service being up.
- **`409` for a repeated email.** It helps someone who forgot they signed up, and tells everyone else too.
- **Hashing or encrypting the password in the browser.** The hash would become the password: whoever copies it can sign in with it. The API also couldn't check the length or the list of common passwords. HTTPS already encrypts the whole request, and OWASP and NIST ask for an encrypted connection. Production requires it (#6).

## Consequences

- Someone who signs up twice only finds out [in their inbox](0012-email.md). Until real emails are sent (#38), sign-up stays closed in production, through `SIGN_UP_OPEN`.
- Emails are stored in lowercase. `Driver@example.com` and `driver@example.com` are one account.
- An email with an accent, such as `josé@example.com`, is refused. It only arrives if [every server on the way supports it](https://www.rfc-editor.org/rfc/rfc6531), so it is almost always a typo, and the account could never be confirmed.
- Each sign-up uses 19 MiB for a moment. #36 limits how many one IP address can start.

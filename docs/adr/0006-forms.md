# 6. Forms check in the browser with React Hook Form and Zod

2026-12-29

## Context

The API checks everything it receives, whether it comes from the screen or from Swagger. The sign-up screen used to wait for that answer, so a person only heard about the first field after filling in all of them.

A form should say what is wrong when the person leaves the field, and follow the correction key by key. The service form (#53) needs the same with three steps and a list.

## Decision

- **Both sides check.** The browser is there to help the person, and the API to protect the data. Anyone can skip the browser, so [the API never relies on it](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- **Zod says what is wrong**, with the same schema the API uses ([ADR 7](0007-shared-rules.md)).
- **[React Hook Form](https://react-hook-form.com) runs the form:** which field was left, when an error appears and leaves, where the focus goes, and the errors only the API can find, such as a common password.
- **The button waits until every required field is right.** An empty field is not an error when someone just passes through it with the Tab key.

## Alternatives

Size of each library, minified and compressed, without React. Downloads from npm, December 22 to 28, 2026.

| Library         |  Size | Downloads a week |
| --------------- | ----: | ---------------: |
| React Hook Form | 14 KB |     65.1 million |
| TanStack Form   | 17 KB |      6.9 million |
| Formik          | 15 KB |      4.9 million |

- **Zod alone.** It checks values, but knows nothing about fields. The rest would be ours to write, in every form.
- **The full Zod.** With this form's rules it is 25 KB, against 5 KB for [Zod Mini](https://zod.dev/packages/mini).

## Consequences

- The form took the sign-up page from 169 to 198 KB of JavaScript, measured in Chromium on the production build. The home page stays at 166 KB.
- A rule only the API can check waits for its answer.

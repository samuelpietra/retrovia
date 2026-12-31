# 1. Translate with next-intl and keep the language out of the URL

2026-12-29

## Context

Retrovia is for people in more than one country, starting with English and Brazilian Portuguese. The web app and the emails the API will send need the same texts. Almost every screen is private, so search engines never see it.

## Decision

- **`next-intl`** translates the web app. It works in Server and Client Components, checks the keys with TypeScript and formats plurals, dates and numbers with ICU and `Intl`.
- **One JSON file per language**, in `packages/shared/messages`, so the API can read the same texts.
- **The language is not in the URL.** The app uses the `locale` cookie, then the browser's `Accept-Language`, then English. The region is ignored: any Portuguese gets `pt-BR`.
- **Dates use UTC** on the server and in the browser, unless they have a zone of their own. The server can't know the browser's time zone, and two zones could show two different days for one date. A shop visit and a fill-up are shown in the zone they were recorded in ([ADR 16](0016-date-and-time-zone.md)).
- **Lint refuses text written in a component.** It checks every attribute except a short list of technical ones, so a new text prop is covered without anyone remembering to add it.

## Alternatives

- **The language in the URL**, such as `/pt-BR/history`. Search engines need it to index each language. Here it would make every link longer, and a shared link would impose the sender's language. The buyer's page is public and should open in the visitor's language, which this decision already does.
- **`next-intl`'s precompiled messages.** They save 9 KB, but the option is [still experimental](https://next-intl.dev/blog/precompilation). Worth another look once it is stable.

## Consequences

- Reading the cookie means Next.js renders every page per request instead of at build time.
- `next-intl` adds 15 KB of JavaScript to a page.

Measured with Next.js 16.5.3 and next-intl 4.17.5, in gzipped JavaScript:

|                                  | `/design` | Home   |
| -------------------------------- | --------- | ------ |
| Before                           | 174 KB    | 137 KB |
| With `next-intl`                 | 190 KB    | 166 KB |
| With `next-intl` and precompiled | 181 KB    | 157 KB |

The home page grew more because it also gained the language switcher, its first interactive component.

To repeat it, run `npm run build` and `npm start --workspace @retrovia/web`, open the page and add up the gzipped size of every script in its HTML, except the one marked `noModule`. That one is 40 KB of code for old browsers, which current ones don't download. The 177 KB in `DESIGN.md` includes it: 137 + 40.

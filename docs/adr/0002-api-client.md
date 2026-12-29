# 2. Generate the API client and cache its answers with React Query

2026-12-29

## Context

The API and the web app are both in TypeScript, but they talk over HTTP, where types don't travel. Types written by hand on the web side drift from the API without anyone noticing. Screens also need the same data more than once, and an old answer has to go away when an action changes it.

## Decision

- **The API's docs are the contract.** `apps/api/openapi.json` is committed, and a test fails when it differs from the routes. A change to the API shows up in the diff.
- **[Orval](https://orval.dev) generates** the types, the React Query hooks and the Zod schemas from that file. The result is committed, and CI fails when it is out of date.
- **[React Query](https://tanstack.com/query/v5/docs/framework/react/overview) caches the signed-in area.** The public page can use the Next.js server cache. The same data never sits in both.
- **One list says what each action makes outdated**, `apps/web/lib/api/invalidations.ts`. Generating the client fails when an action is not there, even if the answer is "nothing".
- **An answer is fresh for one minute.** The [React Query docs](https://tanstack.com/query/v5/docs/framework/react/guides/advanced-ssr) suggest it as a start for Next.js. An action that changes the data doesn't wait for it.
- **A refused request is not repeated.** React Query tries any failure [three more times](https://tanstack.com/query/v5/docs/framework/react/guides/query-retries). That helps when the API breaks, but a `401` or a `404` would only take seconds longer to show.
- **The browser calls the API at `/api`, on the web app's own address**, and Next.js [passes the request on](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites). There is no CORS to set up, the session cookie belongs to the site the person sees, and a phone on the same network needs no other address.
- **The person never reads the API's own error text.** The web app picks a translated text from the status, and from the code of each refused field.

- **`422` for data that breaks a rule, `400` for a request the API can't read**, such as malformed JSON. The first names the fields to fix, and the second has none to name. [Nest answers `400` to both](https://docs.nestjs.com/application/validation) by default, but [`422`](https://developer.mozilla.org/en-US/docs/web/http/status/422) is for a request that is well formed and still can't be processed. GitHub's API [makes the same split](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).

## Alternatives

- **Importing the API's classes in the web app.** They carry Nest and class-validator decorators the browser doesn't need, and they don't say which errors a route can answer.
- **RTK Query.** Orval doesn't generate it. Minified and gzipped, without React, RTK Query 2.17 with its store is 33.2 KB, and React Query 5.109 is 10.6 KB.
- **Next.js alone, with Server Functions.** It works, but its browser cache keeps visited screens, not data shared between components.
- **The browser calling the API's address directly.** It saves one step per request, but needs CORS, and the API would have to live under the same domain for the cookie to work everywhere.

## Consequences

- `ApiProvider` goes around the first screen that calls the API, not around the whole app. Around the home page, which doesn't use it, it would add 8 KB of gzipped JavaScript (166 to 174 KB, measured as in [ADR 1](0001-translations.md)).
- Two controllers can't have methods with the same name, because the name becomes a function in the client. A test checks it.
- `API_URL` is read when the web app is built, not when it starts.
- Next.js doesn't add the person's IP address to the requests it passes on, and it keeps an `X-Forwarded-For` sent by the browser. Limits per IP address have to get it from a source the browser can't fake.
- An update to Orval can change the generated code, so its pull request may need `npm run client:generate`.
- The sample API in `apps/web/lib/api/__fixtures__/sample` exists because the real one has no action that changes data yet. It can go once there is one.

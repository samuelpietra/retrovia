# Retrovia

Car logbook. _The road so far._

## Run it locally

You need:

- **Node.js 26**, the version in `.nvmrc`. With [nvm](https://github.com/nvm-sh/nvm), run `nvm install` in this folder.
- **Docker** with Compose, running. Docker Desktop includes both.
- Ports **1025**, **3000**, **3001**, **5432** and **8025** free.

The first time:

```bash
npm ci
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait
npm run db:migrate
```

Every time:

```bash
docker compose up -d
npm run dev
```

| What       | Where                         |
| ---------- | ----------------------------- |
| Web app    | http://localhost:3000         |
| Sign-up    | http://localhost:3000/sign-up |
| API health | http://localhost:3001/health  |
| API docs   | http://localhost:3001/docs    |
| Emails     | http://localhost:8025         |
| Components | http://localhost:3000/design  |

Without a session, every API route answers `401`, unless it is marked with `@Public()`. The API docs are the exception: Nest's guards don't cover them, so they stay open.

Creating an account only works with `SIGN_UP_OPEN=true` in `apps/api/.env`. Without it, the API answers `403`.

No email leaves the computer: all of them land in [Mailpit](https://mailpit.axllent.org), a local inbox.

`Ctrl+C` stops the API and the web app. `docker compose down` stops the database, which keeps its data, and the inbox.

### Open it on a phone or tablet

The device has to be on the same network as the computer.

1. Find the computer's address on that network. On a Mac, `ipconfig getifaddr en0` shows it.
2. Save it for the web app, with your address in place of this one: `echo "LOCAL_ADDRESS=192.168.0.10" >> apps/web/.env.local`
3. Change `WEB_URL` in `apps/api/.env` to the same address: `http://192.168.0.10:3000`. The links in the emails open on the device too.
4. Restart `npm run dev` and open `http://192.168.0.10:3000` on the device.

Without step 2, the page opens on the device but its buttons do nothing: in development, Next.js [refuses addresses it doesn't know](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins). Without step 3, the API refuses to sign anyone in from there, because it only trusts the address of the web app. The database only accepts connections from the computer.

This address has no encryption, and the session cookie only asks for it when `WEB_URL` has `https`. Use a made-up password on the device.

## Check your changes

```bash
npm run format:check
npm run adr:check
npm run guards:check
npm run lint
npm run client:check
npm run typecheck
npm test
npm run test:db
npm run test:e2e
```

`npm run format` fixes the formatting. `npm run test:coverage` shows which lines no test runs, and needs the database too. It has no minimum: a target invites tests written only to reach it.

`npm run lint` also refuses what [DESIGN.md](DESIGN.md) rules out, such as a raw color or a gradient. `npm run guards:check` does the same for the files ESLint doesn't read: the stylesheet and the texts. Both rule sets are in `apps/web/lint`. When a rule doesn't fit, turn it off on that line and say why: `// eslint-disable-next-line design/no-raw-color -- <reason>`.

`npm test` runs without a database. `npm run test:db` runs the files named `*.db.test.ts` against the PostgreSQL and the inbox that Docker started. Each test gets its own copy of a database with every migration applied, and your development data stays untouched.

`npm run test:e2e` builds both apps, starts them and uses them in a real browser. It has its own ports and database, so `npm run dev` can stay open: its API restarts once, during the build. [Test a flow in the browser](#test-a-flow-in-the-browser) has the details.

GitHub Actions runs the same nine on every pull request, and a red check blocks the merge. It also checks the pull request title against [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), because the title becomes the commit on `main`.

## Where things live

| Folder                  | What it is                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| `apps/api`              | The API, in NestJS, with Prisma and PostgreSQL                                                |
| `apps/web`              | The web app, in Next.js                                                                       |
| `e2e`                   | The flows a person goes through, tested in a real browser                                     |
| `BRAND.md`              | Who the app is for and how its texts sound                                                    |
| `PRODUCT.md`            | The rules of the product: what it does with a car and its history                             |
| `DESIGN.md`             | How the app looks and why                                                                     |
| `packages/shared`       | What both apps need to agree on: the languages, every text in them and the rules of each form |
| `AGENTS.md`             | How to work here, for a person or an AI                                                       |
| `CODING_STANDARDS.md`   | The rules for code and tests                                                                  |
| `API_STANDARDS.md`      | The rules for a route of the API                                                              |
| `SECURITY_STANDARDS.md` | The rules that keep accounts and personal data safe                                           |
| `docs/adr`              | [Technical decisions](docs/adr/README.md) and the reasons for them                            |
| `docs`                  | The [threat model](docs/threat-model.md) of invoices and the history a buyer gets             |

## Test a flow in the browser

A flow is a test that does what a person would do: open a page, click, read the result. It runs against the real API and database, with nothing faked. The flows are in `e2e/__tests__`, one per file.

Once, and again when Playwright is updated, download the browser it uses:

```bash
npx playwright install chromium
```

Then, with Docker running:

| Command                    | What it does                                                      |
| -------------------------- | ----------------------------------------------------------------- |
| `npm run test:e2e`         | Runs every flow without showing the browser                       |
| `npm run test:e2e -- --ui` | Opens a window to run each flow and see the page at every step    |
| `npm run proof`            | Checks that the flows of this branch fail on `main` and pass here |

`npm run proof` answers a question a green test can't: would this test have passed without the change? It runs the flows the branch added or changed on the commit it started from, where they must fail, and then on the branch, where they must pass. It asks for everything to be committed first. To compare with another commit, use `npm run proof -- <commit>`.

When a flow fails on GitHub Actions, the run's page keeps a `playwright-report` for 7 days, under Artifacts. It shows the page at every step before the failure. Unzip it and run:

```bash
npx playwright show-report <folder>
```

[ADR 4](docs/adr/0004-browser-flows.md) has the reasons.

## Change or call an API route

Read [API_STANDARDS.md](API_STANDARDS.md) before changing a route.

The web app never declares the API's types by hand. After changing a route, update its docs and the client:

```bash
npm run client:generate
```

It writes `apps/api/openapi.json` and `apps/web/lib/api/generated`. Commit both. An action that changes data also needs a line in `apps/web/lib/api/invalidations.ts`, saying which answers it makes outdated.

In a component, use the generated hook, such as `useCheckHealth()`. For a failure, `useApiErrorText()` gives the text to show, and `getFieldErrorCodes()` says which fields were refused. [ADR 2](docs/adr/0002-api-client.md) has the reasons.

## Add a text

Read [BRAND.md](BRAND.md) first. Every text lives in `packages/shared/messages`, in one file per language, and components read it with `useTranslations`. Lint refuses text written in a component, and a test fails when a language is missing one. `/design` is the exception: it is a page for developers and stays in English.

## License

All rights reserved. The code is public for reading only. See [LICENSE](LICENSE).

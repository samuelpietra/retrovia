# Retrovia

Car logbook. _The road so far._

## Run it locally

You need:

- **Node.js 26**, the version in `.nvmrc`. With [nvm](https://github.com/nvm-sh/nvm), run `nvm install` in this folder.
- **Docker** with Compose, running. Docker Desktop includes both.
- Ports **3000**, **3001** and **5432** free.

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

| What       | Where                        |
| ---------- | ---------------------------- |
| Web app    | http://localhost:3000        |
| API health | http://localhost:3001/health |
| API docs   | http://localhost:3001/docs   |
| Components | http://localhost:3000/design |

Every API route answers `401` unless it is marked with `@Public()`. The API docs are the exception: Nest's guards don't cover them, so they stay open.

`Ctrl+C` stops the API and the web app. `docker compose down` stops the database and keeps its data.

## Check your changes

```bash
npm run format:check
npm run lint
npm run client:check
npm run typecheck
npm test
npm run test:db
npm run build
```

`npm run format` fixes the formatting. `npm run test:coverage` shows which lines no test runs, and needs the database too. It has no minimum: a target invites tests written only to reach it.

`npm test` runs without a database. `npm run test:db` runs the files named `*.db.test.ts` against the PostgreSQL that Docker started. Each test gets its own copy of a database with every migration applied, and your development data stays untouched.

GitHub Actions runs the same seven on every pull request, and a red check blocks the merge. It also checks the pull request title against [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), because the title becomes the commit on `main`.

## Where things live

| Folder            | What it is                                                            |
| ----------------- | --------------------------------------------------------------------- |
| `apps/api`        | The API, in NestJS, with Prisma and PostgreSQL                        |
| `apps/web`        | The web app, in Next.js                                               |
| `BRAND.md`        | Who the app is for and how its texts sound                            |
| `DESIGN.md`       | How the app looks and why                                             |
| `packages/shared` | What both apps need to agree on: the languages and every text in them |
| `docs/adr`        | Technical decisions and the reasons for them                          |

## Change or call an API route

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

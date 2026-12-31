# 8. One TypeScript repository with NestJS, Next.js and PostgreSQL

2026-12-29

## Context

Retrovia is built by one person, with AI writing most of the code. It needs an API that keeps private records, a web app behind a login and a page that tells visitors what it is. The choices were made on 2026-12-28, before the first line of code, and are written down here.

## Decision

- **[NestJS](https://nestjs.com) for the API.** It has one place for each thing, so code written on different days, by a person or an AI, comes out in the same shape and is faster to review.
- **[Next.js](https://nextjs.org) for the web app**, with the API separate. Most screens sit behind a login and don't need it. The landing page (#28) does: rendered on the server, it can be read by a search engine and with JavaScript off. The first reason was another page, a car's history opened by a link. On 2026-12-30 it became a PDF (#25), so this reason is weaker than it was. Next stays because the screens are already built on it, and leaving would redo them for no gain to who uses the app.
- **PostgreSQL with [Prisma](https://www.prisma.io).** The schema is one readable file, the migrations come from it and the types reach the whole API.
- **One repository, with npm workspaces.** A change to the API and to what the web app expects from it goes in one commit, and both apps import the same texts and rules from `packages/shared`.
- **One API, split into Nest modules.** A part becomes its own service when there is a reason, such as a job too slow for a request.

## Alternatives

- **Fastify under Nest.** It answers more requests per second, and nothing here has shown a need for that. Express is what Nest uses by default. Since version 12.1, [file upload works on both](https://docs.nestjs.com/http/file-upload), so changing later is possible.
- **Routes inside Next.js, with no separate API.** One less app to run, but scheduled jobs and invoice scans need a process of their own anyway.
- **Kafka.** A car logbook has neither the volume nor several readers of the same events. When a queue is needed, one on top of PostgreSQL is one less thing to run.

## Consequences

- Two apps to build, start and deploy.
- Prisma stays on version 7 until version 8 has been out for longer.
- A complex report may need SQL written by hand, which Prisma can run with types.

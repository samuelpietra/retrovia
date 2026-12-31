# API standards

How a route takes a request, answers it and reaches the web app. Each rule has an ID, so a review can point to it. The reasons are in the linked decisions.

[SECURITY_STANDARDS.md](SECURITY_STANDARDS.md) has who can call a route and see its data. The [README](README.md#change-or-call-an-api-route) has the commands. For an example, copy the routes of the car, in `apps/api/src/cars`.

## What comes in

- **API-1. A body has a schema**: `@Body({ schema })`, with the rules in `packages/shared` (CODE-3). A route that forgets it answers `500` ([ADR 7](docs/adr/0007-shared-rules.md)).
- **API-2. `@Query()` and `@Param()` have a schema or a pipe too.** Here nothing warns: without one, any value goes through. A `page: number` gets the text `abc` from `?page=abc`.
- **API-3. Everything in a URL arrives as text.** The schema of a query turns it into a number, with `zod.coerce`, or refuses it.
- **API-4. An unknown field is refused**, in a body and in a query. Use `strictObject`.
- **API-5. An id in the wrong format answers `404`**, as one that doesn't exist does. A schema would answer `422`, so an id uses `ParseUUIDPipe`, as `GET /cars/:id` does.

## What goes out

- **API-6. Use the most precise status code**, from the table in [ADR 3](docs/adr/0003-status-codes.md). A code that isn't there enters it with the first route that needs it. Nest answers `201` to every `POST` and `200` to the rest, so anything else needs `@HttpCode()`.
- **API-7. `400` is a request the API can't read, and `422` is data that breaks a rule.** Only `422` has `errors`, with the field, the code and a message for each one.
- **API-8. A code says which rule broke.** It is the one Zod gives. A rule of ours has its own, a constant in `packages/shared`, such as `WRONG_YEAR`. The web app picks its text by the code, never by the message.
- **API-9. A new answer is described in Zod**, with an example, and not in a class ([ADR 7](docs/adr/0007-shared-rules.md)).

## Docs and client

- **API-10. The docs have every answer, errors included.** A test refuses an answer without a description, but can't see one that nobody wrote down. The easy ones to forget:

  | Route                | Answers                  |
  | -------------------- | ------------------------ |
  | Needs a session      | `401`                    |
  | Takes a body         | `400` and `422`          |
  | Changes data         | `403`, from another site |
  | Has a limit of tries | `429`                    |

- **API-11. The name of a method is unique in the whole API**, because it becomes a function in the web app: `addCar`, not `add` ([ADR 2](docs/adr/0002-api-client.md)).
- **API-12. The generated client goes in the same pull request as the route.** An action that changes data also says there what it makes outdated, in `invalidations.ts`.

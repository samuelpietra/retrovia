# 7. Write each rule once, in Zod, for the screen and the API

2026-12-29

## Context

The API described what it accepts with class-validator, and the form had the same rules in Zod. Orval copied lengths from one to the other, but the two libraries don't agree on everything. The API took `josé@example.com`, which the form refused, and a rule about characters had to be written twice.

## Decision

- **What a request accepts is one [Zod](https://zod.dev) schema in `packages/shared/src/schemas`.** The form checks with it before sending, and the API checks everything again with it.
- **The API adds what only it can check** to that schema, such as the 10,000 most used passwords. The list never goes to the browser.
- **Nest checks with its own `StandardSchemaValidationPipe`**, which takes any library that follows [Standard Schema](https://standardschema.dev). Each route says `@Body({ schema })`. One that forgets it answers `500` instead of letting the body through, which is what Nest does by default.
- **A field the route doesn't know is refused.** Schemas use `strictObject`.
- **The error code of a field is the one Zod gives**, such as `too_small`. A rule that Zod doesn't have gets a name of ours, such as `common_password`.
- **The API's docs come from the same schema**, so Swagger shows the limits and patterns without anyone writing them again.

## Alternatives

- **class-validator on both sides.** Its rules are decorators on classes, so the browser would load them and class-transformer too.
- **Zod in the form, generated from the API's docs.** It worked for lengths. It can't bring a rule the docs can't express, and the two libraries still read the same email differently.

## Consequences

- class-validator and class-transformer are gone from the API.
- The sign-up page still loads 220 KB of JavaScript, measured in Chromium on the production build.
- The schemas use Zod Mini, because the browser loads them ([ADR 6](0006-forms.md)).
- `packages/shared` can't import from Nest or React.

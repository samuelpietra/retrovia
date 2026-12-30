# Coding standards

What Prettier, ESLint and TypeScript already check isn't here. Each rule has an ID, so a review can point to it.

## Code

- **CODE-1. The code explains itself.** A comment is only for a business rule, a number nobody could guess or a reason the code can't show. A prop's name says what it does, and the place that uses it shows when and why: `blocked={signUp.isPending}` needs no comment.
- **CODE-2. One source for each value.** A repeated value gets a name, preferably the one a library already exports, such as `HttpStatus`.
- **CODE-3. One schema for each rule.** What a request accepts, its limits and its error codes are written in `packages/shared` and used by the form and the API ([ADR 7](docs/adr/0007-shared-rules.md)).
- **CODE-4. What can't be shared is checked.** When the database or a text has to repeat a value, such as a list of types or a deadline, a type or a test fails when the two stop matching.
- **CODE-5. Use what the library has.** A rule of ours comes in only when the library has none.
- **CODE-6. Generalize on the second use.** The first screen gets the simple version. When a second one needs the same thing, move it and take out what is specific.
- **CODE-7. A shared hook hides one hard thing.** It doesn't collect options for every screen.
- **CODE-8. The same word everywhere.** The screen, the code and the database call a thing by the same name.
- **CODE-9. Business rules are plain functions**, with no Nest, Prisma or React in them.
- **CODE-10. Compare one value with several through `includes`**, not with a chain of `===`. Give the list a type, so a wrong name in it still fails.

## Tests

- **TEST-1. Start with a test that fails.** For something a person does, that is a flow in the browser, proven with `npm run proof`.
- **TEST-2. Pick the fastest test that can catch the mistake.** Many cases go in `npm test`. What depends on PostgreSQL goes in `npm run test:db`.
- **TEST-3. Fake only what is outside the app**: the network, the clock, chance.
- **TEST-4. A page's component gets its own test** when it has logic of its own or a second page uses it. Until then, the test of the page covers it.
- **TEST-5. Never weaken a test to make it pass.** Change one only when the behavior it describes changed.

### Tests that lie

They pass whether the code is right or wrong:

- One that repeats the code, such as checking that a constant has its own value.
- One that replaces the thing it is testing with a fake.
- One that reads source code as text.
- One whose fake answers something the real API never would.
- One that already passed before the change it claims to check.

## Speed

- **PERF-1. Measure, then claim.** Give the number before, the number after and how both were measured.
- **PERF-2. Count what a dependency sends to the browser**, thinking of a modest phone.
- **PERF-3. An answer never grows out of proportion to the request.** Test a public route with the largest body it accepts.

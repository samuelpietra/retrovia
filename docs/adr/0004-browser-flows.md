# 4. Prove a change with a flow in a real browser

2026-12-29

## Context

The other tests check one piece at a time, and the web app's run in a simulated browser with a fake API. All of them can pass while the app is broken for a person: the button works, the route works, and one doesn't reach the other. A test written after the code can also pass without the change it claims to check.

## Decision

- **[Playwright](https://playwright.dev) runs the flows** a person goes through, against the built apps and a real PostgreSQL, with nothing faked.
- **There are few flows**, for what can't break: creating an account, signing in, logging a visit or a fill-up. Rules with many cases stay in the faster tests.
- **A flow finds things the way a person does**, by the text or the role on the screen. [Playwright recommends it](https://playwright.dev/docs/best-practices), and a change of CSS class doesn't break the test.
- **`npm run proof` runs the flows of a branch on the old code and on the new.** They must fail on the first and pass on the second. The tests always come from the branch. Only the app changes.
- **One flow per file.** The proof picks files, so an old flow next to a new one would pass on the old code and stop it.
- **Only Chromium for now.** Another browser joins when a bug shows up in it.
- **The flows have their own ports and database**, recreated on every run. They never touch development data.

## Alternatives

- **Cypress.** It also runs a real browser. Playwright starts the API and the web app from its own configuration, and its tests are ordinary `async` code, like the rest of the repository.
- **Running against `next dev`.** It skips the build, but tests something different from what goes live.
- **Running the proof in CI.** Some pull requests have nothing to prove, such as this one, whose flow covers a screen that already worked. It stays a command until there is a rule that says when to require it.

## Consequences

- Playwright's browser is a separate download, repeated when Playwright is updated.
- A flow needs Docker running, and takes longer than the other tests because both apps are built first.
- A change that keeps the behavior, such as a refactor, has no flow to prove. The existing flows must still pass.

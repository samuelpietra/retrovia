# Decisions

Each file has one technical decision, the reasons for it and what was left out. They are called ADRs, short for [architecture decision records](https://adr.github.io).

A new one takes the next number and has five parts: the date, Context, Decision, Alternatives and Consequences. Correct a decision in its own file while the idea stands. When another idea replaces it, write a new one and link the two.

- [1. Translate with next-intl and keep the language out of the URL](0001-translations.md)
- [2. Generate the API client and cache its answers with React Query](0002-api-client.md)
- [3. Pick the status code that says what happened](0003-status-codes.md)
- [4. Prove a change with a flow in a real browser](0004-browser-flows.md)
- [5. Follow OWASP and NIST for passwords and account privacy](0005-accounts.md)
- [6. Forms check in the browser with React Hook Form and Zod](0006-forms.md)
- [7. Write each rule once, in Zod, for the screen and the API](0007-shared-rules.md)
- [8. One TypeScript repository with NestJS, Next.js and PostgreSQL](0008-stack.md)
- [9. AI writes the code, the owner makes the decisions](0009-working-with-ai.md)
- [10. AI merges into develop, the owner into main](0010-develop-branch.md)
- [11. The browser only runs our own scripts](0011-content-security-policy.md)
- [12. Confirm the email with a link, and send it with nodemailer](0012-email.md)
- [13. Sign in with Better Auth, on our own routes and database](0013-better-auth.md)
- [14. The history belongs to the car](0014-car-history.md)
- [15. Store exact decimals, in kilometers and liters](0015-money-and-units.md)
- [16. Store the instant and the time zone of each record](0016-date-and-time-zone.md)
- [17. Ready-made services are codes, created ones are names](0017-services.md)

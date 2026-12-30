# 11. The browser only runs our own scripts

2026-12-30

## Context

A script that someone manages to put in a page can read a password straight from the field, before any encryption. A Content-Security-Policy tells the browser which scripts it may run. Next writes some scripts inside the page itself, so the policy needs a way to tell them from a foreign one. [Next's guide](https://nextjs.org/docs/app/guides/content-security-policy) describes three.

## Decision

- **Each answer has a random code, a nonce.** Next's own scripts carry it and the policy names it. A foreign script can't guess it.
- **Scripts and requests only go to our own address.** That includes the API, which is behind `/api`.
- **No site can show the app in a frame**, which would let it trick a person into tapping something.
- **Styles inside the page are allowed.** Radix and the road write them. A foreign one could read what is typed, but has no other address to send it to.

The guide warns that a nonce makes pages slower, because each one has to be built when it is asked for. Ours already were: the language comes from a cookie. So the cost is small, measured on production builds, 400 requests each:

| `/sign-up`                               | Before  | After   |
| ---------------------------------------- | ------- | ------- |
| First byte, median                       | 4.9 ms  | 5.5 ms  |
| Page size, compressed                    | 5,359 B | 5,502 B |
| Largest text visible, on a 4x slower CPU | 148 ms  | 148 ms  |

## Alternatives

- **Accept every script inside the page** (`unsafe-inline`). An injected one would run too.
- **A hash of each file, made at build time.** Pages could be built once and cached, but Next calls it experimental, and ours can't be cached today.
- **`strict-dynamic`**, from the guide's example. It lets our scripts load others from any address, and we load none.

## Consequences

- Something from another site, such as a font, an image or a chart library's server, is blocked until its address is added to the policy.
- A page that should be built once and cached, such as the landing page (#28), can't use a nonce. That choice comes back there.
- In development the policy also allows `eval`, because React uses it to show where an error came from.

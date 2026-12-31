# Threat model: invoices and the history a buyer gets

Written on 2026-12-30, before the code of either exists, and changed the same day: the owner replaced the public page of a car, which opened from a link, with a PDF that the seller sends. It says what these two features have to protect, from whom, and which issue brings each protection.

Two things make a private app riskier than it is today:

- **Files** (#10, #13, #16, #17): an invoice can have a name, a tax ID, a home address and a phone number.
- **The PDF of the history** (#25): the first thing about someone's car made to be read by a stranger. Once it is sent, it can't be taken back.

No page about a car opens without signing in. If a public page comes back, T4, T13 and T15 come back with it.

Signing in, sessions and passwords have their own decisions: [5](adr/0005-accounts.md), [12](adr/0012-email.md) and [13](adr/0013-better-auth.md).

The format is adapted from the [`threat-model` skill](https://github.com/Codeminer42/skills/tree/main/threat-model) of Codeminer42 (MIT), without its index file and script. They earn their place when there is code to point to.

## How to use it

- Read it before working on an issue it names, and cite the threat in the pull request, such as `T4`.
- An ID never changes and is never reused. A threat that was solved stays, with its new status.
- **Planned:** the feature doesn't exist yet, and its issue asks for the protection described here. **Mitigated:** built, with a link to the test that shows it. **Accepted:** we live with it, by the owner's decision. **Open:** real today. **Gone:** what it threatened won't be built.
- **An open threat in something that people already use isn't written here first.** The repository is public, so it goes to the owner in private, and comes here once it is fixed.
- Severity is a proposal. High means we wouldn't release with it.
- "Owner to decide" is a recommendation, not a decision.

## What we protect

| ID  | What                                  | Why it matters                                                                            |
| --- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| A1  | Invoice files                         | They can identify a person and say where they live                                        |
| A2  | Where a person lives and goes         | A repair shop, a gas station and the time of each visit draw a routine                    |
| A3  | Who the owner of a car is             | The history of a car should help sell it without naming anyone                            |
| A4  | The trust a buyer puts in the history | A false one costs them money, and costs Retrovia its reason to exist                      |
| A5  | The bill and the service itself       | Storage, scans and each PDF cost money or time, and one person can use them up for others |

## Who we protect it from

| ID  | Who                                                                      | What they already have                                   |
| --- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| X1  | Anyone on the internet                                                   | Nothing                                                  |
| X2  | Whoever has a file link or a PDF: a buyer, and anyone it is forwarded to | That file                                                |
| X3  | Another person with an account                                           | Every route that needs a session                         |
| X4  | Someone who used to have the car                                         | Addresses, and PDFs from before                          |
| X5  | The car's own owner, in bad faith                                        | Everything about that car, and the PDF a stranger trusts |
| X6  | A service that receives our data                                         | Files, errors or emails, depending on the service        |

## Where trust changes

```text
 signed-in person ──B1──▶ web app ──▶ API ──B3──▶ file storage
     │      ▲                          │              │
     │      └─── signed link to one file ─────────────┘
     │                                 │
     │                                 └──B4──▶ AI, error reports
     B2  the PDF, sent by the person
     ▼
 buyer, and anyone it is forwarded to
```

| ID  | From, to                    | What crosses                            | What has to check it                                                   |
| --- | --------------------------- | --------------------------------------- | ---------------------------------------------------------------------- |
| B1  | Signed-in person to the API | Records and files that go in and out    | The session (C1), then who owns the car (T1)                           |
| B2  | The seller to a buyer       | The PDF, outside our reach from then on | Before it is made: is each field one of those we chose to show (T3)    |
| B3  | The API to the file storage | Files, and links that open one of them  | A key that only works on our bucket (T8), a link that ends soon (T2)   |
| B4  | The API to outside services | Invoices to scan, and unexpected errors | The person's yes for each scan (T12), and nothing personal in an error |

## Threats

| ID  | Threat                                                  | Severity | Status  | Issue                   |
| --- | ------------------------------------------------------- | -------- | ------- | ----------------------- |
| T1  | Someone opens a file or a car that isn't theirs         | High     | Planned | #10, #11, #14, #16, #25 |
| T2  | The link to a file escapes and still works              | High     | Planned | #10, #13, #16, #45      |
| T3  | The PDF carries something that it doesn't show          | High     | Planned | #25                     |
| T4  | The link was turned off, and the page still opens       | High     | Gone    |                         |
| T5  | A car changes hands and takes the seller's data along   | High     | Planned | #109, after the MVP     |
| T6  | The PDF says where the owner lives and goes             | Medium   | Planned | #25                     |
| T7  | A file isn't what it says it is                         | Medium   | Planned | #10                     |
| T8  | The storage itself is open, or its key leaks            | Medium   | Planned | #10, #6                 |
| T9  | A deleted record leaves its file behind                 | Medium   | Planned | #12, #17, #39, #58      |
| T10 | A photo shows more than the car                         | Medium   | Planned | #13, #16                |
| T11 | A false history looks certified by Retrovia             | Medium   | Planned | #25                     |
| T12 | A scan hands an invoice to a company the person ignores | Medium   | Planned | #17                     |
| T13 | A stranger finds the page without receiving the link    | Medium   | Gone    |                         |
| T14 | One person uses up the storage, the scans or the server | Medium   | Planned | #10, #16, #18, #25      |
| T15 | The preview stays in the chat after the link is off     | Low      | Gone    |                         |
| T16 | A PDF already sent reaches someone else, or gets old    | Medium   | Planned | #25                     |
| T17 | What a person typed runs on our server                  | Medium   | Planned | #25                     |

### T1. Someone opens a file or a car that isn't theirs

X3 at B1, to A1 and A2. A route finds a record by its id and forgets to ask whose it is. The guard that closes every route (C1) only asks whether there is a session, so it doesn't help here. This is what OWASP calls [broken object level authorization](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/), the first risk in its list for APIs.

- Every route of a car, a visit or a file asks the one place that knows who can open a car ([ADR 14](adr/0014-car-history.md)).
- It also checks that the visit belongs to that car, and the file to that visit.
- The answer is the same `404` for something that belongs to someone else and for something that doesn't exist.
- The route that makes the PDF is one more of them.
- **Proof:** for each new route, a second person asks for the first one's record and gets `404`.

### T2. The link to a file escapes and still works

X1 and X2 at B3, to A1. A signed link is enough by itself: whoever has it opens the file, [as many times as they want, until it expires](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html). It can be copied, stay in the browser's history or end up in a log. Signing out doesn't stop it.

- It lasts minutes, and is created when the person opens the file. A list of files has their names, never their links.
- The answer that has the link isn't stored: `Cache-Control: no-store`, and no copy in React Query after the file opens. Kept longer than the link lasts, it would also be a broken button.
- **The photo of a car is the exception**, because #13 shows it in a list: its links come with the list, for the owner only, and a new list brings new ones. It doesn't go through Next's image optimizer, which [keeps a copy that can't be erased early](https://nextjs.org/docs/app/api-reference/components/image) and doesn't ask who is looking.
- It never goes to a log or an error report. #45 has to remove its signature from addresses.
- **What stays:** within those minutes, a forwarded link works. Checking the session on every download would close that, and every file would go through our API.

### T3. The PDF carries something that it doesn't show

X2 at B2, to A1, A2 and A3. The sheet shows a date and a cost, but the data behind it also has the notes, the shop's address or the owner's id. A PDF also has properties that nobody sees on the page, such as its author, its title and when it was made, with the time zone.

- The PDF has its own answer, which **names each field it has**. It never starts from the private answer and takes fields out, because a new field would then go to strangers on the day it is created.
- Its properties and the name of the file are chosen too: no person, plate or id, and the time in UTC. [ADR 16](adr/0016-date-and-time-zone.md) already keeps the name of the time zone away from a buyer.
- What isn't shown isn't there. A field covered by a white box can still be selected and copied.
- **Proof:** a car with a recognizable text in each private field, and none of them in the text or in the properties taken out of the PDF, nor in the API's answer.

### T4. The link was turned off, and the page still opens

Gone on 2026-12-30: there is no public link. What was sent before is now T16.

### T5. A car changes hands and takes the seller's data along

X4 to the buyer's records, and the buyer to A1 and A2. The history goes with the car (ADR 14), so the seller's invoices, notes and shops would go to a stranger.

- **Owner to decide in #109:** what the buyer receives. The recommendation is to leave the invoice files and the notes behind, unless the seller picks them.
- A file link created just before the handover works until it expires (T2), and a PDF from before stays with whoever has it (T16).

### T6. The PDF says where the owner lives and goes

X2 at B2, to A2 and A3. No single record says it, but many together do. Researchers found home addresses [in the anonymous heatmap of Strava](https://www.malwarebytes.com/blog/news/2023/06/strava-heatmap-loophole-may-reveal-users-home-addresses) this way. Here it would be the shop, its address and the hour of each visit. The plate ties all of it to a car that anyone can recognize on the street, and the owner of the project decided on 2026-12-31 that it shows: without it, the history could be of any car of that model. So the fields that say where the person goes matter more.

#25 promises each service with its date, odometer and cost. The plate and the shop are decided, and the rest is a recommendation:

| Field                                           | Recommendation | Why                                                                                                              |
| ----------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| Make, model, version, years, current odometer   | Show           | A buyer needs to know which car it is, and they don't identify a person                                          |
| Type of each service                            | Show           | It is the history                                                                                                |
| Detail of a service, and the name of an "other" | Show           | "5W-30 oil" is useful, but it is free text: the owner sees the PDF before sending it                             |
| Plate                                           | Show, decided  | A buyer has to know which car it is. It is optional in the app and required only to make the PDF                 |
| Name of the shop                                | Show, decided  | A buyer, or their mechanic, can call it and confirm the service. It gives away an area, so the address stays out |
| Address of the shop                             | Hide, decided  | It says where the person goes, and takes too much room on the sheet                                              |
| Time of day                                     | Hide           | The date is enough                                                                                               |
| Notes                                           | Hide           | People write them for themselves                                                                                 |
| Fill-ups                                        | Hide           | They show a routine, and #25 only promises services                                                              |
| Name, email or photo of the owner               | Hide           | The buyer already knows who sent the PDF                                                                         |

### T7. A file isn't what it says it is

X3 and X5 at B1, to whoever opens the file. A page or an SVG drawing with a script inside, named `invoice.jpg`. If it opened under our address, the script would run as part of Retrovia. Today only the owner opens their own files, so the harm is small. It grows when a car changes hands (#109).

- A short list of formats: photos and PDF, never SVG or HTML. The API looks at the first bytes of the file, because [the type and the name come from who sends it](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
- The API gives the file its name and its type. The original name is only a text to show.
- Files open from the address of the storage, never from Retrovia's.
- They come in through the API, which can refuse the type and the size before storing anything.
- **What stays:** a PDF that someone attached can have a script of its own, and the first bytes don't show it. OWASP asks to clean PDFs before other people open them, so #109 has to look at this again.

### T8. The storage itself is open, or its key leaks

X1 at B3, to A1. One wrong setting makes every invoice public at once. No setting exists yet, so this is about checking the real one when it does.

- The bucket is private, and nobody can list it. The key only works on it, and only the API has it.
- A file's name is random, with no car in it. ADR 14 already rules out the person and the plate.
- The web app's policy (C3) blocks images from the storage today. #10 adds **that exact address**, never every `https:` one.
- **Proof:** the address of a file without its signature is refused, locally in #10 and in production before sign-up opens.

### T9. A deleted record leaves its file behind

No attacker needed, to A1. The database and the storage don't fail together: the visit is gone, the file isn't, and nobody can see it to delete it.

- Deleting a visit, a car or an account deletes its files, and tries again until it works. #58 asks for this. #12 and #39 need the same, so the second one that is built shares it.
- An upload that never became part of a visit is deleted too.
- **To check when the storage is chosen:** whether it keeps old versions, and for how long a backup keeps what was deleted.

### T10. A photo shows more than the car

X2 at B2, to A2 and A3. A phone writes the place where a picture was taken inside the file. The picture can also show the plate and the front of a house.

- Every photo loses its hidden data before it is stored, **the ones of invoices too**: they are often taken at home, and #17 sends them to another company. OWASP recommends it.
- The PDF has no photo. If one is added, it is a new image drawn from the photo, and the owner sees it before sending.

### T11. A false history looks certified by Retrovia

X5 and X2 at B2, to A4. The owner types everything and can edit it later, with no trace in the PDF. A seller can make up ten years of oil changes and send a well-made document with our name on it. The better it looks, the more it is trusted. It can also be changed after it leaves, with any PDF editor.

- Every page says that the owner filled in the history, and so does the title of the visits. It never says "verified" or "certified", and has nothing that looks like a stamp or a seal. The QR code only opens Retrovia's site, and its caption says so, because many documents use one to prove that they are real.
- The owner confirms the make, model, years and plate before each PDF. That avoids an honest mistake, not a lie: nobody checks them.
- If it says that a service has an invoice, it says that it was **attached by the owner**. The owner of the project left invoices out of the first version (#143).
- It has the date it was made, so an old one doesn't pass for a new one.
- What the owner types is shown as text, never as a link. Some readers make a link out of any address by themselves, and we can't stop them.
- **What stays:** nobody can check with us that a PDF wasn't changed. That would need a public page or a digital signature, and neither is planned.

### T12. A scan hands an invoice to a company the person ignores

X6 at B4, to A1. #17 already asks for a yes before each file leaves, and saves nothing before the person confirms.

- **Owner to decide in #17, with the model:** how long the company keeps the file, and whether it trains on it. Choose one that does neither.
- An invoice can have a text written to fool the model. Its answer only fills in a form, goes through the same rules as if it had been typed and has no other power.
- The log has the cost of the scan, never the invoice or what was read in it.
- #17 remembers files it has already read, so the same one isn't paid twice. That memory belongs to one account, never answers another and is deleted with the file, the car or the account.

### T13. A stranger finds the page without receiving the link

Gone on 2026-12-30: there is no page to find.

### T14. One person uses up the storage, the scans or the server

X3 and X5, to A5. Thousands of files, a small image that opens into an enormous one, or a script that asks for a PDF all day.

- #10 has a limit for each file and #18 one for scans. **What is missing is a limit of files for each visit and of space for each account.** Owner to decide both numbers in #16.
- Whatever reads an image also limits its width and height, not only its size in bytes.
- Making a PDF has a limit for each account, and the size of a history has one too, or a car with thousands of records stops the server.

### T15. The preview stays in the chat after the link is off

Gone on 2026-12-30: there is no link, so there is no preview (#26).

### T16. A PDF already sent reaches someone else, or gets old

X2 and X4 at B2, to A2 and A3. A PDF is forwarded, stays in a chat for years and doesn't change when the owner corrects a record. Nothing we do later reaches it.

- What isn't in it can't leak, so T6 matters more than it did for a page that could be turned off.
- The owner sees the PDF before sending it.
- It is made when it is asked for and not kept by us: no copy in the storage, in a cache or in a log. So deleting a car or an account (#12, #58) leaves none behind.
- **Owner to decide:** the recommendation is to accept the rest. A buyer could also take a screenshot of a page.

### T17. What a person typed runs on our server

X3 and X5 at B1, to A1 and A5. A common way to make a PDF is to write a page and have a browser on the server print it. If the detail of a service has HTML in it, that browser can open files of the server or addresses that only the server reaches, and print what it finds. [OWASP has a guide only about this](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Document_and_Media_Rendering_Cheat_Sheet.html), with real cases.

- **The recommendation for #25 is a library that draws the PDF directly**, with no browser and no HTML. The problem doesn't exist there. Making it in the person's own browser avoids it too.
- If a browser on the server is the choice, what people typed is escaped, scripts are off and it has no network. Then this is High.
- **Proof:** a service whose detail is HTML with an image from another address comes out as it was typed, and nothing asks for that address.

## Protections that already exist

Each one says where it stops, so a later change doesn't count on more than it does.

| ID  | Protection                                                                                                                    | Helps with | Where it stops                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------- |
| C1  | Every API route needs a session unless marked with `@Public()`. A test lists the open ones. `apps/api/src/auth/auth.guard.ts` | T1         | It doesn't know whose record it is, and only covers controllers: `/docs` is outside it and outside the test |
| C2  | Another site can't use the session to send a file. `apps/api/src/security/setup-csrf-protection.ts`                           | T7         | It trusts what comes from our own pages                                                                     |
| C3  | The browser only runs our scripts and only talks to our address. `apps/web/lib/security/content-security-policy.ts`           | T7, T11    | It doesn't cover a PDF, or a file opened from the storage's address                                         |
| C4  | No page tells another site which address the person came from. `apps/web/next.config.ts`                                      | T2         | It doesn't stop someone from copying the address                                                            |
| C5  | Limits by IP address and by email. `apps/api/src/security/limits.ts`                                                          | T14        | Only on the routes that ask for it, and the count is in memory. It has none by account yet, which T14 needs |

## What this doesn't cover

- **What a buyer does with the PDF.** Whoever has it can keep it, print it or copy it.
- **Someone who has the owner's password or phone.** That belongs to signing in.
- **Whether an invoice is real.** Retrovia stores it and doesn't check it.
- **The platform and the storage in production.** The owner left them for after the MVP (#6), and T8 is checked again then.

## What is left of #24

This is a map made from the issues. When #16 has code, the issue also asks for a run of the [security audit skill](https://github.com/cloudflare/security-audit-skill) on it, and each finding becomes an issue or a new threat here.

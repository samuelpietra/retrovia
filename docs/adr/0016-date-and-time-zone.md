# 16. Store the instant and the time zone of each record

2026-12-30

## Context

A shop visit and a fill-up have a date and a time (#14, #19), and cars cross time zones. Brazil has four of them, and someone can live next to a border, or rent a car in one zone and return it in another.

The time on the screen has to match the invoice, and the order of the records has to be right, because an odometer lower than the one before it is refused (#53). A time zone that isn't stored can't be recovered later.

## Decision

Each shop visit and each fill-up stores two things:

- **The instant, in UTC**, as a `timestamptz`. It puts the records in order and tells if one is in the future.
- **The name of the time zone**, such as `America/Sao_Paulo`. It comes from the browser, so no form asks for it.

**The time of a shop visit is optional** (since 2026-12-31, #14). Many invoices only have the date, and a time that the app made up would look like a fact. Without one, the instant is the start of that day in the zone, and `hasTime` says that the time isn't known. On the same day, the odometer gives the order.

**The API speaks date, time and zone, never the instant.** It converts both ways, so no screen has to, and a visit shows the same time in any browser.

What follows from it:

- **A record is always shown in its own zone**, whoever opens it and wherever they are. `next-intl` already formats a date in a given zone.
- **The day, month and year of a record are the ones in its zone**, also when adding up a month (#20) or grouping the history by year (#23).
- **Editing keeps the zone of the record** (#39, #40).
- **A reminder is due on a date, without a time**, counted from the day of the last service in its zone (#21).
- **The PDF for a buyer never has the name of the zone** (#25), which would tell a stranger the region of the owner. The API sends the date already in that zone.

### What was tried

On 2026-12-30, in PostgreSQL 16:

- A fill-up at 14:00 in São Paulo, with 50,000 km, and another 40 minutes later in Mato Grosso do Sul, at 13:40 there, with 50,035 km. Ordered by the time as typed, the second comes first and its odometer looks wrong. Ordered by the instant, both are right.
- A fill-up on December 31 at 23:30 in São Paulo is in the next year in UTC, and in the right one in its own zone.

## Alternatives

- **Only the time as typed.** It is the simplest, but it refuses a correct odometer in the trip above. [LubeLogger](https://github.com/hargata/lubelog/blob/main/Models/GasRecord/GasRecord.cs) stores a date without a zone.
- **Only the instant**, shown in the zone of whoever is looking, as [Fleetio](https://fleetio.helpjuice.com/en_US/dates-and-times-in-fleetio) does for fleets. The same visit would show another time, or another day, to its buyer.
- **The offset, such as `-03:00`, instead of the name.** [Health Connect](https://developer.android.com/health-and-fitness/health-connect/data-format) does it. It is enough for the past, but editing the date can cross a change to daylight saving time, and only the name knows about it. The [W3C](https://www.w3.org/TR/timezone/) also recommends names.

[Strava](https://stravalib.readthedocs.io/en/latest/reference/api/stravalib.model.SummaryActivity.html) returns the time zone with each activity, and Apple's HealthKit has [a field for it](https://developer.apple.com/documentation/healthkit/hkmetadatakeytimezone.md).

## Consequences

- **The connection to the database has to be in UTC.** In any other zone, Prisma 7.10.1 stores a `timestamptz` wrong: 17:30 became 20:30 in a test. The [bug is open](https://github.com/prisma/orm/issues/28629). `PrismaService` sets it, whatever the zone of the server, and a test stores an instant in a database that is in São Paulo.
- A record typed later, from another zone, shows the right time but can be out of order by the difference between the two zones.
- Editing the date of a record from another zone needs a conversion that the browser's `Date` doesn't do. The API does it for every visit, with `Intl` and no library, so #39 has nothing left to choose. A time that daylight saving time skipped moves forward with the clocks, and one that happened twice is the first.
- Leaving this decision means deleting a column.

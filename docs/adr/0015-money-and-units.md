# 15. Store exact decimals, in kilometers and liters

2026-12-30

## Context

A car can be in kilometers or miles, and in liters or US gallons, and the person can change that at any time (#12). A reading has to come back exactly as it was typed (#11). Costs are in the currency of the car, and currencies don't all have two decimal places. Changing the format later means converting every record.

## Decision

Every one of these values is a `numeric` in PostgreSQL, which its documentation [recommends for money](https://github.com/postgres/postgres/blob/master/doc/src/sgml/datatype.sgml):

| Value         | Stored as                             | Example                       |
| ------------- | ------------------------------------- | ----------------------------- |
| Distance      | kilometers, 3 decimal places          | 50,000 mi is `80467.200`      |
| Volume        | liters, 3 decimal places              | 10 gal is `37.854`            |
| Price of fuel | for one liter, 6 decimal places       | $3.499 a gallon is `0.924338` |
| Cost          | currency of the car, 3 decimal places | R$ 236.69 is `236.690`        |

- **The app converts when it shows and when it saves.** Changing the units of a car changes no record.
- **The total of a fill-up is stored**, not only its price and volume.
- **Volume times price is one function in `packages/shared`**, used by the form and the API. It multiplies integers, because JavaScript's own numbers round some totals wrong.
- **PostgreSQL does the sums**, and the API turns Prisma's `Decimal` into a number in one place.

### What was measured

On 2026-12-30, with a script in Node that converted each value, rounded it as above and converted it back:

- Every whole number of miles up to 2,000,000 came back as typed. So did every volume up to 200 gallons and every price up to 100 a gallon, both with 3 decimal places.
- With 3 decimal places in the price of a liter, 73,583 of the 100,001 prices came back different. That is why it has 6.
- Calculating the total again from the stored liters changed it by a cent in 826 of 34,288 fill-ups in gallons.
- Multiplying without integers gave the wrong cent in 279 of 319,000 fill-ups.

## Alternatives

- **An integer in cents**, as [Stripe](https://docs.stripe.com/currencies.md) does. It depends on how many decimal places a currency has, and sources disagree: the Colombian peso has two in Stripe and none in Node 22. If that number changed, every stored cost would mean something else. The price of a liter doesn't fit in cents either.
- **An integer in millionths**, as [Google Play](https://developers.google.com/android-publisher/api-ref/rest/v3/Price) does. It fits everything, but R$ 236.69 becomes `236690000`, and forgetting to divide is a mistake of a million times.
- **The value and the unit as typed.** Nothing is converted to save, but every sum and every reminder would have to convert first.

## Consequences

- Someone who reads the database sees kilometers and liters, also for a car in miles.
- A currency with more than 3 decimal places doesn't fit.
- How to store the date and time of a record, for someone who travels to another time zone, is still to be decided before #14.

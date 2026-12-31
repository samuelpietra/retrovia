# 17. Ready-made services are codes, created ones are names

2026-12-31

## Context

A shop visit has services in it, such as an oil change (#14). Most are the same for every car, so the app brings them ready. When one is missing, the person creates it inside one of eight fixed groups.

The list is read by the form, by the last record of each part in the PDF (#25) and by the reminders (#21). It has to be in the language of whoever reads it. A record also outlives the person who wrote it: the car can go to another owner with its history (#109), and the account can be deleted (#58).

## Decision

- **A ready-made service is a code**, such as `oil_change`, in an enum of the database. The list, its groups and the positions that each one takes are written once, in `packages/shared/src/services.ts`. The names are translations.
- **A created service is saved in the item with its group and its name**, as text. It is never translated.
- **The list of what a person created is another table**, `CreatedService`, which only fills the form. No item points to it.
- **Where the part is on the car is a field of the item**, `positions`, and not another service. "Front left tire" isn't in the list: "Tires" is, and the item says where.
- **One request saves the visit, its items and the new names**, in one transaction.

What follows from it:

- The same name in the same group is the same service, whatever its capitals. The first way of writing it stays.
- An item without positions is either a service that has none or one where nobody knows the position, as in an old invoice. The PDF and the app can tell which one, because the list says who has positions.
- A created service remembers how its part splits across the car: front and rear, sides or corners. It only changes what the form offers next. A saved visit never changes with it.

## Alternatives

- **A table of services, with the ready-made ones in it.** It allows a change without an update of the app, which nobody needs: only an update changes the list. Each environment would need the same rows, and the translations and the rules of the positions would still live in the code.
- **Items that point to the created service.** Renaming would be one row (#160), but another owner would depend on rows of someone who left, and deleting the account would leave items without a name.
- **One service for each position**, such as "Front brake pads". It was the first idea. The list grows with every part, and four tires become four items with the same text.

[LubeLogger](https://github.com/hargata/lubelog/blob/main/Models/Shared/GenericRecord.cs) only has a free description, which can't tell when the oil was last changed.

## Consequences

- A new ready-made service needs a migration that adds a value to the enum. Taking one out would need the owner's yes, because old records use it.
- Renaming a created service has to change its items too, in the cars that the person has now (#160).
- TypeScript fails when the list of the code and the enum of the database aren't the same, in both directions of the API, and a test saves every service.
- Leaving this decision for a table means a migration that turns each code into a row. No record would lose anything.

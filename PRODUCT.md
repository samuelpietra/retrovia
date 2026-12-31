# Product rules

What Retrovia does with a car, its history and its costs. Each rule is a decision of the owner, or an obvious one that [didn't need to wait](AGENTS.md#never-without-the-owners-yes). It has an ID, so a review can point to it. Changing one needs [the owner's yes](AGENTS.md#never-without-the-owners-yes).

- **Planned** is decided and not built yet, or not all of it. The issue next to it brings what is missing, and its pull request takes the mark out.
- **What is still open isn't here.** It stays in its issue until the owner decides.
- **Limits aren't here either**, such as how long a name can be. They are in `packages/shared` (CODE-3).

[BRAND.md](BRAND.md) says who the app is for.

## The car

- **CAR-1. A person calls the car whatever they want.** Make, model and version are free text, and nothing in the app depends on them: no logo, no suggestion, no grouping.
- **CAR-2. The model year is the year built or the next one.**
- **CAR-3. The plate is optional.** Only the PDF for a buyer asks for it (PDF-3). Its format isn't checked, because each country has its own, and two accounts can have the same plate ([ADR 14](docs/adr/0014-car-history.md)).
- **CAR-4. Adding a car is one step.** It never asks for reminders. The home screen of the car invites the person to them later. _Planned: #55._
- **CAR-5. Each car has its own units**, which start from the region of the browser. The person can change them at any time, and no record changes ([ADR 15](docs/adr/0015-money-and-units.md)). _Planned: #12, #56._
- **CAR-6. The currency of a car starts from the region of the browser**, and the person can change it in settings until it locks (CAR-7). _Planned: #56._
- **CAR-7. The currency locks with the first shop visit or fill-up**, because changing it later would give past costs another meaning. The app says so before saving that record. _Planned: #12._

## Who has the car

The reasons are in [ADR 14](docs/adr/0014-car-history.md).

- **OWN-1. The history belongs to the car, never to a person.** A car has one owner, and a person can have several cars.
- **OWN-2. Who can open the car can open everything in it, and nobody else can.** `CarsService.open` is the one place that checks it (SEC-9). Shop visits, fill-ups, reminders and files ask it.
- **OWN-3. A car that is handed over takes its history along**, and everyone who had it loses access. The new owner sees the shop visits and the fill-ups, with their times and notes. What happens to the invoices is still open. _Planned: #109, after the MVP._
- **OWN-4. Deleting an account deletes the cars that only that person owns.** A car that still has another owner stays, with its history. _Planned: #58, and #134 after the MVP._

## Shop visits and fill-ups

- **LOG-1. A shop visit has a date, an odometer and at least one service.** The rest is optional: the time, the shop and its address, the notes and each cost. _Planned: #14, #53._
- **LOG-2. A record with missing or inconsistent data isn't saved.** A warning isn't enough. _Planned: #53, #54._
- **LOG-3. The odometer never goes backwards.** A reading has to fit between the record before it and the one after it, by date. Shop visits and fill-ups count together. On the same day, the reading gives the order. _Planned: #53, #54._
- **LOG-4. A record is always shown in its own time zone**, whoever opens it and wherever they are ([ADR 16](docs/adr/0016-date-and-time-zone.md)). _Planned: #14, #19._
- **LOG-5. A record can be corrected or deleted later**, and keeps when it was last changed. _Planned: #39, #40._
- **LOG-6. The history only has what has an odometer reading.** A tax or a fine doesn't go there. _Planned: #23._
- **LOG-7. A record can't be in the future.** _Planned: #53, #54._
- **LOG-8. What nobody knows is never shown as zero.** A cost of zero means that it was free, and a cost left empty means that nobody knows it. The total only adds what is known. _Planned: #14._
- **LOG-9. Labor is one optional cost of the visit, not a service**, because many invoices charge it once for everything. _Planned: #14._
- **LOG-10. Two visits on the same day with the same odometer get a warning, and are saved.** _Planned: #14._
- **LOG-11. The address needs the name of the shop.** _Planned: #14._

## Services

- **SVC-1. There are eight groups, and people can't change them**: engine; brakes; tires; suspension and steering; transmission and clutch; cooling and A/C; electrical; other. A new one only comes in an update of the app. _Planned: #14._
- **SVC-2. A person can create a service that is missing inside a group.** It belongs only to them, and nobody else sees it in their list. _Planned: #14._
- **SVC-3. A service says where the part is, and front and rear are never mixed.** Otherwise, someone who changed two brake discs would show a buyer four new ones. Each service only offers the positions that make sense for it. _Planned: #14._
- **SVC-4. Tires, shock absorbers, brake pads and brake discs always ask where.** "I don't know" is an answer, for an old invoice that doesn't say it, and the record shows that the position is missing. _Planned: #14._
- **SVC-5. The same service only repeats in a visit in another position.** The same one twice in the same place is refused. _Planned: #14._
- **SVC-6. Every car has the same list of services.** The app never asks if the transmission is manual.
- **SVC-7. A created service keeps the name as it was typed**, in every language. The same name in the same group is the same service, whatever its capitals. _Planned: #14._

## Fuel and costs

- **FUEL-1. A car takes gasoline, ethanol, both (flex) or diesel.** Natural gas and electric cars wait until after the MVP.
- **FUEL-2. Only a flex car is asked which fuel went in.** That question and "was the tank filled?" start without an answer, because a wrong one distorts the average. _Planned: #19, #54._
- **FUEL-3. Gasoline and ethanol have separate averages.** A tank that mixed them stays out of both. _Planned: #20._
- **COST-1. The person sees what the car cost in the year**, and how much was fuel and how much was maintenance. _Planned: #20._

## Reminders

- **REM-1. A reminder is due by date or by distance, whichever comes first.** _Planned: #21, #22._
- **REM-2. It shows in the app and goes by email**: one when it is due soon and one when it is overdue. Push notifications wait until after the MVP. _Planned: #22, #34._

## The history a buyer gets

All of it is planned, in #25. The [threat model](docs/threat-model.md) says what can go wrong and what is recommended for the fields that aren't here.

- **PDF-1. A buyer gets a PDF that the owner sends**, never a public page. They don't need an account.
- **PDF-2. It has the last record of each service, and then every shop visit.** A long history takes as many pages as it needs.
- **PDF-3. Before each PDF, the owner confirms the make, model, years and plate.** All of them are required, and what is confirmed also changes the car in the app. Whether it is true is up to the owner: Retrovia doesn't check.
- **PDF-4. Every page says that the owner entered the data.**
- **PDF-5. The plate and the name of the shop show. The address of the shop doesn't.**
- **PDF-6. The first version has no invoices.** They come later, in #143.
- **PDF-7. The time of day, the notes and the fill-ups stay out.** They don't help a buyer or a mechanic.

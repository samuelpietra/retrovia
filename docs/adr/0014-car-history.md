# 14. The history belongs to the car

2026-12-30

## Context

A car outlives its owner. Retrovia will let an owner hand it over to the next one (#109), and a couple share the same car (#134). Both wait until the MVP is done, but the tables of the car (#11), its shop visits (#14) and its fill-ups (#19) come before them. Changing who owns a record later would touch everything people had saved.

## Decision

- **Everything recorded about a car points to the car**, never to a person: shop visits, fill-ups, reminders and files.
- **In the MVP, a car has one owner**, in a column of the car. A person can have several cars.
- **Handing a car over changes that column.** The history goes along, and whoever had the car before loses access.
- **Who can open a car is checked in one place**, and everything in the car asks it. Sharing changes that place, not each route.
- **The same plate can be in two accounts.** Refusing it would tell a stranger that the car is already here, and the next owner may add it before any handover.

## Alternatives

- **A table of people and cars right away.** [LubeLogger](https://github.com/hargata/lubelog/blob/main/Models/User/UserAccess.cs) has one, and its [records](https://github.com/hargata/lubelog/blob/main/Models/GasRecord/GasRecord.cs) only know the car, as here. It is where sharing leads, but until then every query would go through a table with one line for each car.
- **The owner in each record.** Selling the car would rewrite its whole history, and a record left behind would stay with the previous owner.
- **A copy for the next owner**, as [Revick](https://apps.apple.com/app/id6828176820) does. The seller keeps a history that stops being true, and the same car exists twice. [Autocards](https://apps.apple.com/us/app/autocards-vehicle-log/id1629575515) and [Loggy](https://play.google.com/store/apps/details?id=com.loggy) transfer it instead.

## Consequences

- Deleting an account (#58) deletes the cars it has at that moment. One that was handed over stays with its new owner.
- Sharing brings a new table and a migration that adds each owner to it. No record changes.
- A stored file can't have the person or the plate in its name, or handing the car over would mean renaming it (#10).
- What the buyer receives, such as invoices with the seller's data, is still to be decided in #109.

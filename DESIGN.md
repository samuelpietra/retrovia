# Retrovia's design

A car's history, read like the road it was driven on. The signs come from the street and the rest stays quiet.

The rule above all others is to do the simple thing well: one task per screen, few options, details only after a tap.

[BRAND.md](BRAND.md) says who the app is for and how its texts sound.

The base components are at `/design` when the app is running.

## Drawings

These screens are approved. The ticket that builds a screen follows its drawing. Any other screen is drawn when its ticket starts.

| Car                                      | Car, dark theme                                     | History                                    | Record                                   |
| ---------------------------------------- | --------------------------------------------------- | ------------------------------------------ | ---------------------------------------- |
| ![Car screen](docs/design/dashboard.png) | ![Car screen, dark](docs/design/dashboard-dark.png) | ![History screen](docs/design/history.png) | ![Record screen](docs/design/record.png) |

| New visit                                    | New fill-up                                      | Settings                                     |
| -------------------------------------------- | ------------------------------------------------ | -------------------------------------------- |
| ![New visit form](docs/design/new-visit.png) | ![New fill-up form](docs/design/new-fill-up.png) | ![Settings screen](docs/design/settings.png) |

## Signature

**The sign.** Every screen opens with a street sign: full width, square corners, a thin white line inside the edge, white text. The way back is on the left of its lower band. What changes the screen, such as Edit or Settings, is on the right. Its color says what kind of screen this is:

| Color | Token           | Screen                     |
| ----- | --------------- | -------------------------- |
| Green | `sign-car`      | The car                    |
| Blue  | `sign-list`     | Lists, such as the history |
| Brown | `sign-record`   | One record, or its form    |
| Grey  | `sign-settings` | Settings                   |

**The ticket.** A record in a list is a torn-off ticket: a dashed line before the odometer, a notch at each end of it and a U cut on the right with an arrow. The tint gives the type: green for service, blue for fill-up, orange for tow, at 13% over the background.

**The warning signs.** A red octagon is overdue and a yellow diamond is due soon. The shape carries the meaning, so it works without color.

## Never

- The default look of shadcn, Material or Bootstrap.
- Gradients, glows, shadows, glass, cards inside cards.
- Small capitals above titles, decorative numbering, badges without a real state, sparkle icons.
- Red for anything other than an error, something overdue, signing out or deleting.
- Drawn cars, road textures or more street elements than the ones above.
- A subtitle that repeats what the screen already shows.

## Tokens

They live in `apps/web/app/globals.css`. Tailwind's own colors, type sizes, weights, radii, shadows and animations are removed, so a class outside the system does nothing.

- **Color.** Each token holds its light and dark value. The theme follows the device. Text has at least 4.5:1 contrast.
- **Type.** [Overpass](https://github.com/RedHatOfficial/Overpass), drawn from the lettering of US highway signs. Section titles are larger than the items under them. Amounts and the odometer are the largest text on the page.
- **Size.** Anything that can be tapped is at least 44 px. The main action is 54 px tall and there is one per screen.
- **Radius.** 6 px on controls, 14 px on dialogs, none on the sign.
- **Icons.** [Material Design Icons](https://pictogrammers.com/library/mdi/), filled, only where they say something the text does not.

## Components

- `components/ui` holds generic components. They know nothing about cars, get every text from outside and never import from the rest of the app. Lint checks this.
- What needs a business rule is a new component, outside that folder, built on a generic one.
- One component per folder, with an `index.ts` that exports it, its tests in `__tests__` and their sample data in `__fixtures__`. Parts that never work alone, such as a dialog and its title, stay in one file.
- A component used by a single page lives in `_components`, next to that page. The underscore keeps the folder out of Next's routes. It moves to `components` when a second page needs it.
- Import each component from its own folder. `components/ui` has no `index.ts` for all of them, because a server page that takes one component from it sends every client component to the browser. Measured on 2026-12-29 with Next 16.5.3, adding one icon to the home page, in gzipped JavaScript:

  | Import                 | Home page |
  | ---------------------- | --------- |
  | `@/components/ui/icon` | 177 KB    |
  | `@/components/ui`      | 211 KB    |

- A hook used by more than one file goes in a `hooks` folder, at the level of the files that share it.
- Radix and other component libraries are imported only inside `components/ui`. Lint checks this too.
- `npx shadcn add <name>`, run in `apps/web`, brings a new component as a single file. Give it a folder and a test, and restyle it to the tokens before its first use.
- Use the HTML element that already does the job. Where none does, a `div` with a role is fine.

## Every screen

- **Any size.** It works from a modest phone to a 21:9 monitor. The sign spans the window. The content sits in one centered column of up to 640 px, unless the drawing of that screen says otherwise.
- **Any language.** No text is written inside a component, and lint checks it. Dates, numbers and money go through `Intl`. Spacing uses start and end, not left and right.
- **Any person.** Every control works from the keyboard and has a name. A field's error and hint are tied to it. After a failed submit, focus goes to the first field with an error.

## Waiting

A request takes time, and nobody should be able to act twice in the meantime.

- **Saving a form.** The fields are disabled, and the button shows a spinner and says what is happening. It keeps the focus.
- **Loading a whole screen.** Not decided yet.

## Confirming

Anything that deletes or cannot be undone asks first, in a dialog. The dialog says what will be lost, the button repeats the action, and focus starts on the way out.

## Motion

Little and short, and only to answer what the person did. A dialog takes 220 ms and a screen change 240 ms. The odometer rolls for up to 1.2 s when the app opens and after a new record.

With `prefers-reduced-motion`, or with `data-motion="off"` on the `html` element, nothing moves. The second one is for the "No animations" option in the app's settings. Every state must still make sense without movement.

## Before a pull request

Any pull request that changes the UI goes through the skill in `.claude/skills/ui-review`.

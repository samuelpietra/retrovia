# Retrovia's design

A car's history, read like the road it was driven on. The signs come from the street and the rest stays quiet.

The rule above all others is to do the simple thing well: one task per screen, few options, details only after a tap.

[BRAND.md](BRAND.md) says who the app is for and how its texts sound.

The base components are at `/design` when the app is running.

## Drawings

These screens are approved. The ticket that builds a screen follows its drawing. A screen with a new look, or the first of its kind, is drawn when its ticket starts. One made only of approved parts isn't.

| Car                                      | Car, dark theme                                     | History                                    | Record                                   |
| ---------------------------------------- | --------------------------------------------------- | ------------------------------------------ | ---------------------------------------- |
| ![Car screen](docs/design/dashboard.png) | ![Car screen, dark](docs/design/dashboard-dark.png) | ![History screen](docs/design/history.png) | ![Record screen](docs/design/record.png) |

| Sign-up                                    | Sign-up, dark theme, on a computer                          |
| ------------------------------------------ | ----------------------------------------------------------- |
| ![Sign-up screen](docs/design/sign-up.png) | ![Sign-up on a computer](docs/design/sign-up-wide-dark.png) |

| New visit: when                                 | What was done                                            | One service                                           | Summary                                                 |
| ----------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| ![New visit, step 1](docs/design/new-visit.png) | ![New visit, step 2](docs/design/new-visit-services.png) | ![Sheet of a service](docs/design/new-visit-item.png) | ![New visit, step 3](docs/design/new-visit-summary.png) |

| What was done, dark theme                                           | New fill-up                                      | Settings                                     |
| ------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------- |
| ![New visit, step 2, dark](docs/design/new-visit-services-dark.png) | ![New fill-up form](docs/design/new-fill-up.png) | ![Settings screen](docs/design/settings.png) |

| First car                                | First car, dark theme                               | Cars, after saving a visit            |
| ---------------------------------------- | --------------------------------------------------- | ------------------------------------- |
| ![New car form](docs/design/new-car.png) | ![New car form, dark](docs/design/new-car-dark.png) | ![List of cars](docs/design/cars.png) |

## Signature

**The sign.** Every screen of the signed-in app opens with a street sign: full width, square corners, a thin white line inside the edge, white text. The way back is on the left of its lower band. What changes the screen, such as Edit or Settings, is on the right. Its color says what kind of screen this is:

| Color | Token           | Screen                     |
| ----- | --------------- | -------------------------- |
| Green | `sign-car`      | The car                    |
| Blue  | `sign-list`     | Lists, such as the history |
| Brown | `sign-record`   | One record, or its form    |
| Grey  | `sign-settings` | Settings                   |

The sign of a record has an icon before the title, which says its type.

**The highway.** Someone who is signed out is still on the way in, so these screens leave the quiet of the rest of the app. The person drives towards a gantry: the green sign says where they are, the blue one is the exit to the other screen, and the form is on the asphalt. The sun, or the moon in the dark theme, sits at the end of the road, between the posts. Nothing moves while a request is on its way: the person only drives on when the answer lets them.

Moving to another of these screens is a drive: the signs go over the car, and the next one grows from the end of the road. Going back plays it in reverse. Only the signs and the dashes move, for a second and a half at most, and they stop together. A sign that waits its turn is invisible, not small.

The kind of sign says what the screen is about: a guide sign to go somewhere, and an orange one for what is temporary: a diamond to confirm the email, and a board over a barricade when a screen can't open. Red and white signs are orders, so they would look like the person did something wrong.

The error page is the only one that brings the highway to someone who is signed in. It is rare and takes the place of the whole screen.

- A sign on two posts has both on the grass, never on the asphalt. The road widens as it comes down, so check where each post ends, on a phone too.
- The scene is measured from the middle of the road, so a wider window only shows more landscape. It has one drawing for phones and one from 760 px.
- From 2400 px wide and 1250 px tall, all of it is 50% larger. On a 3440 px monitor, the form grows from 380 to 570 px.
- The `on-asphalt` class gives the generic components their colors on the road. The asphalt is dark enough for a light red to be read on it, at 4.5:1 or more. The main action is yellow.

**The blueprint.** What describes the car itself, starting with adding it, is a sheet of blueprint on a clipboard: white lines on blue, on graph paper. So each part of the app has its own language: the road to come in, the signs to look at what was logged, the blueprint for the car.

- A quarter of a car sits behind the name, dashed. Each field that is right traces its part, and the plate gets the person's own. It is the reward for filling in the form, so it never holds anyone back.
- Every line of the drawing is white. The only other color is the yellow of the main action. The car is nobody's: it has no badge and doesn't change with the make.
- The form is a table. A cell never grows: an error takes the place of the empty value, or of the label when there is a value.
- From 640 px wide, the clipboard is in a workshop, where the road of the signed-out screens ends: it shows through the open gate. The workshop is out of focus and faded to 55%, so the form comes first. It doesn't move with the page, and a phone doesn't show it.
- The `on-blueprint` class gives the generic components their colors, as `on-asphalt` does on the road. On a large monitor it grows with the same `highway-scale`.

**The ticket.** A record in a list is a torn-off ticket: a dashed line before the odometer, a notch at each end of it and a U cut on the right with an arrow. The tint gives the type: green for service, blue for fill-up, orange for tow, at 13% over the background.

**The warning signs.** A red octagon is overdue and a yellow diamond is due soon. The shape carries the meaning, so it works without color.

## Never

- The default look of shadcn, Material or Bootstrap.
- Gradients, glows, shadows, glass, cards inside cards.
- Small capitals above titles, decorative numbering, badges without a real state, sparkle icons.
- Red for anything other than an error, something overdue, signing out or deleting.
- Drawn cars, except the one in the blueprint, road textures or more street elements than the ones above. The highway stays outside, on the signed-out screens and the error page, and behind the gate of the workshop.
- A subtitle that repeats what the screen already shows.

## Tokens

They live in `apps/web/app/globals.css`. Tailwind's own colors, type sizes, weights, radii, shadows and animations are removed, so a class outside the system does nothing. Lint refuses what could still get around them: a color or a size written by hand, a z-index off the scale, `transition-all`, gradients and `h-screen`.

- **Color.** Each token holds its light and dark value. The theme follows the device. Text has at least 4.5:1 contrast.
- **Type.** [Overpass](https://github.com/RedHatOfficial/Overpass), drawn from the lettering of US highway signs. Section titles are larger than the items under them. Amounts and the odometer are the largest text on the page.
- **Size.** Anything that can be tapped is at least 44 px. The main action is 54 px tall and there is one per screen.
- **Radius.** 6 px on controls, 14 px on dialogs, none on the sign. The signs on the gantry have 8 px.
- **Icons.** [Material Design Icons](https://pictogrammers.com/library/mdi/), filled, only where they say something the text does not, or where [an action](#actions) has one.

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
- **Any language.** No text is written inside a component, and lint checks it. Dates, numbers and money go through `Intl`. The day of a date always has two digits (`day: '2-digit'`), in both languages: "05 fev 2026", "Feb 05, 2026". Spacing uses start and end, not left and right.
- **Any person.** Every control works from the keyboard and has a name. A field's error and hint are tied to it. When the API refuses a form, focus goes to the first field with an error.

## Waiting

A request takes time, and nobody should be able to act twice in the meantime.

- **Filling in a form.** The button stays grey and disabled until every required field is right, so each error has to show up when the person leaves the field. Passing through an empty field isn't an error. When a form has many fields, the grey button can still be tapped: it shows what is missing and goes to the first one. A text field can have a clear button, turned on with `onClear`. Tab skips it.
- **Leaving a form.** What was typed about a car or a record isn't lost without a question. The way out and the back button of the browser open the same dialog. For a reload or a closed tab, the browser only allows [its own question](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event). The signed-out forms don't ask: they are two fields long, and the email already follows the person from one to the other.
- **Saving a form.** Everything that can be tapped is off: the fields, the text buttons and the way out. The button turns grey, shows a spinner and says what is happening. It keeps the focus.
- **Loading a whole screen.** Blank for the first second, so a quick answer doesn't make it blink, and then a spinner.

## When something breaks

The error page only takes over when nothing is left to show: the code of the screen broke, or the data the whole screen depends on didn't come. It has one text for every cause.

- **A form that wasn't sent** stays open, with what the person typed and the answer next to the button.
- **A part that didn't load** leaves the rest of the screen in place. How that part says so is decided on the first screen that has one.

| Error page                           | Error page, dark theme, on a computer                        |
| ------------------------------------ | ------------------------------------------------------------ |
| ![Error page](docs/design/error.png) | ![Error page on a computer](docs/design/error-wide-dark.png) |

## Actions

- **What fits on the screen stays on the screen.** No three-dot menu for a few actions, or for one that people use often: it adds a tap and hides what they can do. The [Nielsen Norman Group](https://www.nngroup.com/articles/contextual-menus-guidelines/) recommends the same, and keeps these menus for secondary actions.
- **An item that opens has an arrow.** Without it, nobody knows that they can tap. Edit and remove are inside, so the item needs no buttons of its own.
- **Buttons are in a stack or in a row, never both.** On a sheet with a form they are a stack of two: the main one on top, filled, and the way out under it, with an outline and the same size. [Apple](https://developer.apple.com/design/human-interface-guidelines/alerts.md) orders a stack this way. An action that removes stays apart from them, in red, next to the title, so nobody taps it by mistake.
- **The way out of a sheet is always the same button**: with an outline, as wide as the sheet, at the bottom. It doesn't matter if the sheet has a list, a form or a question. What the person chooses from is a line, and what they do is a button. One that discards or signs out is filled in red.
- **A sheet that came from another goes back to it.** Its way out says "Back", and the list opens as it was left, with the text of the search.
- **An action on a thing has an icon and a text.** The thing is the screen, a record, an item or a file: Back, Edit, Settings, Sign out, Remove, Undo. The same action always has the same icon.
- **An action on a field has only an underlined text**, next to that field: Show, Password tip, Select all. An icon there would compete with what the person is typing.
- **A button with a background or an outline has only text.**
- **Taking something out of a form that wasn't saved doesn't ask, it can be undone.** The item stays in its place, crossed out, with "Undo" next to it, and the total already leaves it out. So a person can also see what a visit costs without one service. Adding the same thing again takes its place, so undo never brings a second one. It goes away for good when they move on, and it is never saved. A List Apart has the reason in [Never Use a Warning When you Mean Undo](https://alistapart.com/article/neveruseawarning): people learn to say yes to a question without reading it.

## Alerts

One component, `Alert`, says what just happened or what deserves a look. It takes the full width under the sign and never covers anything.

- Green says that it worked, and orange that something may be wrong. Red stays for errors, which show next to what caused them.
- It can lead somewhere, with an arrow, such as the visit that was just saved.
- It can go away by itself, and then a bar shows the time running out. It waits while someone points at it. Without a time it has no bar, and stays while it is true.
- It never blocks the screen. What has to be answered is a [question](#confirming).

## Forms in steps

- Each step has one subject and one button. The sign says which step this is.
- "Back", and the back button of the browser, go back one step and lose nothing. In the first one, they ask before discarding.
- The last step starts with a summary of the others. A line of it opens its step, whose button is then "Done" and comes back.
- A second tap right after the screen changes does nothing, because the next button is in the same place.
- A field with a limit shows how much was typed from 75% of it.

## What nobody knows

A cost or a position left empty is written out, as "Not given". It never looks like a zero or like a service that has no position. A missing position is orange (`missing`), and a known one is green (`ticket-service`).

## Confirming

Anything that deletes what was saved, or cannot be undone, asks first, in a dialog. The dialog says what will be lost, the button repeats the action, and focus starts on the way out, which is the last button.

There are two dialogs, because the web has two. The W3C keeps a role of its own, [`alertdialog`](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/), for a modal that interrupts and asks for an answer, so a screen reader can announce it differently. Radix follows the same split, and so do we:

|                 | `Dialog`                                             | `AlertDialog`             |
| --------------- | ---------------------------------------------------- | ------------------------- |
| For             | Content the person can leave, such as a password tip | An answer before going on |
| A click outside | Closes it                                            | Does nothing              |
| Focus starts on | The first control                                    | The way out               |

Underneath, Radix builds the second on the first. A ready-made confirmation, with its title and buttons, only becomes a component when a second screen asks the same way.

## Motion

Little and short, and only to answer what the person did. A dialog takes under 300 ms and a screen change 240 ms. The odometer rolls for up to 1.2 s when the app opens and after a new record. The lane dashes move once the answer lets the person drive on. A part of the blueprint is traced in 600 ms, the only movement that isn't of position, opacity or color.

All of it is CSS. [Motion](https://motion.dev) comes in, with an ADR, on the first screen that needs dragging, a list that rearranges itself, or a movement that changes course halfway. With its basic features it adds 41 KB to a page, measured with version 15.0.3.

With `prefers-reduced-motion`, or with `data-motion="off"` on the `html` element, nothing moves. The second one is for the "No animations" option in the app's settings. Every state must still make sense without movement.

## Before a pull request

Any pull request that changes the UI goes through the skill in `.claude/skills/ui-review`.

---
name: ui-review
description: Check a Retrovia screen against DESIGN.md and for the "AI-made" look. Use before opening or updating any pull request that changes what the web app looks like, including its copy.
---

# UI review

`DESIGN.md`, for the look, and `BRAND.md`, for the words, win over everything in this folder. The app is meant to look like Retrovia, not like a clean template.

## Steps

1. Read `DESIGN.md` and `BRAND.md`.
2. List the UI files in the diff and the screens they change.
3. Go through each file with [unslop-ui/rules.md](unslop-ui/rules.md), then each screen with [impeccable/craft-floor.md](impeccable/craft-floor.md). Check every text a person sees, in both languages, against `BRAND.md`. Fix what they catch.
4. Run the app and scan every changed page. Any finding fails the check:

   ```bash
   npx impeccable@4.13.22 detect http://localhost:3000/design
   ```

5. Open each changed page in a browser and look at it:
   - 360, 820 and 3440 px wide, in the light and the dark theme. Nothing overflows sideways.
   - With the keyboard only. Focus is always visible and never lost.
   - With long names, an error on a field and a request in progress.
   - With reduced motion on, `document.getAnimations()` is empty while dialogs open and buttons load.
6. Write in the pull request what was checked, what was fixed and what was kept on purpose. Say so when a step was skipped.

## Where DESIGN.md overrides the rules

- **U19, heavy weights.** Titles, amounts and the odometer use 800. Road signs are heavy.
- **U20, count-up numbers.** The odometer on the dashboard rolls when the app opens and after a new record. Nothing else counts up.
- **U21, arrows.** The sign keeps the arrow next to the name of the previous screen.
- **Motion in the craft floor.** Retrovia uses only transform, opacity and color. Blur, masks and shadows do not animate.

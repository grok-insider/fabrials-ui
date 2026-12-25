# Notes for 0.14: the crate for native apps

## Migration

`crates/fabrials-theme` is 0.2.0 and says what the web says: `src/tokens.rs` is written from `tokens.css`, so its colours, corners and times cannot fall behind again. An app that pins an older revision does not change. When it raises the revision:

- Corners are the web's: plates 4 px (they were 0), controls and menus 6 (4), dialogs 8 (4), tags 2 (3). `BAR` is 2; the web draws the track of a progress bar round, half its height, and an app does the same.
- In the light theme the plate and the well changed places: `surface` is grey (`#f4f4f4`) and `sunken` is white. A field is a white well in a grey plate.
- `border` has alpha now. Paint it over what it stands on; a colour mixed from it without its alpha comes out black or white.
- `raised` is still the fill of a row under the pointer and `active` that of a chosen one. What floats (a menu, a dialog, a dictation pill) has its own role, `overlay`, which is white in the light theme.
- `hover` and `press` are ink over whatever is below, at the web's strength, and `hold` is the step after them.
- New roles: `segment`, `control_border`, `control_border_strong`, `scrim`, and the filament, `light` (its body, its hot core and its cool tail: a light that runs goes third, first, second) with `light_ink` for words in it. New modules: `heights` (32, 40, 44) and `motion` (seconds).
- Gone: `stripe` (`ink.alpha(0.018)` is the same thing) and `radii::MARK_SIZE` (6). `type_scale` had no users: its labels were still the mono 11 px of 0.12.
- Pin a revision of the branch `native-theme`, which holds the crate and nothing else. A revision of `master` works too, and downloads the whole repository, 150 MB of it reference pictures.

## Requests

- Ditox uses `stripe` in `theme.rs:70`; it is the only app that does.

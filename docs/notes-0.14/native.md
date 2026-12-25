# Notes for 0.14: the crate for native apps

## Migration

`crates/fabrials-theme` is 0.2.0 and says what the web says: `src/tokens.rs` is written from `tokens.css`, so its colours, corners and times cannot fall behind again. An app that pins an older revision does not change. When it raises the revision:

- Corners are the web's: plates 4 px (they were 0), controls and menus 6 (4), dialogs 8 (4), tags 2 (3).
- `raised` is still the fill of a row under the pointer and `active` that of a chosen one. What floats (a menu, a dialog, a dictation pill) has its own role, `overlay`, which is white in the light theme.
- `hover` and `press` are ink over whatever is below, at the web's strength, and `hold` is the step after them.
- New roles: `segment`, `control_border`, `control_border_strong`, `scrim`, and the filament, `light` (three stops) with `light_ink` for words in it. New modules: `heights` (32, 40, 44) and `motion` (seconds).
- Gone: `stripe` (`ink.alpha(0.018)` is the same thing) and `radii::MARK_SIZE` (6). `type_scale` had no users: its labels were still the mono 11 px of 0.12.

## Requests

- Ditox uses `stripe` in `theme.rs:70`; it is the only app that does.

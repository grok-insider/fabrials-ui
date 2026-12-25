# Notes for 0.14: data and display

What changes for a product in the pieces that show data. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### Gone

- `ScrambleText`, `useScramble` and `scrambleFrame` are gone: render the text itself. `AgentThinking` and `ActivityDisclosure` still answer a new label, without code of yours: the words that are new fade in over 150 ms and the ones that were already there do not move. The class `fui-scramble-text` and the attribute `data-fui-scramble` go with them.

## Design

## Catalogue

- Docs routes that disappear: `/docs/scramble-text`.

## Skill

- `references/components.md`: delete the row of `ScrambleText`, `useScramble`.

## Third party

## Requests

## Tokens

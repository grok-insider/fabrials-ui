# Migrating to Fabrials UI 0.13

This is a breaking change. Upgrade `@fabrials/ui` and `@fabrials/ai-ui` together.
For a verified copy, migrate in the consumer repository and use the normal vendor tool.

## Product names

```diff
-<html className="dark" data-gem="ruby">
+<html className="dark">

-<ProductLockup product="Spanreed" gem="ruby" />
+<ProductLockup product="Spanreed" />
```

`ProductLockup` no longer inserts a default mark or leaves a gap for one. Pass
`mark={<img src="/logo.svg" alt="" width={20} height={20} />}` only when the
product already owns a logo. Remove icon columns, associated gaps, old favicons,
and overrides targeting the old markup. Verify icon-only navigation in its
collapsed state still has a visible action and accessible name.

Removed without aliases:

- `FabrialsGem`, `GemName`, `DitherGem`, `DitherGemProps`, `ProductLockupProps.gem`.
- `RadiantGlyph`, `RadiantGlyphProps`, `RadiantOrder`, `RadiantOrderMeta`,
  `RADIANT_ORDERS` and `RADIANT_ORDER_MAP`. Replace order lookup with the
  product's own name or an existing asset.
- `GEM_HEX`, `GemHexName`, `gemField`, `gemRamp` from `@fabrials/ui/dither`.
- `data-gem` selectors, `--gem`, `--gem-*` and Tailwind `--color-gem` utilities.
  Use the relevant status, chart or interaction role instead of another product
  colour. `--fui-light-1` through `-3` are independent theme tokens now.
- Catalogue routes `/docs/dither-gem` and `/docs/radiant-glyph`, and the `#orders`
  section. Link to `/docs/product-lockup` for names.

## Illustration, motion and contrast

`DitherScene` now paints a still image unless `reveal` is set. To retain a
deliberate entrance, pass `reveal={1200}`. Reduced motion still skips it.
`SeriesChart` now uses solid chart colours. For the previous ordered patterns
and line styles pass `texture="dither"`. `GenerationFrame` keeps image and
video backgrounds plain while working; specify `effect="ripple"` for the old
field. `refine`, `scan` and document progress remain available. Late images
(`Image`, `FileThumb`, `GenerationFrame` and `[data-fui-reveal="in"]`) fade in
for 100 ms instead of using a pixel mask. Cached images appear immediately.
The dark control edge is lighter and neutral interactive badges use full ink.
Review host overrides and snapshots in both themes.

For new pages, see [Layout and composition](../DESIGN.md#layout-and-composition).
Existing pages can adopt the new guidance independently of the package upgrade.

# Notes for 0.14: what the packages publish

What each package exports, and from where. Folded into `docs/migration-0.14.md`, `DESIGN.md`, `docs/registry.md` and the skill when the release is made.

## Migration

An index publishes what a product writes in its own code: components, hooks, the few helpers a product calls, and the types of all of them. What only our own modules and tests used is private now. No product imported any of what follows, unless a line says so.

### What left the index of `@fabrials/ui`

| Export | Instead |
| --- | --- |
| `SPEEDS`, `stepSpeed`, `bufferedEnd`, `keyAction`, `mayAnimate`, `playbackProblem`, `preloadTargets`, `galleryLayout`, `GalleryLayout`, `PlayerAction` | `VideoPlayer`, `AudioPlayer`, `AnimatedImage`, `MediaGrid` and `ImageViewer` decide it inside |
| `clamp`, `zoomLimit`, `ZOOM_STEP`, `focusOf`, `scrollToKeep`, `panDelta`, `isDrag`, `DRAG_SLOP`, `swipeStep`, `SWIPE_DISTANCE`, `dragAxis`, `AXIS_SLOP`, `dragDown`, `closesOnRelease`, `CLOSE_DISTANCE`, `FLICK_SPEED`, `FLICK_DISTANCE`, `isDoubleTap`, `DOUBLE_TAP_TIME`, `DOUBLE_TAP_DISTANCE` | `ImageViewer` and `ZoomPan` |
| `formatClock(seconds)` | `formatDuration(seconds * 1000)`. The note of the formatters gave it until 0.15 |

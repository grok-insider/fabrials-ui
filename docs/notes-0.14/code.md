# Notes for 0.14: code, and the answers and steps kit

## Migration

### Exports that left

- **`backspaceAtCaretWithoutSegmenter`** existed for its test. `backspaceAtCaret` does the same work in an engine without `Intl.Segmenter`.

# Notes for 0.14: ui.fabrials.com

What changes on the site and in the addresses it publishes. No package changes here. What a maintainer has to know is in `apps/site/AGENTS.md`.

## Migration

### Addresses

- `/playground` is one page per scenario: `/playground/agent-workbench`, `/settings`, `/comparison`, `/explorer`, `/reservation`, `/console`, `/travel`, `/support`, `/onboarding`. The old `/playground#travel` still finds its page.
- Ten pages of the documentation go with their components. The old address leads for good to the page that does the work now:

  | Was | Leads to |
  | --- | --- |
  | `/docs/app-header` | `/docs/workspace-shell` |
  | `/docs/nav-switcher`, `/docs/status-popover` | `/docs/popover` |
  | `/docs/readout` | `/docs/number-ticker` |
  | `/docs/scramble-text` | `/docs/shimmer-text` |
  | `/docs/source-tally` | `/docs/activity-disclosure` |
  | `/docs/moon-phase`, `/docs/starfield` | `/docs/dither-canvas` |
  | `/docs/files`, `/docs/repo-info` | `/components`, because nothing takes their place |

- `/api/github` and `/api/search` are gone. The site used the first for its own star count and the second for its own search, which happens in the browser over `/search.json`.

### The site's own code

- `fumadocs-ui`, `fumadocs-core` and `next-themes` are gone. The theme is `ThemeProvider` and `themeInitScript` of `@fabrials/ui`, under the same storage key, so nobody loses their choice. The search is a `CommandDialog`.
- `apps/site/components/ui` and `apps/site/components.json` are gone: they were a second copy of `registry/shims`, which only a test read. `DemoVideo` too: the film stood on no page. What makes the film stays in `apps/site/video`, because the guided demo reads its captions, its timing and its soundtrack.
- The guide "Installation" starts with npm, and says that chat, agents and accounts are `@fabrials/ai-ui`. "Server connector", the guide, is called "Run the connector"; `/docs/speech` is "Speech", and `/docs/sidebar-account` is "Sidebar account".

## Design

- Components: the lists of this chapter still have the old groups (Collections, Answers and steps, Docs pieces, Brand and chrome, Patterns, Foundations). The catalogue has fifteen, under Skill below, and a reader who knows one of the three finds a piece in the others when the words are the same.
- Nothing else: no sentence of `DESIGN.md` stops being true.

## Catalogue

- Fifteen groups in place of eleven: `uiGroups` of `lib/ui-catalog.ts` has them in the order the lists show them, each with a sentence. The index opens with the controls, and a group is in alphabetical order in the index and in the list.
- What a component is for is one sentence of a hundred characters at most, and a test holds it. Fifty were longer, lists of parts most of them; a fact that stood only there (the frozen panes of a `Spreadsheet`, the table a screen reader has of a chart) is in the note of the page.
- `lib/also-called.ts` has what people call a piece elsewhere (login, slideshow, stepper, snackbar), for the search. A new word goes there only when the page does not say it.
- A miniature is the piece itself at rest. Those that were drawn by hand had kept the look of an earlier release.
- An example that moves by itself lasts five seconds at most, ends in the state it is about, and has a key that plays it again (WCAG 2.2.2). What moves for as long as it is there is only a mark of work in progress, where that is the subject of the example.
- The table of props gives its first column the width of its names, which turn only after a dot or a bracket, and draws what stands between backticks as code.

## Skill

- `references/components.md`: its sections have the old groups. Those of the catalogue, with what is in each:

  - **Controls** (a press does something at once): Button, Button group, Filter chip, Icon button, Inline confirm, Theme switcher, Toggle, Toggle group, Toolbar.
  - **Forms** (what a person fills in or chooses): Calendar, Checkbox, Choice group, Combobox, Date picker, Drop overlay, Dropzone, Editable text, Field, Field parts, Field set, File input, Input, Input group, Label, Multi-select, Native radio group, Native select, Number field, On-screen keyboard, One-time code, Password input, Radio group, Search input, Select, Slider, Switch, Textarea.
  - **Overlays** (what opens over the page): Alert dialog, Confirm dialog, Context menu, Dialog, Drawer, Dropdown menu, Hover card, Popover, Sheet, Tooltip.
  - **Navigation** (ways to another page, another view or a command): Breadcrumb, Command, Command launcher, Nav tabs, Navigation menu, Pagination, Sidebar, Sidebar account, Site header, Tabs.
  - **Lists and tables** (records to scan, to choose from and to act on): Bulk actions, Collection toolbar, Description list, Item, List box, Recency groups, Spreadsheet, Table, Timeline, Virtual list.
  - **Numbers and charts** (figures, dates and series): Activity strip, Chart legend, Countdown, File size, Local time, Meter, Number ticker, Relative time, Series chart, Sparkline, Stat.
  - **Status** (what is going on and what went wrong): Alert, Badge, Loading, Progress, Shimmer text, Skeleton, Spinner, State page, State panel, Status dot, Toaster.
  - **Layout** (the frame of a page and its parts): Accordion, Action bar, Auth layout, Card, Collapsible, Disclosure, Page header, Resizable panes, Reveal card, Scroll area, Section header, Separator, Settings section, Side panel, Workspace shell.
  - **Media** (pictures, video and sound): Animated image, Audio player, Avatar, Avatar group, Carousel, Clip button, File thumbnail, Image, Image viewer, Live pill, Media grid, Recorder panel, Step controls, Video player, Zoom and pan.
  - **Text and code** (words that need care inside a line, and code): Code panel, Code tabs, Foreign text, Kbd, Marked text, Package install, Snippet, Truncated text.
  - **Chat**: Attachments, Attachments in a composer, Callouts, Chat composer, Chat message, Citations and sources, Code block and markdown, Composer select and menu, Conversation, Editable message, Follow-ups, Markdown helpers, Read aloud, Suggestion card, Voice input.
  - **Agents**: Activity disclosure, Agent thinking, Context meter, Generation frame, Task list, Tool call, Working light.
  - **Providers and accounts**: API key form, Consumption view, Hosted migration, Private history, Provider card, Provider icon, Routing policy and explanation, Synchronized accounts.
  - **Artwork** (drawings for a cover, a print or an empty page): Corner marks, Dither band, Dither canvas, Dither scene, Grid guides, Product lockup.
  - **Helpers** (hooks, providers and tokens): Announcer, Direction, Element size, Error boundary, Export, Keyboard shortcuts, Labels and locale, Motion and time, Overlay tokens, Resolved tokens, Speech, Theme provider.

- `references/layout.md` › Documentation, two more points:
  - "**A block of code says something or nothing.** A head only when it has a name to give (a file, a terminal); without one, the block is its code and the key that copies it."
  - "**A long index is drawn by the server** and handed to the browser a piece at a time, as the reader comes near it (`components/when-near.tsx`)."

## Shared documents

`apps/site/components/ui` is still named in three places: the list of generated files in `AGENTS.md` › Rules, the row of the shims in `docs/registry.md` › Entries, and the last sentence of `docs/registry.md` › Shims, which goes.

## Third party

Nothing to add or remove.

## Requests

What the site would take from others:

- **The validator of the blocks comes with the page.** `registry/mcp/schema.ts` imports Ajv at the top, `registry/webmcp/store.ts` imports it, and so does every page with one tool: 41 KB gzip on 19 of the 20 pages of the blocks, on seven of the nine scenarios, and in every product that takes a tool or a form of them. Both callers are in async code already, so `validateArguments` can fetch it the first time there is something to check.
- **`StatGroup` at a browser zoom of 50 %.** The hairlines it hides at `-1px` (`packages/ui/src/styles/chart.css`) are drawn on the edge of the plate.

## Tokens

None to add or to remove.

## What it costs now

JavaScript named in the HTML of a page, KB gzip: 0.13 with today's dependencies, after the first part of this work, and now. 39 KB of each figure are the polyfills of Next for browsers without modules, which a current browser does not fetch.

| Page | 0.13 | First part | Now |
| --- | ---: | ---: | ---: |
| `/` | 624 | 383 | 383 |
| `/components` | 494 | 413 | 256 |
| `/docs/button` | 1,005 | 754 | 306 |
| `/docs/chat-composer` | 1,005 | 754 | 294 |
| `/docs/installation` | 1,005 | 754 | 281 |
| a scenario of the playground | 1,149 | 303 to 351 | 294 to 350 |

The middle one of the 205 pages of the documentation names 321. Over 360 are the 28 of Forms (363 to 398: a group is one file, and this one has the calendar, the combobox and the number field) and the 19 of the blocks (370, with the validator). The index is 404 KB of HTML, 67 gzip, because the server draws its miniatures.

A link is fetched when somebody is about to follow it, not when it scrolls into view, so a page that nobody touches asks for nothing more. A page at rest asks for no frame. The style sheet went from 88 to 67 KB.

# Notes for 0.14: ui.fabrials.com

Nothing here changes a package, but links into the playground did move.

## Migration

- `/playground` is one page per scenario: `/playground/agent-workbench`, `/instrument-lab`, `/comparison`, `/explorer`, `/reservation`, `/console`, `/travel`, `/support`, `/onboarding`. The old `/playground#travel` still finds its page.
- `/api/github` is gone. The site used it for its own star count.
- The site no longer uses `fumadocs-ui`, `fumadocs-core` or `next-themes`. The theme is `ThemeProvider` and `themeInitScript` from `@fabrials/ui`, under the same storage key, so nobody loses their choice. The search is `CommandDialog` over an index the browser asks for once (`/search.json`), and `/api/search` is gone.

- `comparison` of the registry heads each column with an `h3` (it was an `h4`), and `date-range` puts its two fields and its key on several lines where there is no room for one.
- The guide "Installation" starts with npm, and says that chat, agents and accounts are `@fabrials/ai-ui`. "Server connector", the guide, is called "Run the connector"; `/docs/speech` is "Speech".

## What it costs now

JavaScript named in the HTML of a page, gzip, before and after (0.13 with today's dependencies, then this):

| Page | Before | After |
| --- | ---: | ---: |
| any page, at least | 355 KB | 243 KB |
| `/` | 624 | 518 |
| `/components` | 494 | 365 |
| `/docs/button` | 1,005 | 886 |
| a scenario of the playground | 1,149 | 317 to 479 |

The stylesheet went from 88 to 75 KB. A link is fetched when somebody is about to follow it, not when it scrolls into view: a page that nobody touches asks for nothing more (it was 47 to 617 KB of scripts). A page at rest asks for no frame.

The documentation pages still load every demo of every component; that is the next step.

"use client";

// The ways of using what 0.12 added to the overlays and the media: the new parts of the combobox, the close key of a
// popover, a viewer wired for a whole page, and a gallery. Packages only, synthetic data, nothing running by itself.
import { CircleAlert } from "lucide-react";
import {
  Button,
  Checkbox,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  ImageViewerGroup,
  ImageViewerProvider,
  Label,
  MediaGrid,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  ZoomableImage,
  useImageViewer,
  type MediaGridItem,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const background = {
  display: "grid",
  gap: "var(--fui-space-3)",
  inlineSize: "min(100%, 28rem)",
} as const;

/* ---------------------------------------------------------------- popover */

export const popoverExamples: ExampleSet = {
  examples: [
    {
      id: "status",
      title: "A status behind an icon",
      description:
        "In a header or a toolbar, a state that takes a sentence and one thing to do about it. The button has the whole status as its name, because a screen reader sees no icon, and the icon has the ink of the state.",
      code: `<Popover>
  <PopoverTrigger
    aria-label="Permissions: some actions are not available"
    render={<Button variant="ghost" size="icon" />}
  >
    <CircleAlert aria-hidden style={{ color: "var(--fui-warning-ink)" }} />
  </PopoverTrigger>
  <PopoverContent align="start">
    <PopoverHeader>
      <PopoverTitle>Permissions</PopoverTitle>
      <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
    </PopoverHeader>
    <Button variant="outline" size="sm">Ask for access</Button>
  </PopoverContent>
</Popover>`,
      render: () => (
        <Popover>
          <PopoverTrigger aria-label="Permissions: some actions are not available" render={<Button variant="ghost" size="icon" />}>
            <CircleAlert aria-hidden style={{ color: "var(--fui-warning-ink)" }} />
          </PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Permissions</PopoverTitle>
              <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
            </PopoverHeader>
            <Button variant="outline" size="sm">
              Ask for access
            </Button>
          </PopoverContent>
        </Popover>
      ),
    },
    {
      id: "close",
      title: "A panel with an X",
      description:
        "For a panel that stays open while a person tries what is in it. `PopoverClose` is the X of a dialog and stays in the corner while the panel scrolls. Put it last in `PopoverContent`, so that the focus lands on the content first. A `PopoverHeader` leaves it room.",
      code: `<Popover>
  <PopoverTrigger render={<Button variant="outline" />}>Columns</PopoverTrigger>
  <PopoverContent align="start">
    <PopoverHeader>
      <PopoverTitle>Columns</PopoverTitle>
    </PopoverHeader>
    {columns.map((column) => (
      <Label key={column} className="fui-choice">
        <Checkbox defaultChecked /> {column}
      </Label>
    ))}
    <PopoverClose />
  </PopoverContent>
</Popover>`,
      render: () => (
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Columns</PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Columns</PopoverTitle>
            </PopoverHeader>
            {["Owner", "Size", "Last change"].map((column) => (
              <Label className="fui-choice" key={column}>
                <Checkbox defaultChecked /> {column}
              </Label>
            ))}
            <PopoverClose />
          </PopoverContent>
        </Popover>
      ),
    },
    {
      id: "room",
      title: "Never taller than the room it has",
      description:
        "A panel has the room there is between its button and the edge of the window, and scrolls inside it. This one has twelve rows: make the window short to see it.",
      code: `<Popover>
  <PopoverTrigger render={<Button variant="outline" />}>Folders</PopoverTrigger>
  <PopoverContent align="start">
    <PopoverHeader>
      <PopoverTitle>Folders to keep in step</PopoverTitle>
    </PopoverHeader>
    {folders.map((folder) => (
      <Label key={folder} className="fui-choice">
        <Checkbox /> {folder}
      </Label>
    ))}
    <PopoverClose />
  </PopoverContent>
</Popover>`,
      render: () => (
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Folders</PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Folders to keep in step</PopoverTitle>
            </PopoverHeader>
            {["Inbox", "Starred", "Receipts", "Travel", "House", "School", "Harbour", "Suppliers", "Insurance", "Taxes", "Recipes", "Archive"].map((folder) => (
              <Label className="fui-choice" key={folder}>
                <Checkbox defaultChecked={folder === "Inbox"} /> {folder}
              </Label>
            ))}
            <PopoverClose />
          </PopoverContent>
        </Popover>
      ),
    },
  ],
};

/* ---------------------------------------------------------------- hover card */

export const hoverCardExamples: ExampleSet = {
  examples: [
    {
      id: "preview",
      title: "What is behind a link",
      description:
        "`HoverCardTrigger` is the link itself: it opens the card on hover and on keyboard focus, and it still leads to its page. The focus stays on it, so the card holds nothing that the page does not. A short text with nothing to press in it is also what a screen reader says after the link.",
      code: `<HoverCard>
  <HoverCardTrigger className="fui-link" href="/workspaces/north">North workspace</HoverCardTrigger>
  <HoverCardContent align="start">
    <strong>North workspace</strong>
    <span className="fui-description">Three people and nine keys. Last used on 18 December.</span>
  </HoverCardContent>
</HoverCard>`,
      render: () => (
        <HoverCard>
          <HoverCardTrigger className="fui-link" href="#north">
            North workspace
          </HoverCardTrigger>
          <HoverCardContent align="start">
            <strong>North workspace</strong>
            <span className="fui-description">Three people and nine keys. Last used on 18 December.</span>
          </HoverCardContent>
        </HoverCard>
      ),
    },
  ],
};

/* ---------------------------------------------------------------- combobox */

const WORKSPACES = ["North", "South", "East", "West", "Harbour", "Orchard"];
const OWNERS = [
  { group: "Design", items: ["Ada Rivera", "Bea Sol"] },
  { group: "Engineering", items: ["Cai Ito", "Dana Reyes"] },
];
const TAGS = ["Reading", "Speaking", "Writing", "Listening"];

export const comboboxExamples: ExampleSet = {
  examples: [
    {
      id: "single",
      title: "One value",
      description:
        "`Combobox` is the root and `ComboboxInput`, `ComboboxContent` and `ComboboxList` are the field, the portal and the options. `ComboboxEmpty` is the sentence for no matches, and it stays mounted so it is read when it appears. Inside a `Field` the input is named by its label.",
      code: `<Combobox items={WORKSPACES}>
  <ComboboxInput aria-label="Workspace" placeholder="Choose a workspace" showClear />
  <ComboboxContent>
    <ComboboxEmpty>No workspace matches.</ComboboxEmpty>
    <ComboboxList>
      {(item: string) => (
        <ComboboxItem key={item} value={item}>
          {item}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`,
      render: () => (
        <div style={{ width: "min(100%, 20rem)" }}>
          <Combobox items={WORKSPACES}>
            <ComboboxInput aria-label="Workspace" placeholder="Choose a workspace" showClear />
            <ComboboxContent>
              <ComboboxEmpty>No workspace matches.</ComboboxEmpty>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      ),
      align: "start",
    },
    {
      id: "multiple",
      title: "Several values, as chips",
      description:
        "With `multiple`, choosing a row ticks it and keeps the list open. `ComboboxChips` is both the field and the anchor of the list, with the key that opens it at the end of its first line (`showTrigger={false}` leaves it out). `ComboboxValue` takes a function of the values, which draws a `ComboboxChip` for each: a chip carries the key that removes it, and `removeLabel` names it.",
      code: `<Combobox items={TAGS} multiple defaultValue={["Reading"]}>
  <ComboboxChips>
    <ComboboxValue>
      {(skills: string[]) =>
        skills.map((skill) => (
          <ComboboxChip key={skill} removeLabel={\`Remove \${skill}\`}>{skill}</ComboboxChip>
        ))
      }
    </ComboboxValue>
    <ComboboxChipsInput placeholder="Add a skill" aria-label="Skills" />
  </ComboboxChips>
  <ComboboxContent>
    <ComboboxList>
      {(item: string) => (
        <ComboboxItem key={item} value={item}>
          {item}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`,
      render: () => (
        <div style={{ width: "min(100%, 22rem)" }}>
          <Combobox defaultValue={["Reading"]} items={TAGS} multiple>
            <ComboboxChips>
              <ComboboxValue>
                {(skills: string[]) =>
                  skills.map((skill) => (
                    <ComboboxChip key={skill} removeLabel={`Remove ${skill}`}>
                      {skill}
                    </ComboboxChip>
                  ))
                }
              </ComboboxValue>
              <ComboboxChipsInput aria-label="Skills" placeholder="Add a skill" />
            </ComboboxChips>
            <ComboboxContent>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      ),
      align: "start",
    },
    {
      id: "grouped",
      title: "A grouped list, and an empty one",
      description:
        "With grouped items, `ComboboxGroup` holds a `ComboboxLabel` and a `ComboboxCollection` of rows. The empty sentence is a polite region that is there before the first keystroke, so type something that matches nothing to hear it read.",
      code: `<Combobox items={OWNERS}>
  <ComboboxInput aria-label="Person" placeholder="Find a person" />
  <ComboboxContent>
    <ComboboxEmpty>No one matches.</ComboboxEmpty>
    <ComboboxList>
      {(group: OwnerGroup) => (
        <ComboboxGroup key={group.group} items={group.items}>
          <ComboboxLabel>{group.group}</ComboboxLabel>
          <ComboboxCollection>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxCollection>
        </ComboboxGroup>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`,
      render: () => (
        <div style={{ width: "min(100%, 20rem)" }}>
          <Combobox items={OWNERS}>
            <ComboboxInput aria-label="Person" placeholder="Find a person" />
            <ComboboxContent>
              <ComboboxEmpty>No one matches.</ComboboxEmpty>
              <ComboboxList>
                {(group: { group: string; items: string[] }) => (
                  <ComboboxGroup items={group.items} key={group.group}>
                    <ComboboxLabel>{group.group}</ComboboxLabel>
                    <ComboboxCollection>
                      {(item: string) => (
                        <ComboboxItem key={item} value={item}>
                          {item}
                        </ComboboxItem>
                      )}
                    </ComboboxCollection>
                  </ComboboxGroup>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      ),
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- the viewer and the gallery */

function tile(hue: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="${hue}"/><circle cx="240" cy="60" r="34" fill="#ffffff" fill-opacity="0.35"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const HARBOUR: MediaGridItem[] = [
  { src: tile("#2459b3"), alt: "The harbour at dawn" },
  {
    src: tile("#2f6f63"),
    alt: "A moored boat",
    caption: "Moored at the north quay",
  },
  { src: tile("#7a6a3a"), alt: "Rope on the pier" },
  { src: tile("#5a4a72"), alt: "The lighthouse", caption: "Lighthouse, 06:10" },
  { src: tile("#3d4a5c"), alt: "Gulls over the water" },
  { src: tile("#8a5a3a"), alt: "The market street" },
];

function OpenFromButton() {
  const viewer = useImageViewer();
  return (
    <Button disabled={!viewer} onClick={() => viewer?.open(HARBOUR, 2)} size="sm" variant="outline">
      Open the third picture
    </Button>
  );
}

export const imageViewerExamples: ExampleSet = {
  examples: [
    {
      id: "provider",
      title: "One viewer for the page",
      description:
        "`ImageViewerProvider` renders one viewer for everything below it and `useImageViewer` opens it from anywhere: `open(items, index)`. It is `null` outside a provider, so a piece can leave its control out instead of drawing one that does nothing.",
      code: `<ImageViewerProvider label="Photos">
  <ImageViewerGroup name="harbour">
    {photos.map((photo) => (
      <ZoomableImage key={photo.src} src={photo.src} alt={photo.alt} ratio="4 / 3" />
    ))}
  </ImageViewerGroup>
  <OpenFromButton />
</ImageViewerProvider>`,
      render: () => (
        <ImageViewerProvider label="Photos">
          <div style={{ ...background, inlineSize: "min(100%, 34rem)" }}>
            <ImageViewerGroup name="harbour">
              <div
                style={{
                  display: "grid",
                  gap: "var(--fui-space-2)",
                  gridTemplateColumns: "repeat(3, 1fr)",
                }}
              >
                {HARBOUR.slice(0, 3).map((photo) => (
                  <ZoomableImage alt={photo.alt} key={photo.src} ratio="4 / 3" src={photo.src} />
                ))}
              </div>
            </ImageViewerGroup>
            <OpenFromButton />
          </div>
        </ImageViewerProvider>
      ),
      align: "start",
    },
    {
      id: "gallery",
      title: "A gallery, its captions and its credits",
      description:
        '`ImageViewerGroup` makes the pictures of one message page into each other, and each `ZoomableImage` takes the credit and the download name the viewer shows. A tap of a finger on a fitted picture drags it down to close; with `zoomOn="double"` one tap shows and hides the bars, as a phone gallery does.',
      code: `<ImageViewerProvider compact dragToClose>
  <ImageViewerGroup name="market">
    {photos.map((photo) => (
      <ZoomableImage
        key={photo.src}
        src={photo.src}
        full={photo.full}
        alt={photo.alt}
        credit="Ada Rivera"
        sourceUrl="https://example.com/market"
        downloadName={\`harbour-\${photo.id}.png\`}
      />
    ))}
  </ImageViewerGroup>
</ImageViewerProvider>`,
      render: () => (
        <ImageViewerProvider compact dragToClose label="Harbour">
          <div style={{ inlineSize: "min(100%, 34rem)" }}>
            <ImageViewerGroup name="market">
              <MediaGrid items={HARBOUR.slice(0, 5)} layout="gallery" openWith="viewer" />
            </ImageViewerGroup>
          </div>
        </ImageViewerProvider>
      ),
      align: "start",
    },
  ],
};

export const mediaGridExamples: ExampleSet = {
  examples: [
    {
      id: "gallery",
      title: "Up to eight, with a lead tile",
      description:
        '`layout="gallery"` draws up to eight tiles: one, two or three in a row; four as two by two; five around a large lead one; six as three by two; seven and eight in four columns. Under 30rem of its own width it uses two columns.',
      code: `<MediaGrid items={photos} layout="gallery" caption="Photos of the harbour" />`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 34rem)" }}>
          <MediaGrid caption="Photos of the harbour" items={HARBOUR} layout="gallery" />
        </div>
      ),
      align: "start",
    },
    {
      id: "captions",
      title: "Captions, a footer and broken tiles",
      description:
        "A tile's `caption` sits over its foot, on a scrim, under the pointer and on keyboard focus and always on a touch screen; `footer` is the figcaption under the grid. `hideBroken` takes a picture that failed out of the grid, the count and the viewer's set instead of leaving a hole, and `empty` is what is left when every tile failed.",
      code: `<ImageViewerProvider compact label="Harbour">
  <MediaGrid
    items={photos}
    layout="gallery"
    caption="Photos of the harbour"
    footer="Photographed on 4 November."
    hideBroken
    openWith="viewer"
  />
</ImageViewerProvider>`,
      render: () => (
        <ImageViewerProvider compact label="Harbour">
          <div style={{ inlineSize: "min(100%, 34rem)" }}>
            <MediaGrid
              caption="Photos of the harbour"
              footer="Photographed on 4 November."
              hideBroken
              items={HARBOUR.slice(0, 5)}
              layout="gallery"
              openWith="viewer"
            />
          </div>
        </ImageViewerProvider>
      ),
      align: "start",
    },
  ],
};

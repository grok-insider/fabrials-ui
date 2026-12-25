"use client";

// A counter under a field, a field written part by part, one pressed key, a title renamed in place, a keyboard for another
// script, and the keys of a carousel. Packages only and fixed data.
import { useRef, useState } from "react";
import {
  Button,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  EditableText,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldSeparator,
  FieldTitle,
  Input,
  NativeSelect,
  OnScreenKeyboard,
  Textarea,
  Toggle,
  useField,
  useOnScreenKeyboard,
  type OnScreenKey,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const column = {
  display: "grid",
  gap: "var(--fui-space-4)",
  inlineSize: "min(100%, 24rem)",
} as const;
const row = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--fui-space-2)",
} as const;
const muted = { margin: 0, color: "var(--muted-foreground)" } as const;

/* ---------------------------------------------------------------- a count under a field */

export const inputExamples: ExampleSet = {
  examples: [
    {
      id: "sizes",
      title: "Three sizes, one row",
      description:
        "`size` is `sm` (32 px), `default` (40 px) or `lg` (44 px), and every field, trigger and button takes the same words, so a row of them is equally tall and its words share a baseline. The fields take the room that the button leaves. A number is still the browser's own `size`, how many characters wide the field is.",
      code: `<div className="flex gap-2">
  <Input size="sm" placeholder="Name" aria-label="Name" />
  <NativeSelect size="sm" aria-label="Region">…</NativeSelect>
  <Button size="sm">Add</Button>
</div>`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "min(100%, 28rem)" }}>
          {(["sm", "default", "lg"] as const).map((size) => (
            <div key={size} style={{ display: "flex", gap: "var(--fui-space-2)" }}>
              <Input aria-label={`Name, ${size}`} placeholder="Name" size={size} />
              <NativeSelect aria-label={`Region, ${size}`} size={size}>
                <option>Frankfurt</option>
                <option>Helsinki</option>
              </NativeSelect>
              <Button size={size}>Add</Button>
            </div>
          ))}
        </div>
      ),
      align: "start",
    },
    {
      id: "count",
      title: "How much is left, without cutting it",
      description:
        "`count={{ max }}` puts a counter under the field, and the field names it with `aria-describedby`. A soft limit (the default) never truncates: past it the counter turns to the danger ink and says how far, and a polite region reads the crossing once.",
      code: `<Input aria-label="Display name" count={{ max: 12 }} defaultValue="Ada Rivera" />
<Input aria-label="Room code" count={{ max: 6, soft: false }} placeholder="ABC123" />`,
      render: () => (
        <div style={column}>
          <Input aria-label="Display name" count={{ max: 12 }} defaultValue="Ada Rivera" />
          <Input aria-label="Room code" count={{ max: 6, soft: false }} placeholder="ABC123" />
        </div>
      ),
      align: "start",
    },
    {
      id: "bare",
      title: "Just the number",
      description:
        "`count={true}` shows how much the field holds and nothing else, which is what a search field with a limit of a server's own needs. `unit` counts words or graphemes with `Intl.Segmenter`, and then the limit is the host's to enforce.",
      code: `<Input aria-label="Search" count />
<Input aria-label="Label" count={{ max: 40, unit: "graphemes" }} />`,
      render: () => (
        <div style={column}>
          <Input aria-label="Search" count defaultValue="harbour" />
          <Input aria-label="Label" count={{ max: 40, unit: "graphemes" }} defaultValue="Harbour — 港" />
        </div>
      ),
      align: "start",
    },
  ],
};

export const textareaExamples: ExampleSet = {
  examples: [
    {
      id: "count",
      title: "A limit in words",
      description:
        "The same counter as `Input`'s, which suits a field people write in. A limit in words counts the words a reader sees (a Chinese sentence is many words, a joined emoji is one grapheme), and a soft one only says how far past the line the text is.",
      code: `<Textarea
  aria-label="Note"
  count={{ max: 20, unit: "words" }}
  defaultValue="The harbour opens at six. Bring a warm coat: the wind comes off the water all morning."
  rows={3}
/>`,
      render: () => (
        <div style={column}>
          <Textarea
            aria-label="Note"
            count={{ max: 20, unit: "words" }}
            defaultValue="The harbour opens at six. Bring a warm coat: the wind comes off the water all morning."
            rows={3}
          />
        </div>
      ),
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- a field, piece by piece */

function OwnControl() {
  const field = useField();
  return (
    <output aria-describedby={field.describedBy} aria-labelledby={field.labelId} style={muted}>
      chat, models
    </output>
  );
}

export const fieldPartsExamples: ExampleSet = {
  examples: [
    {
      id: "parts",
      title: "The parts, around other things",
      description:
        "When something has to stand between them, `FieldLabel`, `FieldContent`, `FieldDescription` and `FieldError` are the same field one piece at a time. They find each other: the control is named by the label and described by the parts that are there, with no id written by hand.",
      code: `<Field required>
  <FieldLabel>Key name</FieldLabel>
  <FieldDescription>Shown in the panel.</FieldDescription>
  <FieldContent>
    <Input />
    <Button size="sm" variant="outline">Suggest one</Button>
  </FieldContent>
</Field>`,
      render: () => (
        <div style={column}>
          <Field required>
            <FieldLabel>Key name</FieldLabel>
            <FieldDescription>Shown in the panel and in every request&apos;s usage.</FieldDescription>
            <FieldContent>
              <Input defaultValue="Harbour" />
              <div>
                <Button size="sm" variant="outline">
                  Suggest one
                </Button>
              </div>
            </FieldContent>
          </Field>
        </div>
      ),
      align: "start",
    },
    {
      id: "titles",
      title: "A title, a rule, an optional field",
      description:
        "`FieldTitle` names a group whose fields have their own labels, and `FieldSeparator` is a rule that can hold a word. `optional` writes the word after the label.",
      code: `<FieldTitle>Delivery</FieldTitle>
<Field label="Street" required><Input /></Field>
<FieldSeparator>or</FieldSeparator>
<Field label="Collection point" optional><Input /></Field>`,
      render: () => (
        <div style={column}>
          <FieldTitle>Delivery</FieldTitle>
          <Field label="Street" required>
            <Input defaultValue="12 North Quay" />
          </Field>
          <FieldSeparator>or</FieldSeparator>
          <Field label="Collection point" optional>
            <Input />
          </Field>
        </div>
      ),
      align: "start",
    },
    {
      id: "error",
      title: "An error is read at once",
      description: '`FieldError` is a `role="alert"` of its own: it is read when it appears, and while it is there the control in the field is invalid and described by it.',
      code: `<Field>
  <FieldLabel>Alias</FieldLabel>
  <Input />
  {taken ? <FieldError>A key with this name already exists.</FieldError> : null}
</Field>`,
      render: () => (
        <div style={column}>
          <Field>
            <FieldLabel>Alias</FieldLabel>
            <Input defaultValue="harbour" />
            <FieldError>A key with this name already exists.</FieldError>
          </Field>
        </div>
      ),
      align: "start",
    },
    {
      id: "own",
      title: "What the field says, for a piece of your own",
      description:
        "`useField()` returns the ids of the parts, `describedBy` for those that are there, and whether the field is `invalid`, `required` or `disabled`. The library's controls read it by themselves.",
      code: `function Scopes() {
  const field = useField();
  return <output aria-labelledby={field.labelId} aria-describedby={field.describedBy}>chat, models</output>;
}`,
      render: () => (
        <div style={column}>
          <Field description="Set by the plan of the account." label="Scopes">
            <OwnControl />
          </Field>
        </div>
      ),
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- one key that stays on */

function BookmarkToggle() {
  const [saved, setSaved] = useState(false);
  return (
    <div style={row}>
      <Toggle onPressedChange={setSaved} pressed={saved}>
        Bookmark
      </Toggle>
      <span style={muted}>{saved ? "Bookmarked." : "Not bookmarked."}</span>
    </div>
  );
}

export const toggleExamples: ExampleSet = {
  examples: [
    {
      id: "pressed",
      title: "A mode, on or off",
      description:
        "`Toggle` is one key that stays on. `pressed` and `onPressedChange` hold it when the host does; Base UI adds `data-pressed` beside `aria-pressed`, so a host can style the state either way.",
      code: `const [saved, setSaved] = useState(false);

<Toggle pressed={saved} onPressedChange={setSaved}>
  Bookmark
</Toggle>`,
      render: () => <BookmarkToggle />,
      align: "start",
    },
    {
      id: "looks",
      title: "Three looks and three sizes",
      description:
        "`variant` is `default` (a neutral fill), `outline` (only its hairline) or `plain` (no look of its own, for a mode inside something else). `size` is `sm` (32 px), `default` (40 px) or `lg` (44 px), as tall as the button beside it. Pressed is one look for both: the strongest fill, in full ink.",
      code: `<Toggle pressed size="sm">Small</Toggle>
<Toggle pressed>Default</Toggle>
<Toggle pressed size="lg">Large</Toggle>
<Toggle size="sm" variant="outline">Off</Toggle>
<Toggle pressed variant="plain" className="…">Plain</Toggle>`,
      render: () => (
        <div style={row}>
          <Toggle pressed size="sm">
            Small
          </Toggle>
          <Toggle pressed>Default</Toggle>
          <Toggle pressed size="lg">
            Large
          </Toggle>
          <Toggle size="sm" variant="outline">
            Off
          </Toggle>
          <Toggle pressed variant="plain">
            <span
              style={{
                fontFamily: "var(--fui-font-label)",
                fontSize: "var(--fui-text-label)",
              }}
            >
              Plain
            </span>
          </Toggle>
        </div>
      ),
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- a title renamed in place */

function RenameTitle() {
  const [title, setTitle] = useState("Harbour notes");
  return (
    <EditableText
      label="Rename chat"
      onCommit={(next) => {
        setTitle(next);
      }}
      showTrigger
      value={title}
    />
  );
}

function DoubleClickTitle() {
  const [title, setTitle] = useState("Orchard survey");
  return (
    <p style={{ margin: 0 }}>
      <EditableText onCommit={(next) => setTitle(next)} startOn="doubleClick" value={title} />
    </p>
  );
}

export const editableTextExamples: ExampleSet = {
  examples: [
    {
      id: "pencil",
      title: "Renamed where it is read",
      description:
        "`showTrigger` puts a pencil beside the text and names it with `triggerLabel`; `onCommit` receives the trimmed text. A promise keeps it pending until it settles, and a rejection puts the old title back.",
      code: `const [title, setTitle] = useState("Harbour notes");

<EditableText
  value={title}
  label="Rename chat"
  showTrigger
  onCommit={async (next) => {
    await renameChat(next);
    setTitle(next);
  }}
/>`,
      render: () => <RenameTitle />,
      align: "start",
    },
    {
      id: "keys",
      title: "Opened by the text itself",
      description:
        '`startOn="doubleClick"` (or `click`) opens the field from the text. With no pencil beside it the text is a tab stop too, and Enter, Space or F2 opens it. Enter saves, Escape cancels and stops there, so a sheet around it stays open; leaving the field saves.',
      code: `<EditableText value={title} onCommit={save} startOn="doubleClick" />`,
      render: () => <DoubleClickTitle />,
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- another script's keyboard */

const LETTERS: OnScreenKey[][] = [
  [
    { value: "ا", name: "alif" },
    { value: "ب", name: "ba" },
    { value: "ت", name: "ta" },
    { value: "ث", name: "tha" },
    { value: "ج", name: "jim" },
  ],
  [
    { value: "ح", name: "ha" },
    { value: "خ", name: "kha" },
    { value: "د", name: "dal" },
    { value: "ذ", name: "dhal" },
    { value: "ر", name: "ra" },
  ],
  [
    { value: "س", name: "sin" },
    { value: "ش", name: "shin" },
    { value: "ص", name: "sad" },
    { value: "ض", name: "dad" },
    { kind: "backspace", name: "backspace", value: "" },
  ],
  [
    { kind: "space", name: "space", value: " ", width: 4 },
    { value: "،", name: "Arabic comma" },
  ],
];

function ArabicField() {
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  return (
    <div style={column}>
      <label htmlFor="arabic-word">A word, typed with the keyboard below</label>
      <Input
        dir="rtl"
        id="arabic-word"
        lang="ar"
        onChange={(event) => setValue(event.currentTarget.value)}
        ref={field}
        value={value}
      />
      <OnScreenKeyboard dir="rtl" label="Arabic keyboard" rows={LETTERS} target={field} />
      <p style={muted}>{value ? `Typed: ${value}` : "Nothing typed yet."}</p>
    </div>
  );
}

function KeyboardDuty() {
  const keyboard = useOnScreenKeyboard({
    defaultOpen: false,
    storageKey: "fui-example-keyboard",
  });
  return (
    <div style={{ ...column, gap: "var(--fui-space-2)" }}>
      <div style={row}>
        <Button onClick={keyboard.toggle} size="sm" variant="outline">
          {keyboard.open ? "Hide" : "Show"} the keyboard
        </Button>
        <span style={muted}>{keyboard.open ? "Open, and remembered." : "Shut, and remembered."}</span>
      </div>
    </div>
  );
}

export const onScreenKeyboardExamples: ExampleSet = {
  examples: [
    {
      id: "letters",
      title: "Letters under a field",
      description:
        "`rows` is the host's layout and `target` the field the keys write into: a key writes at the caret, replaces the selection and dispatches a real input event, so a controlled field updates. A press never takes the focus from the field, so the caret stays where it was.",
      code: `const field = useRef<HTMLInputElement>(null);

<Input ref={field} dir="rtl" lang="ar" value={word} onChange={update} />
<OnScreenKeyboard rows={LETTERS} target={field} dir="rtl" label="Arabic keyboard" />`,
      render: () => <ArabicField />,
      align: "start",
    },
    {
      id: "duty",
      title: "A keyboard with a duty of its own",
      description:
        "`useOnScreenKeyboard` opens it by itself where the pointer is a finger, and the person holds it open or shut from then on; the choice is remembered. `inputProps` keeps the device's own keyboard down while this one is up.",
      code: `const keyboard = useOnScreenKeyboard({ storageKey: "arabic" });

<Input {...keyboard.inputProps} dir="rtl" />
<Button onClick={keyboard.toggle}>{keyboard.open ? "Hide" : "Show"} the keyboard</Button>`,
      render: () => <KeyboardDuty />,
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- the keys of a carousel */

const SLIDES = ["North quay", "Orchard road", "Quarry lane", "Market street"];

export const carouselExamples: ExampleSet = {
  examples: [
    {
      id: "keys",
      title: "Its own keys only",
      description:
        "The carousel answers the arrow keys while its region or one of its two buttons has focus: a field or a slider inside a slide keeps its own keys. `aria-label` names the region, and `labels` says the words of the two keys and each slide's place.",
      code: `<Carousel aria-label="Places" labels={{ previous: "Previous place", next: "Next place" }}>
  <CarouselContent>
    {places.map((place) => (
      <CarouselItem key={place}>{place}</CarouselItem>
    ))}
  </CarouselContent>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 26rem)" }}>
          <Carousel aria-label="Places" labels={{ next: "Next place", previous: "Previous place" }}>
            <CarouselContent>
              {SLIDES.map((place) => (
                <CarouselItem key={place}>
                  <div
                    style={{
                      border: "1px solid var(--border)",
                      borderRadius: "var(--fui-radius-lg)",
                      display: "grid",
                      minBlockSize: "8rem",
                      placeItems: "center",
                    }}
                  >
                    {place}
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      ),
      align: "start",
    },
    {
      id: "vertical",
      title: "Up and down",
      description:
        "A vertical carousel answers Up and Down, the other way round in a right-to-left page for the horizontal one; Home and End go to the first and the last slide, and a key with a modifier is left to the browser. At the ends the key is off but keeps focus.",
      code: `<Carousel orientation="vertical" aria-label="Places">
  <CarouselContent>{…}</CarouselContent>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 18rem)" }}>
          <Carousel aria-label="Places, one above the other" orientation="vertical">
            <CarouselContent>
              {SLIDES.slice(0, 3).map((place) => (
                <CarouselItem key={place}>
                  <div
                    style={{
                      border: "1px solid var(--border)",
                      borderRadius: "var(--fui-radius-lg)",
                      display: "grid",
                      minBlockSize: "4rem",
                      placeItems: "center",
                    }}
                  >
                    {place}
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      ),
      align: "start",
    },
  ],
};

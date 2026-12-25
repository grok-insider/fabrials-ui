"use client";

import { Button, Input, NativeSelect } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const column = {
  display: "grid",
  gap: "var(--fui-space-4)",
  inlineSize: "min(100%, 24rem)",
} as const;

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
          <Input aria-label="Label" count={{ max: 40, unit: "graphemes" }} defaultValue="Harbour 港" />
        </div>
      ),
      align: "start",
    },
  ],
};

"use client";

import { Textarea } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const column = {
  display: "grid",
  gap: "var(--fui-space-4)",
  inlineSize: "min(100%, 24rem)",
} as const;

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

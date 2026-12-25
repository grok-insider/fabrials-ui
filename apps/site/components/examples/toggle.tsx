"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { Toggle } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-2)" } as const;

function BookmarkToggle() {
  const [saved, setSaved] = useState(false);
  return (
    <Toggle onPressedChange={setSaved} pressed={saved}>
      <Bookmark aria-hidden /> Saved
    </Toggle>
  );
}

export const toggleExamples: ExampleSet = {
  examples: [
    {
      id: "pressed",
      title: "On or off",
      description:
        "`Toggle` is one key that stays down. `pressed` and `onPressedChange` hold it when the host does. Its words do not change with it: the fill, and `aria-pressed`, say whether it is on.",
      code: `const [saved, setSaved] = useState(false);

<Toggle pressed={saved} onPressedChange={setSaved}>
  <Bookmark aria-hidden /> Saved
</Toggle>`,
      render: () => <BookmarkToggle />,
      align: "start",
    },
    {
      id: "looks",
      title: "Two looks and three sizes",
      description:
        "`variant` is `default`, a neutral fill while it is on, or `outline`, which keeps its hairline. `size` is `sm` (32 px), `default` (40 px) or `lg` (44 px), as tall as the button beside it.",
      code: `<Toggle defaultPressed size="sm">Small</Toggle>
<Toggle defaultPressed>Default</Toggle>
<Toggle defaultPressed size="lg">Large</Toggle>
<Toggle variant="outline">Outline</Toggle>
<Toggle defaultPressed variant="outline">Outline, on</Toggle>`,
      render: () => (
        <div style={row}>
          <Toggle defaultPressed size="sm">
            Small
          </Toggle>
          <Toggle defaultPressed>Default</Toggle>
          <Toggle defaultPressed size="lg">
            Large
          </Toggle>
          <Toggle variant="outline">Outline</Toggle>
          <Toggle defaultPressed variant="outline">
            Outline, on
          </Toggle>
        </div>
      ),
      align: "start",
    },
  ],
};

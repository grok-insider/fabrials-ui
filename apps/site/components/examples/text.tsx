import { ShimmerText } from "@fabrials/ui";
import type { ExampleSet } from "./types";

export const shimmerTextExamples: ExampleSet = {
  previewWidth: "field",
  preview: () => (
    <ShimmerText as="span" tone="light">
      Summarising 14 messages
    </ShimmerText>
  ),
  previewCode: `import { ShimmerText } from "@fabrials/ui";

export function Working() {
  return (
    <ShimmerText as="span" tone="light">
      Summarising 14 messages
    </ShimmerText>
  );
}`,
  examples: [
    {
      id: "tones",
      title: "Two tones",
      description:
        "`tone=\"light\"` is the working light, for the line that names an agent at work: one per answer. `tone=\"ink\"`, the default, is for a pending label anywhere else. Both are still under reduced motion.",
      code: `<ShimmerText tone="light">Summarising 14 messages</ShimmerText>
<ShimmerText>Loading the history</ShimmerText>`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)" }}>
          <ShimmerText as="span" tone="light">
            Summarising 14 messages
          </ShimmerText>
          <ShimmerText as="span">Loading the history</ShimmerText>
        </div>
      ),
    },
  ],
};

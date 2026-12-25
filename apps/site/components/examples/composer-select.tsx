"use client";

import { useState } from "react";
import { Terminal } from "lucide-react";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@fabrials/ui";
import { ComposerMenu, ComposerSelect } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const EFFORTS = [
  { value: "low", label: "Low", hint: "Fastest replies" },
  { value: "medium", label: "Medium", hint: "Balanced" },
  { value: "high", label: "High", hint: "Deeper reasoning, slower" },
];

function PickKey() {
  const [effort, setEffort] = useState("low");
  return <ComposerSelect label="Reasoning effort" onValueChange={setEffort} options={EFFORTS} value={effort} />;
}

function MenuKey() {
  const [web, setWeb] = useState(true);
  return (
    <ComposerMenu icon={<Terminal aria-hidden="true" />} label="More controls" menuLabel="Chat controls">
      <DropdownMenuGroup>
        <DropdownMenuLabel>Workspace</DropdownMenuLabel>
        <DropdownMenuCheckboxItem checked={web} onCheckedChange={setWeb}>
          Search the web
        </DropdownMenuCheckboxItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem>Clear the conversation</DropdownMenuItem>
    </ComposerMenu>
  );
}

export const composerSelectExamples: ExampleSet = {
  examples: [
    {
      id: "value",
      title: "A key that picks a value",
      description:
        "The key says what is chosen, and is filled away from the usual value. The list has a line and a hint for each option, and a tick on the one in use. The arrows, Home, End and typeahead come from Select.",
      code: `const [effort, setEffort] = useState("low");

<ComposerSelect
  label="Reasoning effort"
  onValueChange={setEffort}
  options={[
    { value: "low", label: "Low", hint: "Fastest replies" },
    { value: "high", label: "High", hint: "Deeper reasoning, slower" },
  ]}
  value={effort}
/>`,
      render: () => <PickKey />,
      align: "center",
    },
    {
      id: "menu",
      title: "A key that opens a menu",
      description:
        "For settings that stay and actions that happen once: a checkbox item keeps the menu open, and an item closes it and runs.",
      code: `<ComposerMenu label="More controls" menuLabel="Chat controls" icon={<Terminal />}>
  <DropdownMenuGroup>
    <DropdownMenuLabel>Workspace</DropdownMenuLabel>
    <DropdownMenuCheckboxItem checked={web} onCheckedChange={setWeb}>
      Search the web
    </DropdownMenuCheckboxItem>
  </DropdownMenuGroup>
  <DropdownMenuSeparator />
  <DropdownMenuItem>Clear the conversation</DropdownMenuItem>
</ComposerMenu>`,
      render: () => <MenuKey />,
      align: "center",
    },
  ],
};

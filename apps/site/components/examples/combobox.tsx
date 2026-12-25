"use client";

import {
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
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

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

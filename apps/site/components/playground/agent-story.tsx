import type { ReactNode } from "react";
import { CodeBlock, type ToolCallProps } from "@fabrials/ai-ui";

type Kind =
  | { kind: "thinks" }
  /** What is between backticks is code. */
  | { kind: "says"; text: string; more?: ReactNode }
  | { kind: "calls"; asks?: boolean; call: Pick<ToolCallProps, "name" | "input" | "output" | "error"> }
  | { kind: "draws" };

/** One thing the agent does, seen `frames` times, `ms` apart: with a few words more, or a picture that is a little further. */
export type Step = Kind & {
  frames: number;
  ms: number;
  /** Its place in the plan. */
  task: number;
  /** What it adds to the files the agent has read, in tokens. */
  reads?: number;
};

export const WORDS_PER_FRAME = 3;

/** The part of the plan that needs the visitor's word. */
export const SENDING = 2;
export const plan = ["Find where the hour comes from", "Fix it and run the tests", "Correct tonight's hours", "Draw the picture for the notice"];

export const question = "The tide alerts went out an hour late last night. Find out why, fix it, and draw a picture for the notice on the quay.";

const thinks = (task: number): Step => ({ kind: "thinks", task, frames: 1, ms: 1100 });
const says = (task: number, text: string, more?: ReactNode): Step => ({
  kind: "says",
  task,
  text,
  more,
  frames: Math.ceil(text.split(" ").length / WORDS_PER_FRAME),
  ms: 100,
});
const calls = (task: number, ms: number, call: Extract<Kind, { kind: "calls" }>["call"], more?: { asks?: boolean; reads?: number }): Step => ({
  kind: "calls",
  task,
  ms,
  call,
  frames: 1,
  ...more,
});

const fix = `export function leavesAt(tide: Tide) {
  const low = fromUTC(tide.low);
  const low = inZone(tide.low, tide.zone);
  return low.minus({ hours: 1 });
}`;

const hours = (
  <table>
    <thead>
      <tr>
        <th scope="col">Tonight</th>
        <th scope="col">Before</th>
        <th scope="col">Now</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Low water</td>
        <td>22:48</td>
        <td>21:48</td>
      </tr>
      <tr>
        <td>The alert leaves</td>
        <td>21:48</td>
        <td>20:48</td>
      </tr>
    </tbody>
  </table>
);

const work: Step[] = [
  thinks(0),
  says(0, "I'll follow one alert from the tide table to the boats."),
  calls(0, 700, { name: "search_files", input: { query: "tide alert" }, output: ["alerts/schedule.ts", "alerts/send.ts"] }, { reads: 9_200 }),
  calls(0, 2_300, { name: "fetch_tides", input: { station: "north-quay" }, error: "The tide service did not answer in time." }),
  calls(0, 600, { name: "fetch_tides", input: { station: "north-quay" }, output: { low: "21:48", zone: "Europe/Madrid" } }, { reads: 600 }),
  says(
    0,
    "Found it. Since Monday the tide service gives its hours in local time, and `schedule.ts` still reads them as UTC, so every alert is an hour late.",
    <CodeBlock addedLines={[3]} code={fix} filename="alerts/schedule.ts" language="ts" removedLines={[2]} />,
  ),
  calls(1, 500, { name: "edit_file", input: { path: "alerts/schedule.ts", replace: "fromUTC(tide.low)", with: "inZone(tide.low, tide.zone)" } }),
  calls(1, 1_900, { name: "run_tests", input: { folder: "alerts" }, output: "12 passed" }, { reads: 1_400 }),
  says(SENDING, "The next alerts will leave on time. But 214 boats already have the wrong hours for tonight, so I'd like to send them the right ones."),
  calls(SENDING, 1_600, { name: "run_command", input: "bun run alerts:send --tonight", output: "Sent to 214 boats" }, { asks: true }),
  { kind: "draws", task: 3, frames: 21, ms: 200 },
];

/** What the agent does about the question, when it may send the hours and when it may not. */
export const allowedRun = [...work, says(plan.length, "Done. The boats have the right hours for tonight, and the picture is ready for the notice.", hours)];
export const refusedRun = [
  ...work,
  says(plan.length, "Done, except for one thing: the boats still have the wrong hours. The command above sends the right ones.", hours),
];

/** The answer to anything else, which nobody reads. */
export const reply = [
  thinks(plan.length),
  says(
    plan.length,
    "This run is recorded, so no model reads what you write. In your product your own agent answers here, and the same pieces show what it sends: words, tools, questions and pictures.",
  ),
];

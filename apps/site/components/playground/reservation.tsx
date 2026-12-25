"use client";

import { useState, useSyncExternalStore } from "react";
import { Field, FieldGroup, Input, Radio, RadioGroup, formatDate, plural, toISODate } from "@fabrials/ui";
import { AgentScenario, type Ask, type ScenarioProps } from "@/components/playground/agent-scenario";
import { Done, Facts, euros } from "@/components/playground/parts";
import { DateRangePicker, type DateRangeValue } from "@/registry/components/date-range";
import { Wizard } from "@/registry/components/wizard";
import { useWebMCPTool } from "@/registry/webmcp/provider";

const rooms = [
  { id: "courtyard", name: "Courtyard room", note: "Quiet, over the garden", price: 140 },
  { id: "corner", name: "Corner room", note: "A desk between two windows", price: 165 },
  { id: "top", name: "Top floor room", note: "Sees the whole harbour", price: 190 },
];

const nightsOf = ({ from, to }: DateRangeValue) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const nightsText = (stay: DateRangeValue) => plural(nightsOf(stay), { one: "{count} night", other: "{count} nights" });
const dayText = (day: string) => formatDate(day, { format: "date", timeZone: "UTC" });

/** What is wrong with a stay, for the form and for the tool alike. */
function checkStay(stay: DateRangeValue, today: string) {
  if (!stay.from || !stay.to) return "Choose the day you arrive and the day you leave.";
  if (stay.from < today) return "A stay cannot start before today.";
  return nightsOf(stay) < 1 ? "Leave at least a day after you arrive." : null;
}

const never = () => () => {};
/** Today where the reader is, and nothing in the page the server wrote on another day. */
const useToday = () =>
  useSyncExternalStore(
    never,
    () => toISODate(new Date()),
    () => "",
  );

const inDays = (days: number) => {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return toISODate(day);
};

const asks: Ask[] = [
  {
    say: "Four quiet nights next month, for Alex Morgan",
    tool: "prepare_reservation",
    args: () => ({ guest: "Alex Morgan", from: inDays(30), to: inDays(34), room: "courtyard" }),
  },
  {
    say: "The same, but last week",
    tool: "prepare_reservation",
    args: () => ({ guest: "Alex Morgan", from: inDays(-7), to: inDays(-3), room: "courtyard" }),
  },
];

export function BookingDemo({ playground }: ScenarioProps) {
  return (
    <AgentScenario playground={playground} asks={asks}>
      <Booking />
    </AgentScenario>
  );
}

function Booking() {
  const today = useToday();
  const [step, setStep] = useState(0);
  const [stay, setStay] = useState<DateRangeValue>({ from: "", to: "" });
  const [guest, setGuest] = useState("");
  const [roomId, setRoomId] = useState(rooms[0]!.id);
  const [reserved, setReserved] = useState(false);
  const room = rooms.find(({ id }) => id === roomId)!;

  useWebMCPTool({
    name: "prepare_reservation",
    title: "Prepare a reservation",
    description: "Fills in the reservation and leaves it at the review. Only a person can reserve.",
    inputSchema: {
      type: "object",
      properties: {
        guest: { type: "string", minLength: 1 },
        from: { type: "string", format: "date" },
        to: { type: "string", format: "date" },
        room: { type: "string", enum: rooms.map(({ id }) => id) },
      },
      required: ["guest", "from", "to"],
      additionalProperties: false,
    },
    execute: ({ guest, from, to, room = roomId }) => {
      const next = { from: String(from), to: String(to) };
      const wrong = checkStay(next, today);
      if (wrong) throw new Error(wrong);
      setGuest(String(guest));
      setStay(next);
      setRoomId(String(room));
      setReserved(false);
      setStep(2);
      return { status: "ready_for_review", nights: nightsOf(next) };
    },
  });

  if (reserved)
    return (
      <Done
        title={`${room.name} reserved for ${guest}`}
        description={`${nightsText(stay)} from ${dayText(stay.from)}. This is an example, so no room is waiting.`}
        onAction={() => {
          setReserved(false);
          setStep(0);
        }}
      />
    );

  return (
    <Wizard
      step={step}
      onStepChange={setStep}
      onComplete={() => setReserved(true)}
      completeLabel="Reserve"
      steps={[
        {
          title: "Dates",
          content: <DateRangePicker value={stay} onChange={setStay} min={today || undefined} required />,
          validate: () => checkStay(stay, today),
        },
        {
          title: "Guest and room",
          content: (
            <FieldGroup>
              <Field label="Guest name" required>
                <Input autoComplete="off" value={guest} onChange={(event) => setGuest(event.target.value)} />
              </Field>
              <Field label="Room">
                <RadioGroup value={roomId} onValueChange={(id) => setRoomId(String(id))}>
                  {rooms.map(({ id, name, note, price }) => (
                    <Radio key={id} value={id} label={name} description={`${note}. ${euros(price)} a night.`} />
                  ))}
                </RadioGroup>
              </Field>
            </FieldGroup>
          ),
          validate: () => (guest.trim() ? null : "Write the name of the guest."),
        },
        {
          title: "Review",
          content: (
            <Facts
              facts={{
                Guest: guest,
                Dates: `${dayText(stay.from)} to ${dayText(stay.to)}`,
                Room: `${room.name}, ${euros(room.price)} a night`,
                Total: `${euros(room.price * nightsOf(stay))} for ${nightsText(stay)}`,
              }}
            />
          ),
        },
      ]}
    />
  );
}

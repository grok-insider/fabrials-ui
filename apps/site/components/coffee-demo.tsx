"use client";

import { useState } from "react";
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  NativeSelect,
  NumberField,
  StatusDot,
  Toggle,
} from "@fabrials/ui";
import { coffeeColumns, coffeeFacts, coffeeNote, coffeeRows } from "@/components/demo/coffee-rows";
import { AgentScenario, type Ask, type ScenarioProps } from "@/components/playground/agent-scenario";
import { Facts, euros } from "@/components/playground/parts";
import {
  coffeeFilterPrice,
  coffeeFittings,
  coffeeIds,
  coffeeProducts,
  coffeeTotal,
  compareCoffee,
  type CoffeeId,
  type CoffeeNeeds,
} from "@/lib/coffee-demo";
import { Comparison } from "@/registry/components/comparison";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { useWebMCPTool } from "@/registry/webmcp/provider";

const asks: Ask[] = [
  {
    say: "Two flat whites. I have a 32 cm counter and 58 mm accessories",
    tool: "compare_coffee_machines",
    args: { maxWidth: 32, fitting: "58 mm" },
  },
  { say: "I'll take the Studio Dual", tool: "set_coffee_cart", args: { productId: "studio" } },
  { say: "Add a water filter", tool: "set_coffee_filter", args: { included: true }, after: "Once there is a machine in the cart" },
  { say: "Let me check it before you save it", tool: "review_coffee_cart", after: "Once there is a machine in the cart" },
];

/** A shop where a person and an agent fill the same cart. */
export function CoffeeDemo({ playground }: ScenarioProps) {
  return (
    <AgentScenario playground={playground} asks={asks}>
      <CoffeeShop />
    </AgentScenario>
  );
}

function CoffeeShop() {
  const [needs, setNeeds] = useState<CoffeeNeeds>({ width: 32, fitting: "58 mm" });
  const [compared, setCompared] = useState<CoffeeNeeds | null>(null);
  const [cart, setCart] = useState<{ id: CoffeeId | null; filter: boolean }>({ id: null, filter: false });
  const [reviewing, setReviewing] = useState(false);
  const [saved, setSaved] = useState(false);
  const machine = coffeeProducts.find(({ id }) => id === cart.id);

  const choose = (id: CoffeeId | null) => {
    setCart({ id, filter: false });
    setSaved(false);
  };
  const setFilter = (filter: boolean) => {
    setCart((current) => ({ ...current, filter }));
    setSaved(false);
  };

  useWebMCPTool({
    name: "compare_coffee_machines",
    title: "Compare the machines",
    description:
      "Compares the five machines for somebody who makes two flat whites at once, on a counter of this width in centimetres and with these accessories. Marks the result in the table and returns the reasons. The cart stays as it is.",
    inputSchema: {
      type: "object",
      properties: {
        maxWidth: { type: "number", minimum: 20, maximum: 100 },
        fitting: { type: "string", enum: [...coffeeFittings] },
      },
      required: ["maxWidth", "fitting"],
      additionalProperties: false,
    },
    execute: ({ maxWidth, fitting }) => {
      const asked = { width: Number(maxWidth), fitting: String(fitting) };
      setNeeds(asked);
      setCompared(asked);
      return { machines: compareCoffee(asked.width, asked.fitting).map(({ id, price, met, reasons }) => ({ id, price, met, reasons })) };
    },
  });

  useWebMCPTool({
    name: "set_coffee_cart",
    title: "Choose a machine",
    description: "Puts one machine in the cart in place of the one that is there, or empties it. Nothing is ordered.",
    inputSchema: {
      type: "object",
      properties: { productId: { type: "string", enum: [...coffeeIds, ""] } },
      required: ["productId"],
      additionalProperties: false,
    },
    execute: ({ productId }) => {
      const id = (productId || null) as CoffeeId | null;
      choose(id);
      return { productId: id, total: coffeeTotal(id, false) };
    },
  });

  // These two exist while there is something in the cart.
  useWebMCPTool(
    {
      name: "set_coffee_filter",
      title: "Add a water filter",
      description: "Adds the water filter to the cart, or takes it out. It fits every machine. Nothing is ordered.",
      inputSchema: {
        type: "object",
        properties: { included: { type: "boolean" } },
        required: ["included"],
        additionalProperties: false,
      },
      execute: ({ included }) => {
        setFilter(Boolean(included));
        return { filter: included, total: coffeeTotal(cart.id, Boolean(included)) };
      },
    },
    cart.id !== null,
  );

  useWebMCPTool(
    {
      name: "review_coffee_cart",
      title: "Review the cart",
      description: "Asks the person whether to save the selection. Only the person can say yes, and nothing is ordered.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => {
        setReviewing(true);
        return { status: "waiting_for_the_person" };
      },
    },
    cart.id !== null,
  );

  return (
    <div className="grid gap-6">
      <Card>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setCompared(needs);
          }}
        >
          <Field label="Width of your counter" className="w-44">
            <NumberField unit="cm" min={20} max={100} value={needs.width} onValueChange={(width) => width !== null && setNeeds({ ...needs, width })} />
          </Field>
          <Field label="Your accessories" className="w-44">
            <NativeSelect value={needs.fitting} onChange={({ target }) => setNeeds({ ...needs, fitting: target.value })}>
              {coffeeFittings.map((fitting) => (
                <option key={fitting}>{fitting}</option>
              ))}
            </NativeSelect>
          </Field>
          <Button type="submit" variant="outline">
            Compare
          </Button>
        </form>
      </Card>
      <Comparison
        caption="Coffee machines"
        note={compared && coffeeNote(compared)}
        columns={coffeeColumns(compared, ({ id, name }) => (
          <Toggle
            size="sm"
            variant="outline"
            aria-label={`Choose ${name}`}
            pressed={cart.id === id}
            onPressedChange={(pressed) => choose(pressed ? id : null)}
          >
            Choose
          </Toggle>
        ))}
        rows={coffeeRows(compared)}
      />
      <Card aria-label="Your selection">
        <CardHeader>
          <CardTitle as="h3">Your selection</CardTitle>
          {machine && <CardAction className="text-sm tabular-nums">Total {euros(coffeeTotal(cart.id, cart.filter))}</CardAction>}
        </CardHeader>
        <CardContent className="grid gap-4">
          {machine ? (
            <>
              <p className="m-0 text-sm">
                {machine.name}, {euros(machine.price)}
              </p>
              <Checkbox label={`Water filter, ${euros(coffeeFilterPrice)}`} checked={cart.filter} onCheckedChange={setFilter} />
              <div className="flex flex-wrap items-center gap-4">
                <Button onClick={() => setReviewing(true)}>Review selection</Button>
                {saved && <StatusDot role="status" tone="success" label="Saved on this page" />}
              </div>
            </>
          ) : (
            <p className="m-0 text-sm text-muted-foreground">Choose a machine in the table.</p>
          )}
        </CardContent>
      </Card>
      <ConfirmationDialog
        open={reviewing}
        onOpenChange={setReviewing}
        title="Save this selection?"
        description="It stays on this page. Nothing is ordered and nothing is paid."
        confirmLabel="Save selection"
        onConfirm={() => setSaved(true)}
      >
        {cart.id && <Facts facts={coffeeFacts(cart.id, cart.filter)} />}
      </ConfirmationDialog>
    </div>
  );
}

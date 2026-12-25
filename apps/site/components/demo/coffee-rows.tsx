import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import { plural } from "@fabrials/ui";
import { MachineFigure } from "@/components/demo/machine-figure";
import { euros } from "@/components/playground/parts";
import {
  coffeeFilterPrice,
  coffeeMatch,
  coffeeProducts,
  coffeeTotal,
  compareCoffee,
  steamLabel,
  type CoffeeId,
  type CoffeeNeeds,
  type CoffeeProduct,
} from "@/lib/coffee-demo";
import type { ComparisonColumn, ComparisonRow } from "@/registry/components/comparison";

/** One column per machine, drawn to scale over the counter once it has been compared. */
export function coffeeColumns(compared: CoffeeNeeds | null, action: (product: CoffeeProduct) => ReactNode): ComparisonColumn[] {
  const best = compared ? coffeeMatch(compared.width, compared.fitting)?.id : undefined;
  return coffeeProducts.map((product) => ({
    id: product.id,
    title: product.name,
    recommended: product.id === best,
    visual: <MachineFigure product={product} counter={compared?.width} className="mb-3 block size-20 max-w-full text-foreground @4xl:size-28" />,
    action: action(product),
  }));
}

/** A fact of a machine and, once it has been compared, whether it is what the person needs. */
function Reason({ children, met, words }: { children: ReactNode; met?: boolean; words?: string }) {
  const Mark = met ? Check : X;
  return (
    <>
      {children}
      {words && (
        <span className="mt-0.5 flex items-start gap-1 text-xs text-muted-foreground">
          <Mark aria-hidden className={met ? "mt-0.5 size-3 shrink-0 text-success-ink" : "mt-0.5 size-3 shrink-0"} />
          {words}
        </span>
      )}
    </>
  );
}

/** What is in the cart, and what it comes to. */
export function coffeeFacts(id: CoffeeId, filter: boolean) {
  const machine = coffeeProducts.find((product) => product.id === id)!;
  return {
    Machine: `${machine.name}, ${euros(machine.price)}`,
    ...(filter && { "Water filter": euros(coffeeFilterPrice) }),
    Total: euros(coffeeTotal(id, filter)),
  };
}

/** What the comparison comes to, in words. */
export function coffeeNote({ width, fitting }: CoffeeNeeds) {
  const machines = compareCoffee(width, fitting);
  const best = machines.find(({ met }) => met === 3);
  const close = machines.filter(({ met }) => met === 2).map(({ name }) => name);
  return best ? (
    <>
      <strong className="font-semibold">{best.name} fits your setup.</strong> It has room on the counter, takes your accessories and makes
      both drinks at once.
    </>
  ) : (
    <>
      No machine meets all three needs.{" "}
      {close.length > 0 && plural(close.length, { one: `${close[0]} misses only one.`, other: `${close.join(" and ")} miss only one.` })}
    </>
  );
}

/** Before a comparison, what each machine is; after it, what that means for this person. */
export function coffeeRows(compared: CoffeeNeeds | null): ComparisonRow[] {
  const { width: counter, fitting: owned } = compared ?? { width: 0, fitting: "" };
  const machines = compareCoffee(counter, owned);
  type Machine = (typeof machines)[number];
  const row = (id: string, label: string, value: (machine: Machine) => ReactNode, judge: (machine: Machine) => [met: boolean, words: string]) => ({
    id,
    label,
    values: Object.fromEntries(
      machines.map((machine) => {
        const [met, words] = judge(machine);
        return [
          machine.id,
          <Reason key={machine.id} {...(compared && { met, words })}>
            {value(machine)}
          </Reason>,
        ];
      }),
    ),
  });
  return [
    { id: "price", label: "Price", values: Object.fromEntries(machines.map(({ id, price }) => [id, euros(price)])) },
    row(
      "width",
      "Counter space",
      ({ width }) => `${width} cm wide`,
      ({ fits, width }) => [fits, fits ? "Fits your counter" : `${width - counter} cm too wide`],
    ),
    row(
      "fitting",
      "Accessories",
      ({ fitting }) => fitting,
      ({ compatible }) => [compatible, compatible ? "Yours fit" : "Yours do not fit"],
    ),
    row(
      "milk",
      "Two flat whites",
      ({ steam }) => steamLabel[steam],
      ({ milk, steam }) => [milk, milk ? "Both at once" : steam === "shared" ? "One after the other" : "No milk"],
    ),
  ];
}

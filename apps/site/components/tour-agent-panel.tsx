import { Braces, UserRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Timeline, TimelineItem } from "@fabrials/ui";
import { euros } from "@/components/playground/parts";
import { coffeeTotal } from "@/lib/coffee-demo";
import { tourCues, tourSnapshot } from "@/lib/coffee-tour";
import { landingPrompt, landingPromptLength, landingPromptStart } from "@/lib/landing-tour";

type Step = { at: number; title: string; call?: string; result?: string };

const steps: Step[] = [
  {
    at: tourCues.compare,
    title: "Compares the machines",
    call: 'compare_coffee_machines({ maxWidth: 32, fitting: "58 mm" })',
    result: "Only Studio Dual meets all three needs.",
  },
  { at: tourCues.choose, title: "Chooses Studio Dual", call: 'set_coffee_cart({ productId: "studio" })' },
  { at: tourCues.filter, title: "Adds a water filter", call: "set_coffee_filter({ included: true })" },
  { at: tourCues.remove, title: "You take the filter out" },
  { at: tourCues.review, title: "Opens the review", call: "review_coffee_cart()", result: "Only you can approve it." },
];

/** What the agent of the tour has done so far. It follows the narration both ways. */
export function TourAgentPanel({ time }: { time: number }) {
  const typed = landingPromptLength(time);
  return (
    <Card aria-label="Inside the agent">
      <CardHeader>
        <CardTitle as="h3">Inside the agent</CardTitle>
        <CardDescription>The calls it makes, as the narration gets to them.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 text-sm">
        {time < landingPromptStart ? (
          <p className="m-0 text-muted-foreground">Waiting for a request.</p>
        ) : (
          <p className="m-0 rounded-plate bg-fill px-4 py-3">
            <span className="sr-only">{landingPrompt}</span>
            <span aria-hidden className="motion-reduce:hidden">
              <span data-tour-typed>{landingPrompt.slice(0, typed)}</span>
              <span className="invisible">{landingPrompt.slice(typed)}</span>
            </span>
            <span aria-hidden className="hidden motion-reduce:inline">
              {landingPrompt}
            </span>
          </p>
        )}
        <Timeline>
          {steps
            .filter(({ at }) => time >= at)
            .map(({ at, title, call, result }, index, { length }) => {
              const { id, filter } = tourSnapshot(at);
              return (
                <TimelineItem key={title} fresh={index === length - 1} title={title} icon={call ? <Braces aria-hidden /> : <UserRound aria-hidden />}>
                  {call && <code className="block font-mono text-xs [overflow-wrap:anywhere]">{call}</code>}
                  {result ?? `Total ${euros(coffeeTotal(id, filter))}`}
                </TimelineItem>
              );
            })}
        </Timeline>
      </CardContent>
    </Card>
  );
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
} from "../../packages/ui/src/index";
import { declared, family, styleRules } from "./read-styles";

const styles = family("ui", "disclosure");
const MOVES = "(prefers-reduced-motion: no-preference)";
const GROWS = "(interpolate-size: allow-keywords)";

test("a disclosure is a details element, exact on the server: the label, its count and the chevron in the summary, the panel in the page", () => {
  const html = renderToStaticMarkup(
    <Disclosure open>
      <DisclosureSummary count="12" size="lg">Conversation</DisclosureSummary>
      <DisclosurePanel>Messages</DisclosurePanel>
    </Disclosure>,
  );
  assert.match(html, /^<details data-slot="disclosure" class="fui-disclosure" open="">/);
  assert.match(html, /<summary data-slot="disclosure-summary" data-size="lg" class="fui-disclosure-summary">/);
  assert.match(html, /<span class="fui-disclosure-label">Conversation<\/span><span class="fui-disclosure-count">12<\/span><svg[^>]*fui-disclosure-chevron/);
  const closed = renderToStaticMarkup(<Disclosure><DisclosureSummary size="sm">More</DisclosureSummary><p>Hidden but mounted</p></Disclosure>);
  assert.match(closed, /data-hit="44"/, "the quiet line keeps a 44 px target");
  assert.match(closed, /Hidden but mounted/);
  assert.doesNotMatch(closed, /open=/);
});

test("an accordion's trigger is a button in a heading of the level it is given, with the chevron after its words", () => {
  const html = renderToStaticMarkup(
    <Accordion>
      <AccordionItem value="a"><AccordionTrigger>Plain</AccordionTrigger></AccordionItem>
      <AccordionItem value="b"><AccordionTrigger headingLevel={5}>Deep</AccordionTrigger></AccordionItem>
    </Accordion>,
  );
  assert.match(html, /<h3 [^>]*class="fui-accordion-header"[^>]*><button[^>]*>Plain<svg [^>]*fui-disclosure-chevron/);
  assert.match(html, /<h5 [^>]*class="fui-accordion-header"[^>]*><button[^>]*>Deep<svg [^>]*fui-disclosure-chevron/);
});

test("what a host puts on a panel goes inside the element whose height moves", () => {
  const inside = '><div class="mine" style="padding:12px">Text</div></div>';
  const collapsible = renderToStaticMarkup(
    <Collapsible defaultOpen>
      <CollapsibleTrigger>Log</CollapsibleTrigger>
      <CollapsibleContent className="mine" style={{ padding: 12 }}>Text</CollapsibleContent>
    </Collapsible>,
  );
  assert.ok(collapsible.includes(inside), collapsible);
  assert.match(collapsible, /data-slot="collapsible-content" class="fui-collapsible-panel"/);
  const accordion = renderToStaticMarkup(
    <Accordion defaultValue={["a"]}>
      <AccordionItem value="a"><AccordionContent className="mine" style={{ padding: 12 }}>Text</AccordionContent></AccordionItem>
    </Accordion>,
  );
  assert.ok(accordion.includes(inside.replace('"mine"', '"fui-accordion-content mine"')), accordion);
  assert.match(accordion, /data-slot="accordion-content" class="fui-collapsible-panel fui-accordion-panel"/);
});

test("the three move in height and opacity, in one time, and only for who has not asked for less", () => {
  const time = "var(--fui-opening) var(--fui-ease-out)";
  const closed = { height: "0", overflow: "hidden", opacity: "0" };
  const panel = declared(styles, ".fui-collapsible-panel", MOVES);
  assert.equal(panel.transition, `height ${time}, opacity ${time}, overflow 0s var(--fui-opening) allow-discrete`);
  assert.deepEqual(declared(styles, ".fui-collapsible-panel:is([data-starting-style], [data-ending-style])", MOVES), closed);
  const details = declared(styles, ".fui-disclosure::details-content", MOVES, GROWS);
  assert.deepEqual({ height: details.height, overflow: details.overflow, opacity: details.opacity }, closed);
  assert.match(details.transition!, new RegExp(`^height ${time.replace(/[()]/g, "\\$&")}, opacity ${time.replace(/[()]/g, "\\$&")}, content-visibility`));
  assert.equal(declared(styles, ".fui-disclosure-chevron", MOVES).transition, `rotate ${time}`);
  assert.equal(declared(styles, ".fui-accordion", MOVES)["--fui-opening"], "var(--fui-duration)");
  assert.equal(declared(styles, ".fui-accordion[data-instant]", MOVES)["--fui-opening"], "0s");
  for (const rule of styleRules(styles)) {
    const moves = rule.declarations.filter(([property]) => /^(transition|animation|translate|filter)/.test(property));
    if (moves.length > 0) assert.ok(rule.at.some((query) => query.includes(MOVES)), rule.selectors.join(", "));
  }
});

test("a chevron follows forced colours, where an icon with an ink of its own would keep it", () => {
  assert.equal(declared(styles, ".fui-disclosure-chevron")["forced-color-adjust"], "auto");
});

test("the reset of a collapsible's trigger gives way to any class a host puts on it", () => {
  assert.equal(declared(styles, ":where(.fui-collapsible-trigger)").border, "0");
  assert.deepEqual(styleRules(styles).filter(({ selectors }) => selectors.includes(".fui-collapsible-trigger")), []);
});

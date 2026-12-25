import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { accountsCases, hostedApi, never } from "./accounts-cases";
import { has, heard, leftInEnglish, said } from "./accounts-words";
import {
  ApiKeyFields,
  ApiKeyForm,
  BalanceCard,
  ConsumptionView,
  HostedMigration,
  LinkedAccountUsage,
  MigrationReviewDetails,
  ObservationStatus,
  PrivateHistoryView,
  ProviderCard,
  ProviderIcon,
  ProviderReadings,
  ResetInventory,
  RoutingExplanation,
  RoutingPolicyForm,
  SynchronizedAccounts,
  SynchronizedConsumption,
  type MetricLine,
} from "../../packages/ai-ui/src/index";
import {
  apiKeyFieldsLabels,
  apiKeyFormLabels,
  balanceCardLabels,
  consumptionViewLabels,
  hostedMigrationLabels,
  linkedAccountUsageLabels,
  migrationReviewLabels,
  observationStatusLabels,
  privateHistoryLabels,
  providerCardLabels,
  resetInventoryLabels,
  routingExplanationLabels,
  routingPolicyFormLabels,
  synchronizedAccountsLabels,
  synchronizedConsumptionLabels,
  withWords,
  type AccountsLabels,
} from "../../packages/ai-ui/src/accounts-labels";
import { LabelsProvider } from "../../packages/ui/src/labels";
import { plural } from "../../packages/ui/src/format";
import { es } from "../../stories/accounts-es";
import {
  BALANCE,
  EMPTY_REPORT,
  GROK_PROVIDER,
  MIGRATION_REVIEW,
  NOW,
  REPORT,
  RESET_CREDITS,
  SYNCHRONIZED,
} from "../../stories/accounts-fixtures";
import { family, styleRules } from "./read-styles";

// The markup of every piece in its states, frozen byte for byte, so that a change to one is seen in the diff of a file. The
// files under __baselines__/accounts are written from what is rendered when a change is meant, and are the same in every zone.
const directory = new URL("./__baselines__/accounts/", import.meta.url);
/** A clock and a zone, for what is written with them. */
const UTC = { now: NOW, timeZone: "UTC" } as const;

test("every piece of the family renders what its file under __baselines__ holds", () => {
  const drifted: string[] = [];
  for (const item of accountsCases) {
    const expected = readFileSync(new URL(`${item.id}.html`, directory), "utf8").replace(/\n$/, "");
    const actual = renderToStaticMarkup(item.element);
    if (actual !== expected) drifted.push(item.id);
  }
  assert.deepEqual(drifted, []);
});

test("the baselines cover every piece that has words, with the states its props allow", () => {
  const ids = accountsCases.map((item) => item.id);
  for (const name of [
    "routing-explanation",
    "routing-policy-form",
    "reset-inventory",
    "observation-status",
    "balance-card",
    "provider-card",
    "synchronized-accounts",
    "linked-account-usage",
    "synchronized-consumption",
    "consumption-view",
    "private-history-view",
    "api-key-form",
    "api-key-fields",
    "hosted-migration",
    "migration-review-details",
  ])
    assert.ok(ids.includes(name), `no baseline for ${name}`);
  // Nor an orphan on disk: a file nobody reads guards nothing.
  assert.deepEqual(
    readdirSync(directory).map((file) => file.replace(/\.html$/, "")).sort(),
    [...ids].sort(),
  );
});

test("a count chooses its form in the language it is told, English when it is not", () => {
  const forms = { one: "credit expires", other: "credits expire" };
  assert.equal(plural(1, forms), "credit expires");
  assert.equal(plural(0, forms), "credits expire");
  assert.equal(plural(2, forms), "credits expire");
  // French counts zero with the singular; Arabic has its own forms.
  assert.equal(plural(0, forms, "fr"), "credit expires");
  assert.equal(plural(2, forms, "fr"), "credits expire");
  assert.equal(plural(2, forms, ["ar"]), "credits expire");
});

// ---------------------------------------------------------------- what the pieces say

const CASE = (id: string) => accountsCases.find((item) => item.id === id)!.element;

test("the readings of a provider go into a card of the host as the provider's own card has them", () => {
  // The ids that React makes up depend on the place in the tree.
  const html = (element: ReactElement) => renderToStaticMarkup(element).replace(/_R_\w*_/g, "");
  const given = { labels: { noLimit: "No limit given" }, provider: { ...GROK_PROVIDER, resetInventory: RESET_CREDITS }, ...UTC };
  const alone = html(<ProviderReadings {...given} />);
  assert.ok(html(<ProviderCard {...given} />).includes(alone));
  assert.match(alone, /^<div class="fb-readings"><div class="fb-limit">/);
  assert.doesNotMatch(alone, /fui-card|<h\d|Grok/);
  assert.match(html(<ProviderReadings className="host" id="work" provider={GROK_PROVIDER} />), /^<div id="work" class="fb-readings host">/);
});

test("a heading level a host asks for is the one it gets, and the headings inside follow it", () => {
  const html = (element: ReactElement) => renderToStaticMarkup(element);
  assert.match(html(CASE("provider-card")), /<h2 [^>]*>Grok<\/h2>/);
  assert.match(html(<ProviderCard headingLevel={4} provider={GROK_PROVIDER} />), /<h4 [^>]*>Grok<\/h4>/);
  assert.match(html(<SynchronizedAccounts headingLevel={3} accounts={SYNCHRONIZED} />), /<h3 class="fui-section-title">Accounts from your machines<\/h3>/);
  assert.match(html(<SynchronizedAccounts accounts={SYNCHRONIZED} headingLevel={3} includeLinked />), /<h4 class="fb-subtitle">Local log history<\/h4>/);
  // The provider is at two unless it is told otherwise, whatever the section's own level.
  assert.match(html(<SynchronizedAccounts headingLevel={3} accounts={SYNCHRONIZED} includeLinked />), /<h2 [^>]*>Grok<\/h2>/);
  assert.match(html(<SynchronizedAccounts accounts={SYNCHRONIZED} includeLinked providerHeadingLevel={3} />), /<h3 [^>]*>Grok<\/h3>/);
  assert.match(html(<ConsumptionView headingLevel={3} report={REPORT} />), /<h3 [^>]*>Consumption breakdown<\/h3>/);
  assert.match(html(<ConsumptionView headingLevel={3} report={EMPTY_REPORT} />), /<h4 [^>]*>No recorded usage in this period<\/h4>/);
  // On its own it is a page, and what it shows is a section of it.
  assert.match(html(CASE("synchronized-consumption")), /<h1 class="fui-page-title">Local consumption<\/h1>.*<h2 class="fui-section-title">Consumption breakdown/);
  assert.match(html(<SynchronizedConsumption headingLevel={2} load={never} />), /<h2 class="fui-section-title">Local consumption<\/h2>.*<h3 [^>]*>Consumption breakdown/);
  assert.match(html(<PrivateHistoryView description="" fetchPage={never} headingLevel={3} />), /<h3 class="fui-section-title">Private history<\/h3>/);
  assert.match(html(<ApiKeyForm onSave={async () => {}} headingLevel={4} />), /<h4 [^>]*class="fui-card-title"[^>]*>Connect with an API key<\/h4>/);
  assert.match(html(CASE("hosted-migration")), /<h1 class="fui-page-title">Account migration<\/h1>.*<h2 [^>]*>Sessions<\/h2>/);
  const migration = <HostedMigration api={hostedApi} authorize={() => null} headingLevel={2} origin="https://relay.example.com" />;
  assert.match(html(migration), /<h2 class="fui-section-title">Account migration<\/h2>.*<h3 [^>]*>Sessions<\/h3>/);
});

test("a class name and any other prop reach the root, merged with the piece's own", () => {
  const root = (element: ReactElement) => renderToStaticMarkup(element).slice(0, 260);
  for (const [id, own] of [
    ["routing-explanation", "fb-muted"],
    ["routing-policy-form", "fb-form"],
    ["reset-inventory", "fb-observation"],
    ["balance-card", "fb-observation"],
    ["provider-card", "fui-card"],
    ["synchronized-accounts", ""],
    ["linked-account-usage", "fui-disclosure"],
    ["consumption-view", "fb-consumption"],
    ["synchronized-consumption", "fb-stack"],
    ["private-history-view", "fb-history"],
    ["api-key-form", "fui-card"],
    ["api-key-fields", "fb-form"],
    ["hosted-migration", "fb-form"],
    ["migration-review-details", "fb-form"],
  ] as const) {
    const html = root(clone(CASE(id), { className: "mine", "data-testid": "root" }));
    assert.match(html, new RegExp(`class="[^"]*${own}[^"]*mine`), `${id} does not merge the class name`);
    assert.match(html, /data-testid="root"/, `${id} drops the rest of the props`);
  }
});

test("a locale the host gives is the one every number and date is written in", () => {
  const html = (element: ReactElement) => renderToStaticMarkup(element);
  assert.match(html(<BalanceCard observation={BALANCE} />), /\$12\.34/);
  assert.match(html(<BalanceCard locale="es" observation={BALANCE} />), /12,34\sUS\$/);
  assert.match(html(<ObservationStatus observation={BALANCE} {...UTC} />), /Updated <time[^>]*>8:55 AM<\/time>/);
  assert.match(html(<ObservationStatus locale="es" observation={BALANCE} {...UTC} />), /<time[^>]*>08:55<\/time>/);
  assert.match(html(<ConsumptionView report={REPORT} />), />322,560</);
  assert.match(html(<ConsumptionView locale="es" report={REPORT} />), />322\.560</);
  assert.match(html(<ConsumptionView locale="es" report={REPORT} />), /2,56\sUS\$/);
  assert.match(html(<SynchronizedAccounts accounts={SYNCHRONIZED} includeLinked />), />293,260<.*>\$2\.31<.*>Mar 10, 2026</);
  assert.match(html(<SynchronizedAccounts accounts={SYNCHRONIZED} includeLinked locale="es" />), />293\.260<.*>2,31\sUS\$<.*>10 mar 2026</);
  assert.match(html(<ProviderCard provider={GROK_PROVIDER} {...UTC} />), />Resets Saturday at <time[^>]*>9:00 AM</);
  assert.match(html(<ProviderCard locale="es" provider={GROK_PROVIDER} {...UTC} />), /sábado at <time[^>]*>09:00</);
  assert.match(html(<ProviderCard locale="es" provider={GROK_PROVIDER} {...UTC} />), />42\s%</);
});

test("a limit says how much of it is used, of how much, and when it comes back", () => {
  const limit = (line: object) => renderToStaticMarkup(<ProviderCard provider={{ ...GROK_PROVIDER, lines: [{ ...GROK_PROVIDER.lines[0]!, ...line } as MetricLine] }} {...UTC} />);
  const count = { format: { kind: "count", suffix: "requests" }, label: "Fast requests", limit: 500, used: 390 };
  assert.match(limit(count), /role="meter"[^>]*data-tone="warning"|data-tone="warning"[^>]*role="meter"/);
  assert.match(limit(count), />78%</);
  assert.match(limit(count), />390 of 500 requests</);
  assert.match(limit({ ...count, used: 460 }), /data-tone="danger"/);
  assert.match(limit({ format: { kind: "dollars" }, limit: 120, used: 18.5 }), />\$18\.50 of \$120\.00</);
  // A percentage is its own limit: it says the figure once, whatever limit the provider sends with it.
  assert.doesNotMatch(limit({}), / of /);
  assert.match(limit({ limit: 0 }), />42%</);
  // Without a limit there is no bar to draw: a full one, or an empty one, would be a claim.
  for (const unknown of [0, null]) {
    const html = limit({ ...count, limit: unknown });
    assert.doesNotMatch(html, /role="meter"/);
    assert.match(html, />390 requests</);
    assert.match(html, />Limit not reported</);
  }
  const silent = limit({ ...count, used: null });
  assert.doesNotMatch(silent, /role="meter"/);
  assert.match(silent, />Not reported</);
});

test("a reset goes by the hour today, by its day in the week ahead, and by its date beyond it or once it has passed", () => {
  // Only the hour is in the element that never breaks: the words of the sentence go over as many lines as they need.
  const resets = (after: number, timeZone = "UTC", now: number | null = NOW) =>
    />(Resets [^<]*)<time[^>]*>([^<]*)</
      .exec(
        renderToStaticMarkup(
          <ProviderCard
            now={now}
            provider={{ ...GROK_PROVIDER, lines: [{ ...GROK_PROVIDER.lines[0]!, resetsAt: new Date(NOW + after).toISOString() } as MetricLine] }}
            timeZone={timeZone}
          />,
        ),
      )
      ?.slice(1)
      .join("");
  const HOUR = 3_600_000;
  // NOW is a Thursday, at 9:00 in UTC and at 18:00 in Tokyo.
  assert.equal(resets(5 * HOUR), "Resets at 2:00 PM");
  assert.equal(resets(20 * HOUR), "Resets Friday at 5:00 AM");
  assert.equal(resets(7 * HOUR), "Resets at 4:00 PM");
  assert.equal(resets(7 * HOUR, "Asia/Tokyo"), "Resets Friday at 1:00 AM");
  assert.equal(resets(6 * 24 * HOUR - 1), "Resets Wednesday at 8:59 AM");
  assert.equal(resets(6 * 24 * HOUR), "Resets Mar 18 at 9:00 AM");
  assert.equal(resets(365 * 24 * HOUR), "Resets Mar 12, 2027 at 9:00 AM");
  assert.equal(resets(-HOUR), "Resets Mar 12 at 8:00 AM");
  assert.equal(resets(5 * HOUR, "UTC", null), "Resets Mar 12 at 2:00 PM");
  assert.doesNotMatch(renderToStaticMarkup(<ProviderCard provider={{ ...GROK_PROVIDER, lines: [{ ...GROK_PROVIDER.lines[0]!, resetsAt: "soon" } as MetricLine] }} />), /Resets/);
});

test("an account of another machine says where its reading comes from, how old it is, and only among linked ones whose it is", () => {
  const text = (element: ReactElement) => renderToStaticMarkup(element).replace(/<svg.*?<\/svg>/g, "").replace(/<[^>]*>/g, "|").replace(/\|+/g, "|");
  const [linked, unlinked] = SYNCHRONIZED;
  assert.match(text(<SynchronizedAccounts accounts={[linked!, unlinked!]} includeLinked {...UTC} />), /\|grok-cli\|Installation 4f2a9c1e\|Verified identity match\|Updated \|8:56 AM\|/);
  // On its own the section leaves out what the host has, and then nobody has to be told that the others are not linked.
  const alone = text(<SynchronizedAccounts accounts={[linked!, unlinked!]} {...UTC} />);
  assert.doesNotMatch(alone, /Grok|Verified identity match|Usage synchronized/);
  assert.match(alone, /\|codex-cli\|Installation b81d03a2\|Last known reading\|Updated \|Mar 11, 7:00 AM\|/);
  const after = (minutes: number) => text(<SynchronizedAccounts accounts={[unlinked!]} now={unlinked!.observed_at_ms + minutes * 60_000} timeZone="UTC" />);
  assert.doesNotMatch(after(15), /Last known reading/);
  assert.match(after(16), /Last known reading/);
  assert.doesNotMatch(text(<SynchronizedAccounts accounts={[unlinked!]} />), /Last known reading/, "a server has no clock to say it by");
  assert.equal(renderToStaticMarkup(<SynchronizedAccounts accounts={[linked!]} />), "");
});

test("the days of a local log are a table with a name for each column", () => {
  const html = renderToStaticMarkup(CASE("synchronized-accounts-linked"));
  assert.deepEqual([...html.matchAll(/<th scope="col"[^>]*>([^<]*)</g)].map((match) => match[1]), ["Date", "Tokens", "Estimated cost"]);
  assert.doesNotMatch(html, /<th>/);
});

test("the breakdown names its columns for what it groups by, its rows are headings, and a day is the same one in every zone", () => {
  const table = (report = REPORT) => renderToStaticMarkup(<ConsumptionView report={report} />).match(/<table.*<\/table>/)![0];
  assert.deepEqual([...table().matchAll(/<th scope="col"[^>]*>([^<]*)</g)].map((match) => match[1]), ["Day", "Tokens", "Known cost"]);
  assert.deepEqual([...table().matchAll(/<th scope="row"[^>]*><bdi>([^<]*)</g)].map((match) => match[1]), ["Mar 10, 2026", "Mar 11, 2026"]);
  assert.match(table(), /^<table[^>]*aria-label="Consumption breakdown"/);
  // A cost that lacks data says so before the figure, so that the figures share their edge.
  assert.match(table(), />partial<\/span>\$0\.78</);
  assert.equal(table().match(/>partial</g)!.length, 1);
  // A key that is no date is shown as it came.
  assert.match(table({ ...REPORT, daily: [{ ...REPORT.daily[0]!, key: "Unknown" }] }), />Unknown</);
});

test("the state of a source is a word with its tone, and only a source that says more has a second line", () => {
  const html = renderToStaticMarkup(<ConsumptionView report={REPORT} />);
  const states = [...html.matchAll(/data-tone="(\w+)"[^>]*>(?:<[^>]*>)*([^<]+)</g)].map(([, tone, word]) => [tone, word]);
  assert.deepEqual(states, [["success", "Ready"], ["warning", "Partial"], ["warning", "Needs connection"]]);
  assert.equal(html.match(/One day could not be read\./g)!.length, 1);
  assert.doesNotMatch(html, /[—·]/);
  assert.doesNotMatch(renderToStaticMarkup(<ConsumptionView report={EMPTY_REPORT} />), /Source status/, "a list of nothing has no line to open it");
});

test("the provider's own lines about reset credits go when the inventory says the same", () => {
  const lines: MetricLine[] = [
    { type: "text", kind: "plan", label: "Limit reset credits", value: "2 available" },
    { type: "text", kind: "plan", label: "Reset 1 expires", value: "2026-03-12T12:00:00Z" },
    { type: "text", kind: "plan", label: "Plan renews", value: "Mar 31" },
  ];
  const alone = renderToStaticMarkup(<ProviderCard provider={{ ...GROK_PROVIDER, lines }} />);
  assert.match(alone, /Reset 1 expires/);
  const beside = renderToStaticMarkup(<ProviderCard provider={{ ...GROK_PROVIDER, lines, resetInventory: RESET_CREDITS }} />);
  assert.doesNotMatch(beside, /Reset 1 expires/);
  assert.match(beside, /Plan renews/);
  assert.equal(beside.match(/>Limit reset credits</g)?.length, 1);
});

test("a clock the host gives replaces the one a server cannot read", () => {
  const withNow = renderToStaticMarkup(<ResetInventory observation={RESET_CREDITS} {...UTC} />);
  assert.match(withNow, />2 available</);
  assert.match(withNow, /Next expiry<\/dt><dd><time[^>]*>12:00 PM</);
  assert.match(withNow, /1 reset credit expires within 24 hours\./);
  // The server reads no clock, and what it shows says so. The line of the next expiry has its place, and its date is hidden.
  const without = renderToStaticMarkup(<ResetInventory observation={RESET_CREDITS} />);
  assert.match(without, />2 last reported</);
  assert.match(without, /Next expiry<\/dt><dd><time[^>]*style="visibility:hidden"/);
  assert.doesNotMatch(without, /expires within/);
  const later = renderToStaticMarkup(<ResetInventory now={NOW + 4 * 3_600_000} observation={{ ...RESET_CREDITS, observedAtMs: NOW + 4 * 3_600_000 }} timeZone="UTC" />);
  assert.match(later, /A credit has expired since this reading/);
  assert.match(later, /Reset 1<\/dt><dd>Expired <time[^>]*>12:00 PM</);
  assert.match(later, /Next expiry<\/dt><dd><time[^>]*>Mar 13, 3:00 PM</);
  const two = renderToStaticMarkup(
    <ResetInventory
      now={NOW}
      observation={{
        ...RESET_CREDITS,
        value: {
          available: 2,
          detailsComplete: true,
          credits: [
            { validFromMs: null, expiresAtMs: NOW + 3_600_000 },
            { validFromMs: null, expiresAtMs: NOW + 7_200_000 },
          ],
        },
      }}
    />,
  );
  assert.match(two, /2 reset credits expire within 24 hours\./);
});

test("some of a group of words can be given, and the ones left out keep their default", () => {
  const groups: string[] = [];
  for (const [name, defaults] of labelRenders())
    for (const [group, words] of Object.entries(defaults) as Array<[string, Record<string, unknown>]>) {
      if (typeof words !== "object") continue;
      groups.push(`${name}.${group}`);
      for (const key of Object.keys(words)) {
        const merged = withWords(defaults, { [group]: { [key]: "otra" } }) as Record<string, Record<string, unknown>>;
        assert.deepEqual(merged, { ...defaults, [group]: { ...words, [key]: "otra" } }, `${name}.${group}.${key}`);
      }
      assert.deepEqual(withWords(defaults, { [group]: undefined }), defaults, `${name}.${group} is not given when it is undefined`);
    }
  assert.deepEqual(groups, [
    "ResetInventory.expiry",
    "ResetInventory.status",
    "BalanceCard.status",
    "ProviderCard.reset",
    "SynchronizedAccounts.provider",
    "SynchronizedAccounts.status",
    "ConsumptionView.groupOptions",
    "ConsumptionView.groupHeadings",
    "ConsumptionView.states",
    "PrivateHistoryView.kinds",
    "HostedMigration.directions",
    "HostedMigration.sessionDirections",
    "HostedMigration.reviewLabels",
    "HostedMigration.phases",
  ]);
  const html = renderToStaticMarkup(<ConsumptionView labels={{ states: { partial: "a medias" } }} report={REPORT} />);
  assert.match(html, /a medias/);
  assert.match(html, /Needs connection/);
});

test("a provider sets the words of the whole family once, and a piece's own labels win over it", () => {
  for (const [name, defaults, element] of labelRenders()) {
    const piece = (name[0]!.toLowerCase() + name.slice(1)).replace(/View$|Details$/, (end) => (name === "ConsumptionView" ? end : "")) as keyof AccountsLabels;
    const words = marked(defaults);
    const provided = renderToStaticMarkup(<LabelsProvider labels={{ accounts: { [piece]: words } }}>{element({})}</LabelsProvider>);
    assert.equal(provided, renderToStaticMarkup(element(words)), `${name} does not read accounts.${piece}`);
  }
  const Balance = (props: { labels?: { title?: string } }) => (
    <LabelsProvider labels={{ accounts: { balanceCard: { title: "Saldo", available: "Disponible" }, observationStatus: { updated: (time) => `Leído ${time}` } } }}>
      <BalanceCard {...props} observation={BALANCE} />
    </LabelsProvider>
  );
  assert.match(renderToStaticMarkup(<Balance />), /aria-label="Saldo"/);
  assert.match(renderToStaticMarkup(<Balance labels={{ title: "Crédito" }} />), /aria-label="Crédito".*Disponible/);
  assert.match(renderToStaticMarkup(<Balance />), /Leído /, "a piece inside another reads its own key");
});

test("every word is a label: a marked set of labels leaves no English behind", () => {
  for (const [name, defaults, element] of labelRenders()) {
    const html = renderToStaticMarkup(element(marked(defaults)));
    // Between the marks, so that a mark that is named as its own word cannot hide a default.
    const text = heard(html).replace(/«[^»]*»/g, "«»");
    assert.deepEqual(said(defaults).filter((words) => words.length > 3 && has(text, words)), [], `${name} still says its default`);
    assert.match(html, /«/, `${name} renders nothing from the labels it was given`);
  }
});

test("a page that says the family's words in Spanish, once, has no English one left in any piece", () => {
  for (const { id, element } of accountsCases) {
    const page = renderToStaticMarkup(<LabelsProvider labels={{ accounts: es }} locale="es">{element}</LabelsProvider>);
    assert.deepEqual(leftInEnglish(heard(page)), [], id);
  }
  assert.ok(leftInEnglish(heard(renderToStaticMarkup(CASE("api-key-form")))).length > 5, "and it would be seen if it had");
});

test("a provider's mark is as large as it is asked to be, or as the host's styles say, and no rule of ours paints it", () => {
  const icon = (props: object) => renderToStaticMarkup(<ProviderIcon provider="grok" {...props} />);
  assert.match(icon({}), /^<span aria-hidden="true" class="fb-provider-icon"><svg [^>]*><title>Grok</);
  assert.match(icon({ size: 16, className: "mine", id: "mark", style: { opacity: 0.5 } }), /^<span aria-hidden="true" id="mark" class="fb-provider-icon mine" style="inline-size:16px;block-size:16px;opacity:0\.5">/);
  assert.match(icon({ provider: "mystery" }), /<svg data-icon="fallback"/);
  const painted = styleRules(family("ai-ui", "accounts"))
    .filter((rule) => rule.selectors.some((selector) => selector.includes(".fb-provider-icon")))
    .flatMap((rule) => rule.declarations.map(([property]) => property));
  assert.deepEqual([...new Set(painted)].sort(), ["block-size", "display", "flex", "inline-size"]);
});

test("the accounts rules are logical, take their colours from the tokens, and each has a piece that uses it", () => {
  const accounts = family("ai-ui", "accounts");
  const lines = styleRules(accounts).flatMap((rule) => rule.declarations.map((declaration) => declaration.join(": ")));
  assert.deepEqual(lines.filter((line) => /^(((margin|padding)-)?(left|right)|(max|min)-(width|height)|border-top):|^text-align: (left|right)/.test(line)), []);
  assert.doesNotMatch(accounts, /#[0-9a-fA-F]{3,8}\b|rgba?\(|oklch\(/);
  const directory = new URL("../../packages/ai-ui/src/", import.meta.url);
  const sources = readdirSync(directory).filter((file) => file.endsWith(".tsx")).map((file) => readFileSync(new URL(file, directory), "utf8")).join("\n");
  const unused = new Set(accounts.match(/fb-[a-z-]+/g)!.filter((name) => !new RegExp(`${name}(?![a-z-])`).test(sources)));
  // ai-relay writes this one in its own forms, with `.fb-form` and `.fb-muted`.
  assert.deepEqual([...unused], ["fb-error"]);
});

// ---------------------------------------------------------------- helpers

function clone(element: ReactElement, props: Record<string, unknown>): ReactElement {
  return { ...(element as { props: Record<string, unknown> }), props: { ...element.props, ...props } } as unknown as ReactElement;
}

/** The defaults of a labels object, with every word replaced by a mark: what a host's translation does. */
function marked<T extends object>(defaults: T): T {
  return new Proxy(defaults, {
    get(target, property) {
      const value = (target as Record<PropertyKey, unknown>)[property];
      if (typeof property === "symbol") return value;
      if (typeof value === "function") return () => `«${String(property)}»`;
      if (value !== null && typeof value === "object") return marked(value as object);
      return `«${String(property)}»`;
    },
  }) as T;
}

function labelRenders(): Array<[string, object, (labels: object) => ReactElement]> {
  return [
    ["RoutingExplanation", routingExplanationLabels, (labels) => <RoutingExplanation labels={labels as never} />],
    [
      "RoutingPolicyForm",
      routingPolicyFormLabels,
      (labels) => <RoutingPolicyForm enabled labels={labels as never} onSave={async () => {}} pending={false} provider="Grok" threshold={80} />,
    ],
    ["ResetInventory", resetInventoryLabels, (labels) => <ResetInventory labels={labels as never} now={NOW} observation={RESET_CREDITS} />],
    ["ObservationStatus", observationStatusLabels, (labels) => <ObservationStatus labels={labels as never} observation={BALANCE} />],
    ["BalanceCard", balanceCardLabels, (labels) => <BalanceCard labels={labels as never} observation={BALANCE} />],
    ["ProviderCard", providerCardLabels, (labels) => <ProviderCard labels={labels as never} provider={{ ...PROVIDER_WITH_ERROR_FOR_LABELS, resetInventory: RESET_CREDITS }} />],
    ["SynchronizedAccounts", synchronizedAccountsLabels, (labels) => <SynchronizedAccounts accounts={SYNCHRONIZED} labels={labels as never} />],
    ["LinkedAccountUsage", linkedAccountUsageLabels, (labels) => <LinkedAccountUsage accounts={SYNCHRONIZED} labels={labels as never} />],
    ["ConsumptionView", consumptionViewLabels, (labels) => <ConsumptionView labels={labels as never} report={REPORT} />],
    [
      "SynchronizedConsumption",
      synchronizedConsumptionLabels,
      (labels) => <SynchronizedConsumption labels={labels as never} load={never} viewLabels={marked(consumptionViewLabels)} />,
    ],
    ["PrivateHistoryView", privateHistoryLabels, (labels) => <PrivateHistoryView description="" fetchPage={never} labels={labels as never} />],
    ["ApiKeyForm", apiKeyFormLabels, (labels) => <ApiKeyForm labels={labels as never} onSave={async () => {}} />],
    ["ApiKeyFields", apiKeyFieldsLabels, (labels) => <ApiKeyFields alias="" labels={labels as never} onAliasChange={() => {}} onProviderChange={() => {}} provider="openai" />],
    ["HostedMigration", hostedMigrationLabels, (labels) => <HostedMigration api={hostedApi} authorize={() => null} labels={labels as never} now={NOW} origin="https://relay.example.com" />],
    ["MigrationReviewDetails", migrationReviewLabels, (labels) => <MigrationReviewDetails labels={labels as never} review={MIGRATION_REVIEW} />],
  ];
}

const PROVIDER_WITH_ERROR_FOR_LABELS = {
  providerId: "grok",
  displayName: "Grok",
  plan: "SuperGrok",
  lines: [
    { type: "progress" as const, kind: "quota" as const, label: "Weekly limit", used: 42.4, limit: 100, format: { kind: "percent" as const }, resetsAt: "2026-03-14T17:00:00Z" },
    { type: "text" as const, kind: "error" as const, label: "Quota", value: "The provider did not answer." },
  ],
};

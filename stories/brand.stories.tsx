import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProductLockup } from "@fabrials/ui";
import { Block, Page } from "./story-frame";

const meta = {
  title: "Foundations/Brand",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const surfaces = [
  ["Page", "--background"],
  ["Plate", "--card"],
  ["Menu and dialog", "--popover"],
  ["Sidebar", "--sidebar"],
  ["Well of a field", "--fui-field"],
  ["Neutral fill", "--fui-fill"],
  ["Hairline", "--fui-separator"],
  ["Edge of a field", "--fui-control-border"],
] as const;

const inks = [
  ["Text", "--foreground"],
  ["Second text", "--muted-foreground"],
  ["Main button", "--primary"],
  ["Stormlight", "--brand"],
  ["Link", "--brand-ink"],
  ["Success", "--fui-success-ink"],
  ["Warning", "--fui-warning-ink"],
  ["Danger", "--fui-danger-ink"],
] as const;

const series = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6"];

const type = [
  ["Title of a public page", "--fui-text-display", "Install Spanreed", "display"],
  ["Figure", "--fui-text-figure", "$1,284.40", "display"],
  ["Page title", "--fui-text-page", "Accounts", "display"],
  ["Dialog title", "--fui-text-lg", "Unlink this machine?", "display"],
  ["Section and card title", "--fui-text-md", "Cost at list price", "title"],
  ["Text", "--fui-text-sm", "Its 3 proxy keys use another account until you sign in again.", "text"],
  ["Small control", "--fui-text-control", "Sign in again", "control"],
  ["Small text", "--fui-text-xs", "Updated 4 minutes ago", "text"],
] as const;

const corners = [
  ["Key or tag", "--fui-radius-xs", "2 px"],
  ["Plate or chip", "--fui-radius-plate", "4 px"],
  ["Control or menu", "--fui-radius-md", "6 px"],
  ["Dialog or sheet", "--fui-radius-2xl", "8 px"],
] as const;

function Swatches({ colours }: { colours: readonly (readonly [string, string])[] }) {
  return (
    <div className="catalogue-swatches">
      {colours.map(([label, token]) => (
        <figure className="catalogue-swatch" key={token}>
          <span style={{ background: `var(${token})` }} />
          <figcaption>
            {label}
            <code>{token}</code>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function TokensDemo() {
  return (
    <Page title="Tokens" description="Each colour is one name with a light and a dark value. The toolbar over the page changes the theme." wide>
      <Block title="Surfaces">
        <Swatches colours={surfaces} />
      </Block>
      <Block title="Inks" description="Text reaches 4.5:1 on each surface above, in both themes.">
        <Swatches colours={inks} />
      </Block>
      <Block title="Series of a chart" description="In this order. Each reaches 3:1 on a plate.">
        <div className="catalogue-series">
          {series.map((token, index) => (
            <span key={token} style={{ background: `var(${token})`, height: `${40 + index * 9}%` }}>
              <span className="fui-sr-only">{token}</span>
            </span>
          ))}
        </div>
      </Block>
      <Block title="Type" description="IBM Plex Sans, and its condensed cut for titles and figures. Plex Mono is for what is copied character by character.">
        <dl className="catalogue-type">
          {type.map(([label, token, sample, face]) => (
            <div key={token}>
              <dt>
                {label}
                <code>{token}</code>
              </dt>
              <dd data-face={face} style={{ fontSize: `var(${token})` }}>
                {sample}
              </dd>
            </div>
          ))}
          <div>
            <dt>
              Identifier
              <code>--fui-font-mono</code>
            </dt>
            <dd style={{ fontFamily: "var(--fui-font-mono)" }}>relay_7f3a2c</dd>
          </div>
        </dl>
      </Block>
      <Block title="Corners">
        <div className="catalogue-swatches">
          {corners.map(([label, token, size]) => (
            <figure className="catalogue-swatch" key={token}>
              <span style={{ background: "var(--fui-fill-press)", borderRadius: `var(${token})` }} />
              <figcaption>
                {label}, {size}
                <code>{token}</code>
              </figcaption>
            </figure>
          ))}
        </div>
      </Block>
      <Block title="Elevation" description="Two, for what floats. Nothing on the page casts a shadow.">
        <div className="catalogue-swatches">
          {[
            ["Menu", "--fui-shadow-md"],
            ["Dialog", "--fui-shadow-lg"],
          ].map(([label, token]) => (
            <figure className="catalogue-swatch" key={token}>
              <span style={{ background: "var(--popover)", boxShadow: `var(${token})`, borderColor: "var(--border)" }} />
              <figcaption>
                {label}
                <code>{token}</code>
              </figcaption>
            </figure>
          ))}
        </div>
      </Block>
    </Page>
  );
}

const products = [
  { product: "Fabrials" },
  { product: "Fabrials UI", tagline: "ui.fabrials.com" },
  { product: "ai-relay", tagline: "Operator console" },
  { product: "Spanreed", tagline: "Usage on this machine" },
  { product: "Open Email", tagline: "by Fabrials" },
];

function LockupsDemo() {
  return (
    <Page title="Product lockups" description="A name is enough. A second line is for a reader who has several of them open.">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Block key={size} title={size === "sm" ? "Small" : size === "lg" ? "Large" : "Default"}>
          <div className="catalogue-lockups">
            {products.map((item) => (
              <ProductLockup key={item.product} size={size} {...item} />
            ))}
          </div>
        </Block>
      ))}
    </Page>
  );
}

export const Tokens: Story = { render: () => <TokensDemo /> };
export const Lockups: Story = { render: () => <LockupsDemo /> };

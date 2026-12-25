import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  DirectionProvider,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavTab,
  NavTabs,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  ProductLockup,
  SiteHeader,
  Tabs as TabsRoot,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@fabrials/ui";
import { Block, Page } from "./story-frame";

const meta = {
  title: "Tests/Navigation",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** A width to live in, without a frame, so that every piece shows its own line beside the page's. */
function Column({ id, width, dir, children }: { id: string; width?: number; dir?: "rtl"; children: ReactNode }) {
  return (
    <div data-testid={id} dir={dir} style={{ width: "100%", maxWidth: width, minWidth: 0 }}>
      {dir ? <DirectionProvider direction={dir}>{children}</DirectionProvider> : children}
    </div>
  );
}

// ------------------------------------------------------------------------ Tabs

const sections = ["Mailboxes", "Appearance", "Identity", "Privacy", "Assistant", "Notifications", "Keyboard", "Advanced"];
const arabic = ["صناديق البريد", "المظهر", "الهوية", "الخصوصية"];

function TabsDemo({
  names = sections.slice(0, 4),
  start = names[1]!,
  label = "Settings sections",
  panel = (name: string) => `${name} settings.`,
  external,
  dir,
  list,
  orientation,
}: {
  names?: string[];
  start?: string;
  label?: string;
  panel?: (name: string) => string;
  external?: string;
  dir?: "rtl";
  list?: Omit<React.ComponentProps<typeof TabsList>, "children">;
  orientation?: "vertical";
}) {
  const [value, setValue] = useState(start);
  return (
    <>
      <TabsRoot value={value} onValueChange={(next) => setValue(String(next))} orientation={orientation} dir={dir}>
        <TabsList aria-label={label} {...list}>
          {names.map((name) => (
            <TabsTrigger key={name} value={name} disabled={name === "Privacy" && orientation !== "vertical"}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        {names.map((name) => (
          <TabsContent key={name} value={name}>
            {panel(name)}
          </TabsContent>
        ))}
      </TabsRoot>
      {external ? (
        <Button variant="secondary" size="sm" style={{ marginTop: "var(--fui-space-3)" }} onClick={() => setValue(external)}>
          Select {external} from outside
        </Button>
      ) : null}
    </>
  );
}

export const Tabs: Story = {
  render: () => (
    <Page title="Tabs" description="The word of a line tab, the line under it and its panel start on one line.">
      <Block title="Line">
        <Column id="line">
          <TabsDemo />
        </Column>
        <Column id="line-rtl" dir="rtl">
          <TabsDemo names={arabic} label="الأقسام" panel={(name) => `إعدادات ${name}.`} dir="rtl" />
        </Column>
      </Block>
      <Block title="Segments">
        <Column id="segments">
          <TabsDemo list={{ variant: "segmented" }} label="Segmented sections" />
        </Column>
      </Block>
      <Block title="Beside the panel" description="A column of rows, segments too; on a phone it is above the panel.">
        <Column id="vertical" width={720}>
          <TabsDemo names={sections} start="Identity" label="Sections of a rail" orientation="vertical" />
        </Column>
        <Column id="vertical-rtl" width={720} dir="rtl">
          <TabsDemo names={arabic} label="أقسام جانبية" panel={(name) => `إعدادات ${name}.`} list={{ variant: "segmented" }} orientation="vertical" dir="rtl" />
        </Column>
      </Block>
      <Block title="Links" description="Each tab is a page of its own; a count is beside its word.">
        <Column id="links">
          <NavTabs label="Account sections">
            <NavTab href="#overview" current>
              Overview
            </NavTab>
            <NavTab href="#keys" count={3}>
              Keys
            </NavTab>
            <NavTab href="#usage" count="1,204">
              Usage
            </NavTab>
          </NavTabs>
        </Column>
      </Block>
      <Block title="One line that scrolls" description="No scrollbar; the chosen tab is kept in view. The last one scrolls only on a narrow screen.">
        <Column id="strip" width={358}>
          <TabsDemo names={sections} start="Notifications" label="Sections of a strip" list={{ scrollable: true }} external="Mailboxes" />
        </Column>
        <Column id="strip-rtl" width={358} dir="rtl">
          <TabsDemo names={[...arabic, "الإشعارات", "لوحة المفاتيح"]} start="الإشعارات" label="شريط الأقسام" panel={(name) => `إعدادات ${name}.`} list={{ scrollable: true }} dir="rtl" />
        </Column>
        <Column id="strip-narrow">
          <TabsDemo names={sections} start="Keyboard" label="Sections on a phone" list={{ scrollable: "narrow" }} />
        </Column>
        <Column id="strip-links" width={358}>
          <LinksDemo start="Keyboard" />
        </Column>
      </Block>
    </Page>
  ),
};

function LinksDemo({ start }: { start: string }) {
  const [current, setCurrent] = useState(start);
  return (
    <div className="catalogue-stack">
      <NavTabs label="Pages of a strip">
        {sections.map((name) => (
          <NavTab current={name === current} href={`#${name.toLowerCase()}`} key={name}>
            {name}
          </NavTab>
        ))}
      </NavTabs>
      <div>
        <Button onClick={() => setCurrent("Mailboxes")} size="sm" variant="outline">
          Go to Mailboxes
        </Button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------ Bars, trails and pages

function SiteMenu() {
  return (
    <NavigationMenu aria-label="Harbour">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Product</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#overview">Overview</NavigationMenuLink>
            <NavigationMenuLink href="#changelog">Changelog</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger aria-current="true">Resources</NavigationMenuTrigger>
          <NavigationMenuContent style={{ minWidth: "20rem" }}>
            <NavigationMenuLink href="#guides" active>
              Guides
            </NavigationMenuLink>
            <NavigationMenuLink href="#api">API reference</NavigationMenuLink>
            <NavigationMenuLink href="#examples">Examples</NavigationMenuLink>
            <NavigationMenuLink href="#status">Service status</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#pricing">Pricing</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#docs">Docs</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

/** The same trail with the separators a host writes, without them, and with one of its own. */
function Trail({ steps, separator }: { steps: string[]; separator?: ReactNode }) {
  return (
    <Breadcrumb aria-label={steps.join(", ")}>
      <BreadcrumbList>
        {steps.flatMap((step, index) => [
          ...(index > 0 && separator !== undefined ? [<BreadcrumbSeparator key={`${step} separator`}>{separator}</BreadcrumbSeparator>] : []),
          <BreadcrumbItem key={step}>
            {step === "…" ? (
              <BreadcrumbEllipsis />
            ) : index === steps.length - 1 ? (
              <BreadcrumbPage>{step}</BreadcrumbPage>
            ) : (
              <BreadcrumbLink href={`#${step}`}>{step}</BreadcrumbLink>
            )}
          </BreadcrumbItem>,
        ])}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function Pages({ label, current, words }: { label: string; current: 1 | 2 | 12; words?: { previous: string; next: string; more: string } }) {
  const page = (number: 1 | 2 | 3 | 12) => (
    <PaginationItem>
      <PaginationLink href={`#page-${number}`} isActive={number === current}>
        {number}
      </PaginationLink>
    </PaginationItem>
  );
  return (
    <Pagination aria-label={label}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious label={words?.previous} {...(current === 1 ? { "aria-disabled": true } : { href: "#previous" })} />
        </PaginationItem>
        {page(1)}
        {page(2)}
        {page(3)}
        <PaginationItem>
          <PaginationEllipsis label={words?.more} />
        </PaginationItem>
        {page(12)}
        <PaginationItem>
          <PaginationNext label={words?.next} {...(current === 12 ? { "aria-disabled": true } : { href: "#next" })} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export const Bars: Story = {
  render: () => (
    <Page title="Bars, trails and pages" description="Where you are is a fill in a bar and in a row of pages, and the ink of the last step in a trail.">
      <Block title="A header with links">
        <Column id="site-header">
          <SiteHeader
            sticky={false}
            brand={<ProductLockup product="Harbour" />}
            navigation={
              <>
                <a href="#product">Product</a>
                <a href="#pricing" aria-current="page">
                  Pricing
                </a>
                <a href="#docs">Docs</a>
              </>
            }
            actions={<Button size="sm">Sign in</Button>}
            mobileMenu={
              <Button size="sm" variant="ghost">
                Menu
              </Button>
            }
          />
        </Column>
      </Block>
      <Block title="A menu" description="Resources holds the current page, so its trigger is marked too.">
        <Column id="menu">
          <SiteMenu />
        </Column>
      </Block>
      <Block title="Trails">
        <Column id="trails">
          <div className="catalogue-stack">
            <Trail steps={["Projects", "…", "Lighthouse", "Usage"]} separator={null} />
            <Trail steps={["Mail", "Overview"]} />
          </div>
        </Column>
        <Column id="trail-narrow" width={220}>
          <div className="catalogue-stack">
            <Trail steps={["Projects", "Quarterly planning notes", "Lighthouse"]} separator={null} />
            <Trail steps={["Projects", "Quarterly planning notes for the harbour"]} />
          </div>
        </Column>
        <Column id="trail-rtl" dir="rtl">
          <Trail steps={["المشاريع", "المنارة", "الاستخدام"]} separator={null} />
        </Column>
      </Block>
      <Block title="Pages">
        <Column id="pages">
          <div className="catalogue-stack">
            <Pages label="First page" current={1} />
            <Pages label="Second page" current={2} />
            <Pages label="Last page" current={12} />
          </div>
        </Column>
        <Column id="pages-rtl" dir="rtl">
          <Pages label="صفحات" current={2} words={{ previous: "السابق", next: "التالي", more: "صفحات أخرى" }} />
        </Column>
      </Block>
    </Page>
  ),
};

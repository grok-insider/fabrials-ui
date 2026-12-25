import { useState, type CSSProperties, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Anchor, BarChart3, ChevronDown, FolderKanban, LayoutGrid, MoreHorizontal, Plus, Receipt, Settings, Users } from "lucide-react";
import {
  Badge,
  DirectionProvider,
  Input,
  PageHeader,
  ProductLockup,
  SectionHeader,
  Sidebar,
  SidebarAccount,
  SidebarClose,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSearch,
  SidebarTrigger,
  StatusDot,
  useSidebar,
} from "@fabrials/ui";

const meta = {
  title: "Tests/Sidebar",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Words = {
  brand: string;
  search: string;
  workspace: string;
  add: string;
  more: (row: string) => string;
  rows: { overview: string; projects: string; invoices: string; members: string; reports: string; settings: string };
  projects: [string, string];
  page: string;
  notes: string;
  toggle: string;
  navigation: { title: string; description: string; close: string };
};

const english: Words = {
  brand: "Harbour",
  search: "Search projects",
  workspace: "Workspace",
  add: "Add a project",
  more: (row) => `More for ${row}`,
  rows: { overview: "Overview", projects: "Projects", invoices: "Invoices", members: "Members", reports: "Reports", settings: "Settings" },
  projects: ["Lighthouse", "Breakwater"],
  page: "Page",
  notes: "Notes",
  toggle: "Toggle navigation",
  navigation: { title: "Navigation", description: "The sections of this workspace.", close: "Close navigation" },
};

const arabic: Words = {
  brand: "المرفأ",
  search: "ابحث في المشاريع",
  workspace: "مساحة العمل",
  add: "أضف مشروعاً",
  more: (row) => `المزيد: ${row}`,
  rows: { overview: "نظرة عامة", projects: "المشاريع", invoices: "الفواتير", members: "الأعضاء", reports: "التقارير", settings: "الإعدادات" },
  projects: ["المنارة", "كاسر الأمواج"],
  page: "الصفحة",
  notes: "ملاحظات",
  toggle: "أظهر التنقل أو أخفه",
  navigation: { title: "التنقل", description: "أقسام مساحة العمل.", close: "أغلق التنقل" },
};

// The sidebar is fixed to the window; a transform makes the frame its containing block, so several fit on one page.
const stage: CSSProperties = {
  position: "relative",
  blockSize: "27rem",
  overflow: "hidden",
  border: "1px solid var(--border)",
  borderRadius: "var(--fui-radius-lg)",
  transform: "translateZ(0)",
};
const fill: CSSProperties = { minHeight: 0, blockSize: "100%" };

function Rows({ words, route, onRoute, size, tooltips = false }: { words: Words; route: string; onRoute: (route: string) => void; size?: "default" | "sm" | "lg" | "touch"; tooltips?: boolean }) {
  const row = (id: keyof Words["rows"], icon: ReactNode, extra?: ReactNode, inside?: ReactNode) => (
    <SidebarMenuItem key={id}>
      <SidebarMenuButton isActive={route === id} onClick={() => onRoute(id)} size={size} tooltip={tooltips ? words.rows[id] : undefined}>
        {icon}
        <span>{words.rows[id]}</span>
        {inside}
      </SidebarMenuButton>
      {extra}
    </SidebarMenuItem>
  );
  const more = (id: keyof Words["rows"]) => (
    <SidebarMenuAction aria-label={words.more(words.rows[id])}>
      <MoreHorizontal aria-hidden />
    </SidebarMenuAction>
  );
  return (
    <SidebarMenu>
      {row("overview", <LayoutGrid aria-hidden />)}
      {row(
        "projects",
        <FolderKanban aria-hidden />,
        <>
          {more("projects")}
          <SidebarMenuSub>
            {words.projects.map((name, index) => (
              <SidebarMenuSubItem key={name}>
                <SidebarMenuSubButton href="#" isActive={index === 0 && route === "lighthouse"} onClick={(event) => event.preventDefault()} size={size === "sm" ? "sm" : "md"}>
                  <span>{name}</span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </>,
      )}
      {row("invoices", <Receipt aria-hidden />, <SidebarMenuBadge>12</SidebarMenuBadge>)}
      {row("members", <Users aria-hidden />, undefined, <SidebarMenuBadge>3</SidebarMenuBadge>)}
      {row("reports", <BarChart3 aria-hidden />, more("reports"))}
    </SidebarMenu>
  );
}

/** The product's name; folded to icons, its first letter. */
function Brand({ name }: { name: string }) {
  const { state, isMobile } = useSidebar();
  const folded = state === "collapsed" && !isMobile;
  return (
    <strong style={{ paddingInline: "var(--fui-space-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
      {folded ? (
        <>
          <span aria-hidden>{[...name][0]}</span>
          <span className="fui-sr-only">{name}</span>
        </>
      ) : (
        name
      )}
    </strong>
  );
}

function Shell({
  words = english,
  dir,
  side,
  collapsible = "offcanvas",
  defaultOpen = true,
  primary = false,
  sheetCloseButton = false,
}: {
  words?: Words;
  dir?: "rtl";
  side?: "left" | "right" | "start" | "end";
  collapsible?: "offcanvas" | "icon";
  defaultOpen?: boolean;
  /** The one sidebar of the page that answers Ctrl+B and remembers its state. */
  primary?: boolean;
  sheetCloseButton?: boolean;
}) {
  const [route, setRoute] = useState("overview");
  const shell = (
    <SidebarProvider defaultOpen={defaultOpen} keyboardShortcut={primary ? "b" : false} navigationKey={route} persist={primary} style={fill}>
      <Sidebar collapsible={collapsible} dir={dir} labels={words.navigation} sheetCloseButton={sheetCloseButton} side={side} style={fill}>
        <SidebarHeader>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--fui-space-2)", minBlockSize: "2.25rem" }}>
            <Brand name={words.brand} />
            {sheetCloseButton ? null : <SidebarClose />}
          </div>
          <SidebarSearch aria-label={words.search} placeholder={words.search} />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{words.workspace}</SidebarGroupLabel>
            <SidebarGroupAction aria-label={words.add}>
              <Plus aria-hidden />
            </SidebarGroupAction>
            <SidebarGroupContent>
              <Rows onRoute={setRoute} route={route} tooltips words={words} />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={route === "settings"} onClick={() => setRoute("settings")} tooltip={words.rows.settings}>
                <Settings aria-hidden />
                <span>{words.rows.settings}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail label={words.toggle} />
      </Sidebar>
      {/* One page holds several shells, so their insets are plain boxes: the page keeps a single <main>. */}
      <div className="fui-sidebar-inset" style={{ padding: "var(--fui-space-3)", gap: "var(--fui-space-3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
          <SidebarTrigger label={words.toggle} />
          <span data-testid="route">
            {words.page}: {words.rows[route as keyof Words["rows"]]}
          </span>
        </div>
        <Input aria-label={words.notes} placeholder={words.notes} style={{ maxInlineSize: "18rem" }} />
      </div>
    </SidebarProvider>
  );
  return (
    <div data-testid="shell" dir={dir} style={stage}>
      {dir ? <DirectionProvider direction={dir}>{shell}</DirectionProvider> : shell}
    </div>
  );
}

/** One shape of the frame: the brand with a mark, two groups, accounts with a mark of their own, and the account at the foot. */
function Shape({ title, side = "left", variant, collapsible, folded = false, route = "overview" }: { title: string; side?: "left" | "right"; variant?: "sidebar" | "floating" | "inset"; collapsible?: "offcanvas" | "icon"; folded?: boolean; route?: string }) {
  const id = title.toLowerCase().replaceAll(" ", "-");
  const sidebar = (
    <Sidebar aria-label={title} className="harbour-sidebar" collapsible={collapsible} id={id} side={side} style={fill} variant={variant}>
      <SidebarHeader>
        <ProductLockup mark={<Anchor aria-hidden size={16} />} product="Harbour" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <Rows onRoute={() => undefined} route={route} tooltips words={english} />
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Accounts</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {english.projects.map((name, index) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton tooltip={name}>
                    <span style={{ flex: "none", inlineSize: "1rem", blockSize: "1rem", borderRadius: "var(--fui-radius-xs)", background: "var(--fui-fill-press)", fontSize: "var(--fui-text-xs)", lineHeight: "1rem", textAlign: "center" }}>
                      {name[0]}
                    </span>
                    <span>{name}</span>
                    {index ? <StatusDot hideLabel label="Sign in again" tone="warning" /> : null}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarAccount email="ada@harbour.test" name="Ada Lovelace" />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
  const page = (
    <div className="fui-sidebar-inset" style={{ padding: "var(--fui-space-3)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
        <SidebarTrigger />
        {title}
      </div>
    </div>
  );
  return (
    <div data-testid={`shape-${id}`} style={{ ...stage, blockSize: "33rem" }}>
      <SidebarProvider defaultOpen={!folded} keyboardShortcut={false} persist={false} style={fill}>
        {side === "right" ? (
          <>
            {page}
            {sidebar}
          </>
        ) : (
          <>
            {sidebar}
            {page}
          </>
        )}
      </SidebarProvider>
    </div>
  );
}

/** One group of a sidebar that is always in the page (no sheet), so its rows are in every reference, the phone's too. */
function Plate({ title, style, children }: { title: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <SidebarProvider keyboardShortcut={false} persist={false} style={{ minHeight: 0, inlineSize: "auto" }}>
      <Sidebar aria-label={title} collapsible="none" role="group" style={{ ...style, blockSize: "auto", border: "1px solid var(--sidebar-border)", borderRadius: "var(--fui-radius-lg)", overflow: "hidden" }}>
        <SidebarContent>
          <SidebarGroup>{children}</SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}

function Still({ title, size, dir, words = english, route = "projects", style }: { title: string; size?: "default" | "sm" | "lg" | "touch"; dir?: "rtl"; words?: Words; route?: string; style?: CSSProperties }) {
  const body = (
    <Plate style={style} title={title}>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarGroupAction aria-label={words.add}>
        <Plus aria-hidden />
      </SidebarGroupAction>
      <SidebarGroupContent>
        <Rows onRoute={() => undefined} route={route} size={size} words={words} />
      </SidebarGroupContent>
    </Plate>
  );
  return (
    <div data-testid={`still-${size ?? "default"}${dir ? "-rtl" : ""}${style ? "-tokens" : ""}`} dir={dir}>
      {dir ? <DirectionProvider direction={dir}>{body}</DirectionProvider> : body}
    </div>
  );
}

/** What can stand at the end of a row, one thing or two, and of a row under it; a row with an edge, one that is off, and a name that folds its group. */
function Ends() {
  return (
    <div data-testid="row-ends">
      <Plate title="Mail">
        <SidebarGroupLabel render={<button aria-expanded type="button" />}>
          Mail
          <ChevronDown aria-hidden style={{ marginInlineStart: "auto" }} />
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <Receipt aria-hidden />
                <span>Invoices</span>
                <Badge>New</Badge>
                <SidebarMenuBadge>12</SidebarMenuBadge>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <FolderKanban aria-hidden />
                <span>Projects</span>
              </SidebarMenuButton>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton href="#lighthouse">
                    <span>Lighthouse</span>
                  </SidebarMenuSubButton>
                  <SidebarMenuAction aria-label="More for Lighthouse">
                    <MoreHorizontal aria-hidden />
                  </SidebarMenuAction>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton href="#breakwater">
                    <span>Breakwater</span>
                  </SidebarMenuSubButton>
                  <SidebarMenuBadge>7</SidebarMenuBadge>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton disabled>
                <Users aria-hidden />
                <span>Members</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton variant="outline">
                <Plus aria-hidden />
                <span>Add a mailbox</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </Plate>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section>
      <SectionHeader description={description} title={title} />
      <div style={{ marginBlockStart: "var(--fui-space-3)" }}>{children}</div>
    </section>
  );
}

// A host that retints the current row sets three tokens and overrides no rule.
const retint = {
  "--fui-sidebar-active": "color-mix(in oklab, var(--brand-ink) 13%, transparent)",
  "--fui-sidebar-active-ink": "var(--sidebar-foreground)",
  "--fui-sidebar-active-icon": "var(--brand-ink)",
} as CSSProperties;

const wrap: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "start", gap: "var(--fui-space-4)" };

function Bench() {
  return (
    <main className="catalogue">
      <PageHeader
        description="The sidebar in fixed states: a product shell with a search, groups, actions, counts and a sub menu; the same from the other edge in a right-to-left page; collapsed to icons; every row size; and a current row retinted with tokens."
        title="Sidebar"
      />
      <Section
        title="A product shell"
        description="Ctrl+B or the trigger folds it. Below 768 px it is a sheet with its own close key, and it closes when the page changes."
      >
        <Shell primary />
      </Section>
      <Section title="Right to left, from the start edge" description={'side="start" is the right edge here: the border, the rail, the actions and the counts follow.'}>
        <Shell dir="rtl" side="start" words={arabic} />
      </Section>
      <Section title="Collapsed to icons" description="A row's name is its tooltip, which opens away from the sidebar: to the right, and to the left in a right-to-left page.">
        <div style={{ display: "grid", gap: "var(--fui-space-4)", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))" }}>
          <Shell collapsible="icon" defaultOpen={false} sheetCloseButton />
          <Shell collapsible="icon" defaultOpen={false} dir="rtl" side="start" words={arabic} />
        </div>
      </Section>
      <Section title="Row sizes" description="Default, small, large and touch. The action and the floating count stay centred on their row, above a sub menu too.">
        <div style={wrap}>
          <Still title="Default" />
          <Still size="sm" title="Small" />
          <Still size="lg" title="Large" />
          <Still size="touch" title="Touch" />
        </div>
      </Section>
      <Section title="Right to left rows, and a retinted current row" description="The same rows mirrored, and a host's tint for the current row: a fill, the icon in the brand ink, no shadow and no bar.">
        <div style={wrap}>
          <Still dir="rtl" title="الصفوف" words={arabic} />
          <Still route="invoices" style={retint} title="Retinted" />
          <Still route="invoices" size="touch" style={retint} title="Retinted, touch" />
        </div>
      </Section>
      <Section title="The end of a row" description="A tag and a count stand together at the end. The action and the count of a sub row are on its own line. An edge moves nothing.">
        <Ends />
      </Section>
    </main>
  );
}

export const Pieces: Story = { render: () => <Bench /> };

function ShapesBench() {
  return (
    <main className="catalogue">
      <PageHeader description="Each way the frame can stand: beside the page, floating, around it, on the other edge, folded away and folded to icons." title="Sidebar shapes" />
      <div style={{ display: "grid", gap: "var(--fui-space-4)", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 32rem), 1fr))" }}>
        <Shape title="Beside the page" />
        <Shape side="right" title="On the right" />
        <Shape title="Floating" variant="floating" />
        <Shape title="Around the page" variant="inset" />
        <Shape collapsible="icon" folded route="lighthouse" title="Icons around the page" variant="inset" />
        <Shape route="lighthouse" side="right" title="Around the page on the right" variant="inset" />
        <Shape collapsible="icon" folded title="Folded to icons" />
        <Shape collapsible="icon" folded title="Floating icons" variant="floating" />
        <Shape folded title="Folded away" />
        <Shape folded side="right" title="Folded away on the right" />
      </div>
      <Section title="Rows on their way" description="A skeleton is as tall as the row it stands for.">
        <div data-testid="loading-rows" style={wrap}>
          <SidebarProvider keyboardShortcut={false} persist={false} style={{ minHeight: 0, inlineSize: "auto" }}>
            <Sidebar collapsible="none" style={{ blockSize: "auto" }}>
              <SidebarGroup>
                <SidebarMenu>
                  {["a", "b", "c"].map((key) => (
                    <SidebarMenuItem key={key}>
                      <SidebarMenuSkeleton showIcon />
                    </SidebarMenuItem>
                  ))}
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <LayoutGrid aria-hidden />
                      <span>Overview</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroup>
            </Sidebar>
          </SidebarProvider>
        </div>
      </Section>
    </main>
  );
}

export const Shapes: Story = { render: () => <ShapesBench /> };

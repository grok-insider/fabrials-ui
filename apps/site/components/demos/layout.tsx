"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronsUpDown } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  ActionBar,
  AuthLayout,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  Field,
  IconButton,
  Input,
  PageHeader,
  ProductLockup,
  SectionHeader,
  Separator,
  SettingsSection,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidePanel,
  SidePanelBody,
  SidePanelClose,
  SidePanelHeader,
  SidePanelTitle,
  StatusDot,
  Switch,
  Textarea,
  useViewportInsets,
  WorkspaceShell,
} from "@fabrials/ui";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@fabrials/ui/resizable";
import { Frame } from "@/components/demo-frame";

function SidePanelDemo() {
  // Open where the panel docks, and closed where it would be a sheet over this page. A layout effect hears the window change
  // before the panel does, so no sheet flashes open.
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const docks = window.matchMedia("(min-width: 560px)");
    const follow = () => setOpen(docks.matches);
    follow();
    docks.addEventListener("change", follow);
    return () => docks.removeEventListener("change", follow);
  }, []);
  return (
    <div className="flex min-h-72 w-full rounded-plate border">
      <div className="min-w-0 flex-1 p-5">
        <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          Details
        </Button>
      </div>
      <SidePanel open={open} onOpenChange={setOpen} defaultWidth={300} minWidth={240} maxWidth={420} sheetBelow={560}>
        <SidePanelHeader>
          <SidePanelTitle>Kai Nakamura</SidePanelTitle>
          <SidePanelClose />
        </SidePanelHeader>
        <SidePanelBody>
          <p className="text-sm text-muted-foreground">Support, since 2024.</p>
        </SidePanelBody>
      </SidePanel>
    </div>
  );
}

function ActionBarDemo() {
  const [step, setStep] = useState(2);
  const panel = useRef<HTMLDivElement>(null);
  useViewportInsets({ target: panel });
  return (
    <Frame width="form">
      <div ref={panel} className="max-h-80 overflow-auto rounded-plate bg-card">
        <div className="grid p-5">
          <p className="text-sm text-muted-foreground">Write it in the past tense</p>
          <p className="mt-2 text-lg">Today I go to the harbour and buy two apples.</p>
          <Textarea aria-label="Your answer" className="mt-5" rows={5} />
        </div>
        <ActionBar
          aria-label="Exercise"
          className="px-5"
          start={<span className="text-sm">Question {step} of 8</span>}
          end={
            <>
              <Button disabled={step <= 1} onClick={() => setStep(step - 1)} size="sm" variant="outline">
                Back
              </Button>
              <Button disabled={step >= 8} onClick={() => setStep(step + 1)} size="sm">
                Next
              </Button>
            </>
          }
        />
      </div>
    </Frame>
  );
}

function CollapsibleDemo() {
  return (
    <Frame width="field">
      <Collapsible defaultOpen>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">Three sources checked</p>
          <CollapsibleTrigger
            render={
              <IconButton label="Sources" size="icon-sm">
                <ChevronsUpDown aria-hidden />
              </IconButton>
            }
          />
        </div>
        <CollapsibleContent>
          <ul className="grid gap-1 pt-2 text-sm text-muted-foreground">
            <li>The timetable of the harbour</li>
            <li>The weather of the week</li>
            <li>Two notes from Tuesday</li>
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  accordion: () => (
    <Frame width="wide">
      <Accordion defaultValue={["keys"]}>
        <AccordionItem value="keys">
          <AccordionTrigger>Where are keys stored?</AccordionTrigger>
          <AccordionContent>In the operating system&apos;s secret store, never in the browser.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="share">
          <AccordionTrigger>What does a shared snapshot contain?</AccordionTrigger>
          <AccordionContent>Daily totals per provider. No prompts, files or account names.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </Frame>
  ),
  "action-bar": () => <ActionBarDemo />,
  "auth-layout": () => (
    <div className="w-full overflow-hidden [&_.fui-auth]:min-h-[30rem]">
      <AuthLayout
        brand={<ProductLockup product="Fabrials" />}
        title="Sign in"
        description="One account for fabrials.com, ai.fabrials.com and the admin console."
        footer="We read your X handle and avatar, nothing else."
        actions={
          <Button variant="ghost" size="sm">
            English
          </Button>
        }
        headingLevel={2}
        // The page around this preview has a <main> of its own.
        as="div"
      >
        <Button>Continue with X</Button>
      </AuthLayout>
    </div>
  ),
  card: () => (
    <Frame width="form">
      <Card>
        <CardHeader>
          <CardTitle as="h3">North workspace</CardTitle>
          <CardDescription>Two accounts, last sync 4 minutes ago.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm">12,480 requests and €36.20 this month.</CardContent>
      </Card>
    </Frame>
  ),
  collapsible: () => <CollapsibleDemo />,
  disclosure: () => (
    <Frame width="form">
      <Disclosure>
        <DisclosureSummary>Advanced options</DisclosureSummary>
        <DisclosurePanel>Options that most people never change.</DisclosurePanel>
      </Disclosure>
      <Disclosure open>
        <DisclosureSummary size="lg" count={<Badge variant="outline">3</Badge>}>
          Conversation
        </DisclosureSummary>
        <DisclosurePanel>Three messages in this conversation.</DisclosurePanel>
      </Disclosure>
    </Frame>
  ),
  "page-header": () => (
    <Frame>
      <PageHeader
        title="Accounts"
        description="Provider connections for this workspace."
        actions={<Button>Add account</Button>}
      />
    </Frame>
  ),
  resizable: () => (
    <Frame>
      <ResizablePanelGroup orientation="horizontal" className="rounded-plate border" style={{ height: 176 }}>
        <ResizablePanel id="folders" defaultSize="30%" minSize="6rem" className="p-5 text-sm">
          Folders
        </ResizablePanel>
        <ResizableHandle label="Resize the folders" />
        <ResizablePanel id="messages" defaultSize="70%" minSize="8rem" className="p-5 text-sm">
          Drag the line, or focus it and use the arrow keys, Home and End.
        </ResizablePanel>
      </ResizablePanelGroup>
    </Frame>
  ),
  "section-header": () => (
    <Frame>
      <SectionHeader title="Recent syncs" description="The last three, newest first." />
    </Frame>
  ),
  separator: () => (
    <Frame width="field">
      <p className="text-sm">Accounts</p>
      <Separator />
      <p className="text-sm">Keys</p>
    </Frame>
  ),
  "settings-section": () => (
    <Frame>
      <div>
        <SettingsSection
          title="Profile"
          description="How other members see you in shared conversations."
          status={<StatusDot tone="success" label="Saved" />}
        >
          <Field label="Display name">
            <Input name="display-name" defaultValue="Ada" />
          </Field>
        </SettingsSection>
        <SettingsSection title="Daily digest" description="A summary every morning, in the time zone of the workspace.">
          <Switch defaultChecked label="Email me a daily digest" />
        </SettingsSection>
      </div>
    </Frame>
  ),
  "side-panel": () => <SidePanelDemo />,
  "workspace-shell": () => (
    <Frame>
      <WorkspaceShell
        className="min-h-56 overflow-hidden rounded-plate border"
        contentId="workspace-preview"
        navigation={
          <nav aria-label="Workspace" className="min-w-36 bg-sidebar p-3">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive render={<a href="#preview" />}>
                  Overview
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href="#preview" />}>Accounts</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </nav>
        }
        header={<span className="font-medium">North workspace</span>}
      >
        <PageHeader headingLevel={2} title="Overview" description="Two accounts, last sync 4 minutes ago." />
      </WorkspaceShell>
    </Frame>
  ),
};

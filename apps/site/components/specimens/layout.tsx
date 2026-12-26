"use client";

import type { ReactNode } from "react";
import { ChevronsUpDown } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  ActionBar,
  AuthLayout,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  IconButton,
  PageHeader,
  ProductLockup,
  RevealCard,
  ScrollArea,
  SectionHeader,
  Separator,
  SettingsSection,
  SidePanel,
  SidePanelBody,
  SidePanelClose,
  SidePanelHeader,
  SidePanelTitle,
  Switch,
  WorkspaceShell,
} from "@fabrials/ui";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@fabrials/ui/resizable";
import { NOOP, Screen, Small } from "./parts";

const HARBOURS = ["Almería", "Bilbao", "Cádiz", "Gijón", "Málaga", "Vigo"];

export const specimens: Record<string, () => ReactNode> = {
  accordion: () => (
    <Accordion className="w-full" defaultValue={["keys"]}>
      <AccordionItem value="keys">
        <AccordionTrigger>Where are keys stored?</AccordionTrigger>
        <AccordionContent>In the secret store.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="share">
        <AccordionTrigger>Who can read them?</AccordionTrigger>
        <AccordionContent>The owner.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  "action-bar": () => (
    <Screen at={0.7}>
      <p className="p-5">Today I go to the harbour and buy two apples.</p>
      <ActionBar
        aria-label="Exercise"
        className="absolute inset-x-0 bottom-0"
        end={
          <>
            <Button size="sm" variant="outline">
              Back
            </Button>
            <Button size="sm">Next</Button>
          </>
        }
        start={<span className="text-sm">2 of 8</span>}
      />
    </Screen>
  ),
  "auth-layout": () => (
    <Screen at={0.55}>
      <AuthLayout
        as="div"
        brand={<ProductLockup product="Fabrials" />}
        className="h-full min-h-0"
        headingLevel={3}
        title="Sign in"
      >
        <Button>Continue with X</Button>
      </AuthLayout>
    </Screen>
  ),
  card: () => (
    <Card className="w-full">
      <CardHeader>
        <CardTitle as="h3">North workspace</CardTitle>
        <CardDescription>Two accounts, synced today.</CardDescription>
      </CardHeader>
    </Card>
  ),
  collapsible: () => (
    <Collapsible className="w-full" defaultOpen>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">Two sources checked</p>
        <CollapsibleTrigger
          render={
            <IconButton label="Sources" size="icon-sm">
              <ChevronsUpDown aria-hidden />
            </IconButton>
          }
        />
      </div>
      <CollapsibleContent>
        <p className="pt-1 text-sm text-muted-foreground">The timetable of the harbour and the weather of the week.</p>
      </CollapsibleContent>
    </Collapsible>
  ),
  disclosure: () => (
    <Disclosure className="w-full" open>
      <DisclosureSummary>Advanced options</DisclosureSummary>
      <DisclosurePanel>Options that most people never change.</DisclosurePanel>
    </Disclosure>
  ),
  "page-header": () => (
    <Small at={0.7}>
      <PageHeader
        actions={<Button>Add account</Button>}
        description="Connections of this workspace."
        headingLevel={3}
        title="Accounts"
      />
    </Small>
  ),
  resizable: () => (
    <ResizablePanelGroup className="rounded-plate border" orientation="horizontal" style={{ height: 112 }}>
      <ResizablePanel className="p-3 text-sm" defaultSize="38%" id="specimen-folders">
        Folders
      </ResizablePanel>
      <ResizableHandle label="Resize the folders" />
      <ResizablePanel className="p-3 text-sm" defaultSize="62%" id="specimen-messages">
        Messages
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  "reveal-card": () => (
    <Small at={0.7}>
      <RevealCard back="Boat" front="El barco" label="Card 3 of 20" shortcuts={false} />
    </Small>
  ),
  "scroll-area": () => (
    <ScrollArea aria-label="Harbours" className="h-28 w-full max-w-44 rounded-plate bg-card" fade>
      <ul className="grid gap-2 p-4 text-sm">
        {HARBOURS.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
  "section-header": () => (
    <SectionHeader className="w-full" description="The last three, newest first." headingLevel={3} title="Recent syncs" />
  ),
  separator: () => (
    <div className="grid w-full gap-3 text-sm">
      <p>Accounts</p>
      <Separator />
      <p>Keys</p>
    </div>
  ),
  "settings-section": () => (
    <Small at={0.7}>
      <SettingsSection description="A summary every morning." headingLevel={3} title="Daily digest">
        <Switch defaultChecked label="Email me a daily digest" />
      </SettingsSection>
    </Small>
  ),
  "side-panel": () => (
    <Screen at={0.6}>
      <div className="flex h-full">
        <p className="flex-1 p-5">People</p>
        <SidePanel defaultWidth={220} minWidth={180} onOpenChange={NOOP} sheetBelow={false}>
          <SidePanelHeader>
            <SidePanelTitle>Kai Nakamura</SidePanelTitle>
            <SidePanelClose />
          </SidePanelHeader>
          <SidePanelBody>
            <p className="text-muted-foreground">Support, since 2024.</p>
          </SidePanelBody>
        </SidePanel>
      </div>
    </Screen>
  ),
  "workspace-shell": () => (
    <Screen at={0.6}>
      <WorkspaceShell
        className="h-full min-h-0"
        contentId="specimen-workspace"
        header={<span className="font-medium">North workspace</span>}
        navigation={
          <div className="grid content-start gap-2 p-5">
            <span className="font-medium">Overview</span>
            <span className="text-muted-foreground">Accounts</span>
          </div>
        }
      >
        <p>Two accounts.</p>
      </WorkspaceShell>
    </Screen>
  ),
};

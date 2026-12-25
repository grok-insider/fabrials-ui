"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { moreDemos } from "@/components/ui-demos-more";
import { instrumentDemos } from "@/components/ui-demos-instrument";
import { demos012 } from "@/components/ui-demos-012";
import { demos012b } from "@/components/ui-demos-012b";
import { demos012c } from "@/components/ui-demos-012c";
import { exampleSets } from "@/components/examples";
import { Frame, type FrameWidth } from "@/components/demo-frame";
import {
  BookOpen,
  ChevronDown,
  Code2,
  Globe,
  KeyRound,
  LayoutGrid,
  Lightbulb,
  MoreHorizontal,
  Paperclip,
  Search,
  Terminal,
  Users,
} from "lucide-react";
import {
  ActivityDisclosure,
  AttachmentChip,
  Attachments,
  ChatComposer,
  CitationChip,
  CitationProvider,
  ComposerButton,
  ComposerToggle,
  ReasoningDisclosure,
  SearchStepsDisclosure,
  Sources,
  VoiceInputButton,
  VoiceInputButtonView,
  type AttachmentItem,
  type CitationSource,
  type SearchStep,
} from "@fabrials/ai-ui";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertTitle,
  Badge,
  BulkActions,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ConfirmActionButton,
  ConfirmDialog,
  ConfirmProvider,
  KbdGroup,
  CollectionToolbar,
  Combobox,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Field,
  FileThumb,
  FilterChip,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Kbd,
  Label,
  MOON_VARIANTS,
  MoonPhase,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NumberTicker,
  PageHeader,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  SectionHeader,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  SeriesChart,
  SettingsSection,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  ShimmerText,
  Skeleton,
  Spinner,
  Starfield,
  StatePanel,
  SuggestionCard,
  SuggestionGrid,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Toaster,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TruncatedText,
  WorkspaceShell,
  groupByRecency,
  lunarPhase,
  lunarPhaseName,
  toast,
  useConfirm,
  type ConfirmResult,
} from "@fabrials/ui";

const series = [
  { month: "Jun", requests: 420, cost: 18 },
  { month: "Jul", requests: 610, cost: 24 },
  { month: "Aug", requests: 540, cost: 21 },
];

const grouped = new Intl.NumberFormat("en");

const demos: Record<string, () => ReactNode> = {
  button: () => (
    <Frame inline>
      <Button>Add account</Button>
      <Button variant="outline">View details</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="destructive">Remove</Button>
      <Button disabled>Unavailable</Button>
    </Frame>
  ),
  input: () => (
    <Frame width="field">
      <Label htmlFor="account-alias">Account alias</Label>
      <Input id="account-alias" name="alias" placeholder="Engineering" />
    </Frame>
  ),
  textarea: () => (
    <Frame width="field">
      <Label htmlFor="note">Note</Label>
      <Textarea id="note" name="note" autoResize minRows={2} maxRows={8} placeholder="What should the operator know?" />
    </Frame>
  ),
  label: () => (
    <Frame width="field">
      <Label htmlFor="workspace-name">Workspace name</Label>
      <Input id="workspace-name" name="workspace" defaultValue="North" />
    </Frame>
  ),
  field: () => <FieldDemo />,
  checkbox: () => (
    <Frame width="fit">
      <Label className="flex items-center gap-2">
        <Checkbox defaultChecked />
        Include archived records
      </Label>
    </Frame>
  ),
  switch: () => <SwitchDemo />,
  select: () => (
    <Frame width="fit">
      <Label htmlFor="density">Density</Label>
      <Select defaultValue="standard" items={{ standard: "Standard", compact: "Compact" }}>
        <SelectTrigger id="density" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="standard">Standard</SelectItem>
          <SelectItem value="compact">Compact</SelectItem>
        </SelectContent>
      </Select>
    </Frame>
  ),
  dialog: () => (
    <Frame inline>
      <Dialog>
        <DialogTrigger render={<Button />}>Add account</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add account</DialogTitle>
            <DialogDescription>This example stores nothing.</DialogDescription>
          </DialogHeader>
          <Field label="Account alias">{(props) => <Input {...props} name="alias" />}</Field>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <DialogClose render={<Button />}>Save account</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Save a copy</DialogTrigger>
        <DialogContent size="wide" close="footer">
          <DialogHeader>
            <DialogTitle>Save a copy for offline reading</DialogTitle>
            <DialogDescription>Fixed header and footer; the body is the only scroller.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <form id="demo-copy" className="grid gap-3" onSubmit={(event) => event.preventDefault()}>
              <Field label="Folders">{(props) => <Input {...props} name="folders" defaultValue="Inbox" />}</Field>
              {Array.from({ length: 8 }, (_, index) => (
                <p key={index} className="m-0 text-sm">Copies are encrypted with a key that only this browser holds.</p>
              ))}
            </form>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" form="demo-copy">Save a copy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Frame>
  ),
  "alert-dialog": () => (
    <Frame inline>
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>Remove account</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this account?</AlertDialogTitle>
            <AlertDialogDescription>This example removes nothing.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep account</AlertDialogCancel>
            <AlertDialogAction variant="destructive" closeOnClick>
              Remove account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Frame>
  ),
  sheet: () => (
    <Frame inline>
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Filters</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow this collection.</SheetDescription>
          </SheetHeader>
          <Label className="flex items-center gap-2">
            <Checkbox /> Needs attention only
          </Label>
          <SheetFooter>
            <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
            <SheetClose render={<Button />}>Show 12 records</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Sheet modal={false}>
        <SheetTrigger render={<Button variant="outline" />}>Tools beside the page</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Tools</SheetTitle>
            <SheetDescription>No veil, and the page stays usable.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </Frame>
  ),
  drawer: () => (
    <Frame inline>
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" />}>Filter messages</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Filter messages</DrawerTitle>
            <DrawerDescription>On a phone a finger pulls this down to close it.</DrawerDescription>
          </DrawerHeader>
          <Label className="flex items-center gap-2">
            <Checkbox /> Only unread
          </Label>
          <DrawerFooter>
            <DrawerClose render={<Button variant="outline" />}>Clear</DrawerClose>
            <DrawerClose render={<Button />}>Show messages</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </Frame>
  ),
  "dropdown-menu": () => (
    <Frame inline>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Account actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Remove</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Frame>
  ),
  tooltip: () => (
    <Frame inline>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Sync now</TooltipTrigger>
        <TooltipContent>Reads the new messages only</TooltipContent>
      </Tooltip>
    </Frame>
  ),
  "hover-card": () => (
    <Frame inline>
      <HoverCard>
        <HoverCardTrigger className="fui-link" href="#north">
          North workspace
        </HoverCardTrigger>
        <HoverCardContent className="text-sm">Three people and nine keys. Last used on 18 December.</HoverCardContent>
      </HoverCard>
    </Frame>
  ),
  popover: () => (
    <Frame inline>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Columns</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Columns</PopoverTitle>
          {["Owner", "Size", "Last change"].map((column) => (
            <Label key={column} className="flex items-center gap-2">
              <Checkbox defaultChecked /> {column}
            </Label>
          ))}
        </PopoverContent>
      </Popover>
    </Frame>
  ),
  table: () => (
    <Frame>
      <Table>
        <caption className="sr-only">Synthetic accounts</caption>
        <TableHeader>
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>North</TableCell>
            <TableCell>Current</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>South</TableCell>
            <TableCell>Stale</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Frame>
  ),
  tabs: () => (
    <Frame>
      <Tabs defaultValue="usage">
        <TabsList>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="cost">Cost</TabsTrigger>
        </TabsList>
        <TabsContent value="usage" className="pt-3 text-sm">420 requests in June.</TabsContent>
        <TabsContent value="cost" className="pt-3 text-sm">18 in June.</TabsContent>
      </Tabs>
      <Tabs defaultValue="identity" orientation="vertical" className="overflow-hidden rounded-md border">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="accounts">Mailboxes</TabsTrigger>
          <TabsTrigger value="identity">Identity</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts" className="p-3 text-sm">Mailboxes.</TabsContent>
        <TabsContent value="identity" className="p-3 text-sm">A vertical rail: the current row has a Stormlight bar.</TabsContent>
        <TabsContent value="privacy" className="p-3 text-sm">Privacy.</TabsContent>
      </Tabs>
      <Tabs defaultValue="assistant" className="max-w-xs">
        <TabsList aria-label="Sections" scrollable>
          {["Mailboxes", "Appearance", "Identity", "Privacy", "Assistant", "Notifications"].map((label) => (
            <TabsTrigger key={label} value={label.toLowerCase()}>{label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </Frame>
  ),
  card: () => (
    <Frame width="form">
      <Card>
        <CardHeader>
          <CardTitle as="h3">North workspace</CardTitle>
          <CardDescription>Two accounts, last sync 4 minutes ago.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm">Synthetic summary. No provider was contacted.</CardContent>
      </Card>
    </Frame>
  ),
  alert: () => (
    <Frame>
      <Alert tone="danger">
        <AlertTitle>The key could not be read</AlertTitle>
        <AlertDescription>The provider answered with a 502. Nothing was lost.</AlertDescription>
      </Alert>
      <Alert layout="inline" tone="warning">
        <AlertTitle>You are offline</AlertTitle>
        <AlertDescription>Changes wait for the connection. From 48rem this sits on one line.</AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm">Retry now</Button>
        </AlertAction>
      </Alert>
    </Frame>
  ),
  separator: () => (
    <Frame width="field">
      <p className="text-sm">Accounts</p>
      <Separator />
      <p className="text-sm">Keys</p>
    </Frame>
  ),
  skeleton: () => (
    <Frame width="field">
      <div className="grid gap-2" aria-hidden="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <p className="sr-only">Loading account summary</p>
    </Frame>
  ),
  combobox: () => (
    <Frame width="field">
      <Combobox.Root items={["North", "South", "East"]}>
        <Label htmlFor="workspace-filter">Workspace</Label>
        <Combobox.Input id="workspace-filter" placeholder="Filter workspaces" className="fui-input mt-2 w-full max-w-xs" />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.Empty>No matching workspace.</Combobox.Empty>
              <Combobox.List>
                {(item: string) => (
                  <Combobox.Item key={item} value={item}>
                    {item}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Frame>
  ),
  collapsible: () => (
    <Frame width="field">
      <Collapsible className="group/collapsible max-w-md rounded-lg border bg-card">
        <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-medium">
          Sources checked
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform group-data-[open]/collapsible:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t px-3 py-2 text-sm text-muted-foreground">
          Three synthetic sources, read 4 minutes ago. Nothing was sent.
        </CollapsibleContent>
      </Collapsible>
    </Frame>
  ),
  "navigation-menu": () => (
    <Frame width="fit">
      <div className="max-w-full overflow-x-auto">
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuLink href="/docs/navigation-menu">Overview</NavigationMenuLink>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Products</NavigationMenuTrigger>
              <NavigationMenuContent className="p-3 text-sm">
                <NavigationMenuLink href="/docs/navigation-menu">Spanreed</NavigationMenuLink>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </div>
    </Frame>
  ),
  sidebar: () => (
    <Frame>
      {/* A small app frame: the sidebar beside its page, at a fixed height instead of the full window. */}
      <SidebarProvider className="min-h-0 h-64 overflow-hidden rounded-lg border">
        <nav aria-label="Workspace" className="flex w-52 shrink-0 flex-col gap-1 border-r bg-sidebar p-2 text-sidebar-foreground">
          <SidebarGroupLabel>North workspace</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive>
                <LayoutGrid aria-hidden="true" /> Overview
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <Users aria-hidden="true" /> Accounts
              </SidebarMenuButton>
              <SidebarMenuBadge>2</SidebarMenuBadge>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <KeyRound aria-hidden="true" /> Keys
              </SidebarMenuButton>
              <SidebarMenuBadge>3</SidebarMenuBadge>
            </SidebarMenuItem>
          </SidebarMenu>
        </nav>
        <div className="grid flex-1 content-start gap-1 bg-background p-5">
          <p className="font-medium">Overview</p>
          <p className="text-sm text-muted-foreground">Two accounts, last sync 4 minutes ago. Synthetic data.</p>
        </div>
      </SidebarProvider>
    </Frame>
  ),
  command: () => (
    <Frame width="field">
      <Command className="max-w-md border" label="Search or run a command">
        <CommandInput placeholder="Search or run a command" />
        <CommandList>
          <CommandEmpty>Nothing has these letters.</CommandEmpty>
          <CommandGroup heading="Go to">
            <CommandItem>
              <LayoutGrid aria-hidden="true" /> Overview <CommandShortcut>G O</CommandShortcut>
            </CommandItem>
            <CommandItem>
              <Users aria-hidden="true" /> Accounts <CommandShortcut>G A</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Do">
            <CommandItem>
              <KeyRound aria-hidden="true" /> Create a key <CommandShortcut>C</CommandShortcut>
            </CommandItem>
            <CommandItem disabled>
              <Paperclip aria-hidden="true" /> Attach a file
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </Frame>
  ),
  kbd: () => (
    <Frame width="fit">
      <p className="text-sm">
        Open the palette with <KbdGroup><Kbd mod /><Kbd>K</Kbd></KbdGroup>, or go to the inbox with{" "}
        <KbdGroup sequence><Kbd>g</Kbd><Kbd>i</Kbd></KbdGroup>
      </p>
    </Frame>
  ),
  "button-group": () => (
    <Frame width="fit">
      <ButtonGroup aria-label="Range">
        <Button variant="outline">Day</Button>
        <Button variant="outline">Week</Button>
        <Button variant="outline">Month</Button>
      </ButtonGroup>
    </Frame>
  ),
  "input-group": () => (
    <Frame width="field">
      <InputGroup className="max-w-sm">
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput aria-label="Host" placeholder="fabrials.com" />
      </InputGroup>
    </Frame>
  ),
  carousel: () => (
    <Frame>
      <div className="fui-carousel-frame">
        <Carousel aria-label="Citations">
          <CarouselContent>
            {["Usage report", "Account list", "Sync log"].map((item) => (
              <CarouselItem key={item}>
                <div className="rounded-lg border p-6 text-sm">{item}</div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </div>
    </Frame>
  ),
  spinner: () => (
    <Frame width="fit">
      <p className="flex items-center gap-2 text-sm">
        <Spinner />
        Refreshing the pool
      </p>
    </Frame>
  ),
  toaster: () => (
    <Frame inline>
      <Button
        variant="outline"
        onClick={() => toast("Account saved", { description: "Synthetic notice. Nothing was stored." })}
      >
        Show notice
      </Button>
      <Toaster />
    </Frame>
  ),
  "number-ticker": () => (
    <Frame width="fit">
      <p className="text-3xl font-medium tabular-nums">
        <NumberTicker value={12840} startOnView={false} format={(n) => grouped.format(Math.round(n))} />
      </p>
      <p className="text-sm text-muted-foreground">Requests this week</p>
    </Frame>
  ),
  "series-chart": () => (
    <Frame>
      <SeriesChart
        data={series}
        xKey="month"
        series={[
          { key: "requests", label: "Requests" },
          { key: "cost", label: "Cost" },
        ]}
        caption="Synthetic requests and cost by month"
        height={220}
      />
    </Frame>
  ),
  "workspace-shell": () => (
    <Frame>
      <WorkspaceShell
        className="min-h-48 overflow-hidden rounded-lg border"
        contentId="workspace-preview"
        navigation={<nav aria-label="Example" className="p-4 text-sm">Overview</nav>}
        header={<span className="text-sm">Workspace</span>}
      >
        <p className="text-sm">Synthetic task. No account is connected.</p>
      </WorkspaceShell>
    </Frame>
  ),
  "page-header": () => (
    <Frame>
      <PageHeader title="Accounts" description="Provider connections for this workspace." actions={<Button>Add account</Button>} />
    </Frame>
  ),
  "section-header": () => (
    <Frame>
      <SectionHeader title="Recent syncs" description="The last three observations." />
    </Frame>
  ),
  "collection-toolbar": () => (
    <Frame>
      <CollectionToolbar
        search={<Input aria-label="Search accounts" placeholder="Search accounts" />}
        actions={<Button variant="outline">Export</Button>}
      />
    </Frame>
  ),
  "bulk-actions": () => (
    <Frame>
      <BulkActions count={2}>
        <Button variant="outline" size="sm">Archive</Button>
      </BulkActions>
      <BulkActions count={0} keepMounted>
        <Button variant="outline" size="sm">Archive</Button>
      </BulkActions>
    </Frame>
  ),
  "state-panel": () => (
    <Frame width="form">
      <StatePanel
        state="empty"
        title="No accounts yet"
        description="Add a provider account to start a sync."
        actions={<Button>Add account</Button>}
      />
      <StatePanel state="error" size="sm" variant="inline" headingLevel={3} title="Could not load accounts" description="Compact and inline, for a drawer or a palette." actions={<Button variant="secondary" size="sm">Retry</Button>} />
    </Frame>
  ),
  "confirm-dialog": () => <ConfirmDemo />,
  "filter-chip": () => <FilterChipDemo />,
  "truncated-text": () => <TruncatedDemo />,
  "file-thumb": () => (
    <Frame width="fit">
      <ul className="grid gap-3">
        {fileRows.map((file) => (
          <li key={`${file.name}-${file.mime}`} className="flex min-w-0 items-center gap-3 text-sm">
            <FileThumb filename={file.name} mime={file.mime} src={file.src} alt={file.src ? `${file.name} preview` : undefined} />
            <span className="min-w-0 truncate">{file.name}</span>
            <span className="hidden text-xs text-muted-foreground sm:inline">{file.mime}</span>
          </li>
        ))}
      </ul>
    </Frame>
  ),
  "recency-groups": () => <RecencyDemo />,
  "settings-section": () => (
    <Frame>
      <SettingsSection
        id="demo-profile"
        title="Profile"
        description="How other members see you in shared conversations."
        status={<Badge tone="success">Saved</Badge>}
      >
        <Field label="Display name">{(props) => <Input {...props} name="display-name" defaultValue="Ada" />}</Field>
      </SettingsSection>
      <SettingsSection
        id="demo-digest"
        title="Daily digest"
        description="Send a summary every morning in the workspace time zone."
      >
        <Label className="flex items-center gap-3">
          <Switch defaultChecked /> Email me a daily digest
        </Label>
      </SettingsSection>
      <SettingsSection id="demo-apps" title="Connected apps" status={<Badge>Loading</Badge>}>
        <ShimmerText as="span">Checking connections</ShimmerText>
      </SettingsSection>
    </Frame>
  ),
  "suggestion-card": () => <SuggestionDemo />,
  "moon-phase": () => (
    <Frame>
      <div className="dark relative grid min-h-64 place-items-center overflow-hidden rounded-xl bg-background text-foreground">
        <Starfield />
        <MoonPhase animate caption label="Moon cycling through its phases" size={128} variant="random" />
      </div>
      <ul className="flex flex-wrap gap-4">
        {moonPhases.map((phase) => (
          <li key={phase} className="grid justify-items-center gap-2 text-xs">
            <MoonPhase halo={false} label={lunarPhaseName(phase)} phase={phase} size={48} />
            {lunarPhaseName(phase)}
          </li>
        ))}
      </ul>
      <ul className="dark flex flex-wrap gap-4 rounded-xl bg-background p-4 text-foreground">
        {MOON_VARIANTS.map((variant) => (
          <li key={variant.id} className="grid justify-items-center gap-2 text-xs">
            <MoonPhase
              label={variant.label}
              phase={variant.appearsAt === "crescent" ? 0.1 : 0.5}
              size={56}
              variant={variant.id}
            />
            {variant.label} · {variant.rarity}
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        26 Sep 2026: {lunarPhaseName(examplePhase)}, {Math.round(examplePhase * 100)}% through the cycle.
      </p>
    </Frame>
  ),
  starfield: () => (
    <Frame>
      <div className="dark relative grid min-h-56 place-items-center overflow-hidden rounded-xl bg-background p-6 text-center text-foreground">
        <Starfield />
        <div className="relative grid gap-3">
          <p className="text-lg font-medium">Welcome back</p>
          <Button variant="outline">Continue with email</Button>
        </div>
      </div>
    </Frame>
  ),
  "chat-composer": () => <ComposerDemo />,
  citations: () => (
    <Frame width="wide">
      <CitationProvider sources={citationSources}>
        <div className="fui-markdown">
          <p>
            Hover a number to preview its source and highlight the matching card
            <CitationChip href={citationSources[0]!.url} number={1} />
            <CitationChip href={citationSources[1]!.url} number={2} />
            <CitationChip href={citationSources[3]!.url} number={4} />.
          </p>
        </div>
        <Sources defaultOpen sources={citationSources} />
      </CitationProvider>
    </Frame>
  ),
  "activity-disclosure": () => (
    <Frame>
      <ReasoningDisclosure streaming>
        <div className="fui-markdown">
          <p>Comparing the two layer orders before choosing one.</p>
        </div>
      </ReasoningDisclosure>
      <ReasoningDisclosure durationSeconds={4}>
        <div className="fui-markdown">
          <p>The host imports tokens first, then shared components, then overrides.</p>
        </div>
      </ReasoningDisclosure>
      <SearchStepsDisclosure phase="reading" sourceCount={5} steps={searchSteps} />
      <SearchStepsDisclosure defaultOpen phase="done" sourceCount={5} steps={searchSteps} />
      <ActivityDisclosure icon={<Terminal aria-hidden="true" />} label="Ran a calculation" live={false} />
    </Frame>
  ),
  attachments: () => <AttachmentsDemo />,
  "voice-input": () => (
    <Frame width="fit">
      <div className="flex flex-wrap items-center gap-2">
        <VoiceInputButtonView status="idle" />
        <VoiceInputButtonView status="requesting" />
        <VoiceInputButtonView elapsedMs={14_000} level={0.6} maxDurationMs={120_000} status="recording" />
        <VoiceInputButtonView status="transcribing" />
        <VoiceInputButtonView error="Microphone access is blocked." status="error" />
      </div>
      <VoiceDemo />
    </Frame>
  ),
};

function FieldDemo() {
  const [alias, setAlias] = useState("");
  return (
    <Frame width="field">
      <Field label="Account alias" description="Shown in the account list." error={alias.trim() ? undefined : "Enter an alias."}>
        {(props) => <Input {...props} name="alias" value={alias} onChange={(event) => setAlias(event.currentTarget.value)} />}
      </Field>
    </Frame>
  );
}

function SwitchDemo() {
  const [on, setOn] = useState(true);
  return (
    <Frame width="fit">
      <Label className="flex items-center gap-2">
        <Switch checked={on} onCheckedChange={setOn} />
        Email a stale-sync notice
      </Label>
    </Frame>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function AwaitedConfirm() {
  const confirm = useConfirm();
  const [answer, setAnswer] = useState("Asked with useConfirm");
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Button
        variant="outline"
        onClick={async () => {
          const discarded = await confirm({
            title: "Discard this draft?",
            description: "It is not saved anywhere else. This example changes nothing.",
            confirmLabel: "Discard",
            pendingLabel: "Discarding",
            destructive: true,
            onConfirm: async () => {
              await wait(700);
            },
          });
          setAnswer(discarded ? "Draft discarded" : "Draft kept");
        }}
      >
        Discard draft
      </Button>
      <span role="status">{answer}</span>
    </div>
  );
}

function ConfirmDemo() {
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState(0);
  return (
    <Frame width="fit">
      <div className="flex flex-wrap items-center gap-3">
        <ConfirmActionButton
          buttonProps={{ variant: "outline" }}
          confirmLabel="Restore"
          description="The workspace and its files return to every member's list. This example changes nothing."
          onConfirm={async () => {
            await wait(900);
            return { ok: true };
          }}
          pendingLabel="Restoring"
          title="Restore the workspace?"
        >
          Restore (succeeds)
        </ConfirmActionButton>
        <ConfirmActionButton
          buttonProps={{ variant: "outline" }}
          confirmLabel="Revoke link"
          description="Anyone holding the public link loses access immediately."
          destructive
          onConfirm={async (): Promise<ConfirmResult> => {
            await wait(700);
            return { ok: false, error: "The link was already revoked by another administrator." };
          }}
          pendingLabel="Revoking"
          title="Revoke the public link?"
        >
          Revoke (fails)
        </ConfirmActionButton>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Remove members
        </Button>
        <span role="status">{removed} removed</span>
      </div>
      <ConfirmProvider>
        <AwaitedConfirm />
      </ConfirmProvider>
      <ConfirmDialog
        confirmLabel="Remove 3 members"
        description="They lose access to every shared conversation in this workspace."
        destructive
        details={
          <ul className="list-disc pl-5">
            <li>ada@example.org</li>
            <li>grace@example.org</li>
            <li>edsger@example.org</li>
          </ul>
        }
        onConfirm={async () => {
          await wait(600);
          setRemoved((count) => count + 3);
        }}
        onOpenChange={setOpen}
        open={open}
        pendingLabel="Removing"
        title="Remove these members?"
      />
    </Frame>
  );
}

const activeFilters = [
  { field: "owner", label: "Owner", value: "ada@example.org" },
  { field: "type", label: "Type", value: "image/png" },
  { field: "workspace", label: "Workspace", value: "The quarterly planning workspace for the storage migration and the retention review" },
];

function FilterChipDemo() {
  const [filters, setFilters] = useState(activeFilters);
  const group = useRef<HTMLDivElement>(null);
  const acted = useRef(false);
  const update = (next: (current: typeof activeFilters) => typeof activeFilters) => {
    acted.current = true;
    setFilters(next);
  };
  // A chip passes focus to the next one itself. When the focused button
  // goes (the last chip, Clear all, Restore), focus lands on the group's
  // first button instead of the page.
  useEffect(() => {
    if (acted.current && document.activeElement === document.body) group.current?.querySelector("button")?.focus();
  }, [filters]);
  return (
    <Frame width="form">
      <div aria-label="Active filters" className="flex min-w-0 flex-wrap items-center gap-2" ref={group} role="group">
        {filters.map((filter) => (
          <FilterChip
            key={filter.field}
            label={filter.label}
            value={filter.value}
            onRemove={() => update((current) => current.filter((item) => item.field !== filter.field))}
          />
        ))}
        {filters.length > 1 ? (
          <Button onClick={() => update(() => [])} size="sm" variant="ghost">
            Clear all
          </Button>
        ) : null}
        {filters.length === 0 ? (
          <>
            <span className="text-sm text-muted-foreground">No filters: every file is listed.</span>
            <Button onClick={() => update(() => activeFilters)} size="sm" variant="outline">
              Restore filters
            </Button>
          </>
        ) : null}
      </div>
    </Frame>
  );
}

const truncatedRows = [
  "Short title",
  "Quarterly planning notes for the storage migration and the retention policy review",
  "Draft reply",
];

function TruncatedDemo() {
  const [clicked, setClicked] = useState<string | null>(null);
  return (
    <Frame width="fit">
      <ul className="grid max-w-72 gap-2">
        {truncatedRows.map((row) => (
          <li key={row} className="flex min-h-10 min-w-0 items-center gap-2 rounded-lg border pl-3 pr-1 text-sm">
            <TruncatedText side="right" sideOffset={40}>
              {row}
            </TruncatedText>
            <Button aria-label={`Actions for ${row}`} onClick={() => setClicked(row)} size="icon-sm" variant="ghost">
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Last action: {clicked ?? "none"}</p>
    </Frame>
  );
}

const swatch =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#5b7fa8"/><circle cx="56" cy="24" r="12" fill="#e8eef5"/><path d="M0 80 L30 40 L52 64 L64 52 L80 72 V80Z" fill="#2c3e57"/></svg>',
  );

const fileRows = [
  { name: "landscape.png", mime: "image/png", src: swatch },
  { name: "report.pdf", mime: "application/pdf" },
  { name: "export.csv", mime: "text/csv" },
  { name: "voice-memo.m4a", mime: "audio/mp4" },
  { name: "backup.tar.gz", mime: "application/gzip" },
];

const recencyNow = new Date(2026, 8, 26, 15);
const recencyHistory = [
  { id: "1", title: "Storage migration plan", at: new Date(2026, 8, 26, 11) },
  { id: "2", title: "Welcome email draft", at: new Date(2026, 8, 25, 22) },
  { id: "3", title: "Release notes 0.4", at: new Date(2026, 8, 21) },
  { id: "4", title: "Pricing questions", at: new Date(2026, 8, 3) },
  { id: "5", title: "Offsite agenda", at: new Date(2026, 6, 14) },
  { id: "6", title: "Year in review", at: new Date(2025, 11, 20) },
];

function RecencyDemo() {
  const groups = groupByRecency(recencyHistory, (item) => item.at, recencyNow);
  return (
    <Frame width="field">
      <nav aria-label="Synthetic history" className="grid max-w-64 gap-3">
        {groups.map((group) => (
          <section aria-label={group.label} key={group.key}>
            <h3 className="mb-1 text-xs font-medium text-muted-foreground">{group.label}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item.id} className="flex min-h-8 min-w-0 items-center text-sm">
                  <TruncatedText>{item.title}</TruncatedText>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <p className="text-xs text-muted-foreground">Grouped relative to 26 Sep 2026, 15:00.</p>
    </Frame>
  );
}

const suggestions = [
  { icon: <BookOpen aria-hidden="true" />, title: "Summarize a document", description: "Paste text or attach a file for a short summary." },
  { icon: <Code2 aria-hidden="true" />, title: "Explain this code", description: "Walk through what a snippet does, line by line." },
  { icon: <Lightbulb aria-hidden="true" />, title: "Brainstorm names", description: "Ten options with a one-line rationale each." },
  { icon: <Search aria-hidden="true" />, title: "Research a topic", description: "Find recent sources, compare their claims and list the open questions that remain." },
];

function SuggestionDemo() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Frame>
      <SuggestionGrid aria-label="Suggestions">
        {suggestions.map((item) => (
          <SuggestionCard
            key={item.title}
            description={item.description}
            icon={item.icon}
            onClick={() => setPicked(item.title)}
            title={item.title}
          />
        ))}
      </SuggestionGrid>
      <p className="text-sm text-muted-foreground" role="status">
        Picked: {picked ?? "none"}
      </p>
    </Frame>
  );
}

const moonPhases = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];
const examplePhase = lunarPhase(new Date("2026-09-26T12:00:00Z"));

const citationSources: CitationSource[] = [
  { url: "https://docs.example.org/guides/cascade-layers", title: "Cascade layers in practice" },
  { url: "https://www.example.com/blog/2026/tokens", title: "Design tokens across products" },
  { url: "https://reference.example.net/css/color-mix", title: "color-mix() reference" },
  { url: "https://notes.example.io/", title: "Composing design tokens without leaking product policy into the shared layer" },
  { url: "https://archive.example.dev/posts/field-sizing" },
];

const searchSteps: SearchStep[] = [
  { type: "search", query: "css cascade layers component libraries" },
  { type: "search", query: "color-mix oklab browser support 2026" },
  { type: "open_page", url: "https://docs.example.org/guides/cascade-layers" },
];

const attachmentFiles: AttachmentItem[] = [
  {
    id: "1",
    name: "moonlight.png",
    mediaType: "image/png",
    size: 248_000,
    url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%23304a7a'/%3E%3Ccircle cx='3' cy='1' r='.6' fill='%23dfe8ff'/%3E%3C/svg%3E",
  },
  { id: "2", name: "quarterly-report-with-a-very-long-filename-final-v3.pdf", mediaType: "application/pdf", size: 3_400_000 },
  { id: "3", name: "notes.md", mediaType: "text/markdown", size: 1_200, status: "uploading" },
  { id: "4", name: "interview.mov", mediaType: "video/quicktime", status: "error", error: "Larger than 50 MB" },
];

function AttachmentsDemo() {
  const [items, setItems] = useState(attachmentFiles);
  const remove = (id: string) => setItems((current) => current.filter((item) => item.id !== id));
  return (
    <Frame>
      <Attachments empty="No attachments" items={items} onRemove={remove} />
      <Attachments items={items} onRemove={remove} variant="list" />
      <AttachmentChip item={attachmentFiles[1]!} />
    </Frame>
  );
}

function ComposerDemo() {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"ready" | "submitting" | "streaming">("ready");
  const [search, setSearch] = useState(true);
  const [items, setItems] = useState(attachmentFiles.slice(0, 2));
  const [sent, setSent] = useState<string[]>([]);
  return (
    <Frame>
      <ChatComposer
        attachments={
          items.length ? (
            <Attachments items={items} onRemove={(id) => setItems((current) => current.filter((item) => item.id !== id))} />
          ) : undefined
        }
        label="Message the assistant"
        onRemoveLastAttachment={() => setItems((current) => current.slice(0, -1))}
        onStop={() => setStatus("ready")}
        onSubmit={(text) => {
          setSent((current) => [...current, text]);
          setValue("");
          setStatus("streaming");
        }}
        onValueChange={setValue}
        placeholder="Ask anything"
        status={status}
        tools={
          <>
            <ComposerButton icon={<Paperclip aria-hidden="true" />} label="Attach files" onClick={() => {}} tooltip="Attach files" />
            <ComposerToggle
              icon={<Globe aria-hidden="true" />}
              label="Web search"
              onPressedChange={setSearch}
              pressed={search}
              tooltip={search ? "Web search on" : "Web search off"}
            >
              Search
            </ComposerToggle>
          </>
        }
        trailing={<VoiceInputButtonView status="idle" />}
        value={value}
      />
      <p className="text-sm text-muted-foreground" role="status">
        {sent.length ? `Sent: ${sent.join(" · ")}` : "Nothing is sent. Press Enter to try it."}
      </p>
    </Frame>
  );
}

function VoiceDemo() {
  const [text, setText] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <VoiceInputButton
        maxDurationMs={10_000}
        onRecorded={async (blob) => `Recorded ${Math.round(blob.size / 1024)} KB of audio. No transcription service is called.`}
        onTranscript={setText}
        showLevel
      />
      <span className="text-muted-foreground" role="status">
        {text || "Press to record. The transcript here is synthetic."}
      </span>
    </div>
  );
}

// The width an example set's own preview is shown at, centred on the stage like the demos' frames.
const previewWidths: Record<string, FrameWidth> = {
  "agent-thinking": "wide",
  "task-list": "form",
  "activity-disclosure": "form",
  "chat-composer": "wide",
  attachments: "form",
  "generation-frame": "field",
  "context-meter": "field",
  "working-light": "field",
  alert: "form",
  badge: "form",
  progress: "form",
  "scroll-area": "form",
  "avatar-group": "form",
  image: "form",
  "source-tally": "form",
  "chat-message": "wide",
  "code-block": "wide",
  "scramble-text": "field",
  "shimmer-text": "field",
  "local-time": "form",
  "inline-confirm": "form",
  countdown: "form",
  "choice-group": "form",
  "reveal-card": "form",
  "step-controls": "wide",
  "clip-button": "form",
  "recorder-panel": "form",
  "overlay-tokens": "wide",
  "zoom-pan": "wide",
  "drop-overlay": "wide",
  "editable-text": "form",
  "on-screen-keyboard": "form",
  toggle: "form",
  "chart-legend": "wide",
  "field-parts": "form",
  "sidebar-account": "wide",
};

export function UiDemo({ slug }: { slug: string }) {
  const Preview = exampleSets[slug]?.preview;
  if (Preview)
    return (
      <Frame width={previewWidths[slug] ?? "wide"}>
        <Preview />
      </Frame>
    );
  const Demo = demos[slug] ?? moreDemos[slug] ?? instrumentDemos[slug] ?? demos012[slug] ?? demos012b[slug] ?? demos012c[slug];
  if (!Demo) return <p className="text-sm">This preview is not available.</p>;
  return <Demo />;
}

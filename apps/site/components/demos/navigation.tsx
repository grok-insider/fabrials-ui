"use client";

import { useState, type ReactNode } from "react";
import { KeyRound, LayoutGrid, Paperclip, Users } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  CommandTrigger,
  DropdownMenuItem,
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
  Sidebar,
  SidebarAccount,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSearch,
  SiteHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type ThemePreference,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const PLACES = [
  { name: "Overview", icon: LayoutGrid },
  { name: "Accounts", icon: Users, count: 2 },
  { name: "Keys", icon: KeyRound, count: 3 },
];

function SidebarDemo() {
  const [current, setCurrent] = useState("Overview");
  return (
    <Frame width="wide">
      <SidebarProvider className="h-80 min-h-0 overflow-hidden rounded-plate">
        <Sidebar collapsible="none" className="max-sm:w-full">
          <SidebarHeader>
            <SidebarSearch aria-label="Search the workspace" placeholder="Search" />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>North workspace</SidebarGroupLabel>
              <SidebarMenu>
                {PLACES.map(({ name, icon: Icon, count }) => (
                  <SidebarMenuItem key={name}>
                    <SidebarMenuButton isActive={name === current} onClick={() => setCurrent(name)}>
                      <Icon aria-hidden /> {name}
                    </SidebarMenuButton>
                    {count && <SidebarMenuBadge>{count}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="gap-1 p-5 max-sm:hidden">
          <h3 className="text-base font-semibold">{current}</h3>
          <p className="text-sm text-muted-foreground">Two accounts, last sync 4 minutes ago.</p>
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  );
}

const CHATS = ["Harbour notes", "Orchard survey", "Quarry ledger"];

function SidebarAccountDemo() {
  const [current, setCurrent] = useState(CHATS[0]);
  const [theme, setTheme] = useState<ThemePreference>("system");
  return (
    <Frame width="fit">
      <SidebarProvider className="h-80 min-h-0 w-64 overflow-hidden rounded-plate">
        <Sidebar collapsible="none">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>This week</SidebarGroupLabel>
              <SidebarMenu>
                {CHATS.map((chat) => (
                  <SidebarMenuItem key={chat}>
                    <SidebarMenuButton isActive={chat === current} onClick={() => setCurrent(chat)}>
                      {chat}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarAccount name="Ada Rivera" email="ada@example.com" theme={theme} onThemeChange={setTheme}>
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuItem>Sign out</DropdownMenuItem>
            </SidebarAccount>
          </SidebarFooter>
        </Sidebar>
      </SidebarProvider>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  breadcrumb: () => (
    <Frame width="fit">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#preview">Accounts</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="#preview">Grok</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Usage</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </Frame>
  ),
  command: () => (
    <Frame width="field">
      <Command label="Search or run a command">
        <CommandInput placeholder="Search or run a command" />
        <CommandList>
          <CommandEmpty>Nothing has these letters.</CommandEmpty>
          <CommandGroup heading="Go to">
            <CommandItem>
              <LayoutGrid aria-hidden /> Overview <CommandShortcut>G O</CommandShortcut>
            </CommandItem>
            <CommandItem>
              <Users aria-hidden /> Accounts <CommandShortcut>G A</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Do">
            <CommandItem>
              <KeyRound aria-hidden /> Create a key <CommandShortcut>C</CommandShortcut>
            </CommandItem>
            <CommandItem disabled>
              <Paperclip aria-hidden /> Attach a file
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </Frame>
  ),
  "command-trigger": () => (
    <Frame width="field">
      <CommandTrigger label="Search or run a command" keys={["mod", "K"]} />
      <CommandTrigger label="Search or run a command" keys={["mod", "K"]} compact />
    </Frame>
  ),
  "nav-tabs": () => (
    <Frame width="fit">
      <NavTabs label="Account sections">
        <NavTab href="#preview" current count={128}>
          Feed
        </NavTab>
        <NavTab href="#preview" count={16}>
          Media
        </NavTab>
        <NavTab href="#preview">Live</NavTab>
        <NavTab href="#preview">Costs</NavTab>
      </NavTabs>
    </Frame>
  ),
  "navigation-menu": () => (
    <Frame width="fit">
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
    </Frame>
  ),
  pagination: () => (
    <Frame width="fit">
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#preview" />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#preview">1</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#preview" isActive>
              2
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#preview">3</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#preview" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </Frame>
  ),
  sidebar: () => <SidebarDemo />,
  "sidebar-account": () => <SidebarAccountDemo />,
  "site-header": () => (
    <div className="w-full">
      <SiteHeader
        sticky={false}
        brand={<ProductLockup product="Fabrials" size="sm" />}
        navigation={
          <>
            <a href="#preview">Products</a>
            <a href="#preview">Usage AI</a>
            <a href="#preview" aria-current="page">
              News
            </a>
          </>
        }
        actions={<Button size="sm">Sign in</Button>}
      />
    </div>
  ),
  tabs: () => (
    <Frame>
      <Tabs defaultValue="usage">
        <TabsList>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="cost">Cost</TabsTrigger>
        </TabsList>
        <TabsContent value="usage">420 requests in June.</TabsContent>
        <TabsContent value="cost">€18 in June.</TabsContent>
      </Tabs>
      <Tabs defaultValue="identity" orientation="vertical">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="accounts">Mailboxes</TabsTrigger>
          <TabsTrigger value="identity">Identity</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts">Three mailboxes.</TabsContent>
        <TabsContent value="identity">How you appear when you send.</TabsContent>
        <TabsContent value="privacy">What leaves this device.</TabsContent>
      </Tabs>
      <Tabs defaultValue="assistant" className="max-w-xs">
        <TabsList aria-label="Sections" scrollable>
          {["Mailboxes", "Appearance", "Identity", "Privacy", "Assistant", "Notifications"].map((label) => (
            <TabsTrigger key={label} value={label.toLowerCase()}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </Frame>
  ),
};

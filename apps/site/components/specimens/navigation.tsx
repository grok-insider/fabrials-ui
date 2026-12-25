"use client";

import type { ReactNode } from "react";
import { KeyRound, LayoutGrid, Users } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Command,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  CommandTrigger,
  NavigationMenu,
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
  ProductLockup,
  Sidebar,
  SidebarAccount,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SiteHeader,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@fabrials/ui";
import { Screen, Small } from "./parts";

const PLACES = [
  { name: "Overview", icon: LayoutGrid },
  { name: "Accounts", icon: Users },
  { name: "Keys", icon: KeyRound },
];

export const specimens: Record<string, () => ReactNode> = {
  breadcrumb: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink>Accounts</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Usage</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  command: () => (
    <Command className="border" label="Search or run a command">
      <CommandInput placeholder="Search or run a command" />
      <CommandList>
        <CommandItem>
          <LayoutGrid aria-hidden /> Overview <CommandShortcut>G O</CommandShortcut>
        </CommandItem>
        <CommandItem>
          <Users aria-hidden /> Accounts <CommandShortcut>G A</CommandShortcut>
        </CommandItem>
      </CommandList>
    </Command>
  ),
  "command-trigger": () => <CommandTrigger keys={["mod", "K"]} label="Search" />,
  "nav-tabs": () => (
    <NavTabs label="Account sections">
      <NavTab current href="">
        Feed
      </NavTab>
      <NavTab href="">Media</NavTab>
      <NavTab href="">Costs</NavTab>
    </NavTabs>
  ),
  "navigation-menu": () => (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuLink>Overview</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  pagination: () => (
    <Pagination>
      <PaginationContent>
        {["1", "2", "3"].map((page) => (
          <PaginationItem key={page}>
            <PaginationLink isActive={page === "2"}>{page}</PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  sidebar: () => (
    <Screen at={0.6}>
      <SidebarProvider className="h-full min-h-0" keyboardShortcut={false}>
        <Sidebar className="w-40" collapsible="none">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>North</SidebarGroupLabel>
              <SidebarMenu>
                {PLACES.map(({ name, icon: Icon }, index) => (
                  <SidebarMenuItem key={name}>
                    <SidebarMenuButton isActive={index === 0}>
                      <Icon aria-hidden /> {name}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="p-5">
          <p className="font-semibold">Overview</p>
          <p className="text-muted-foreground">Two accounts.</p>
        </SidebarInset>
      </SidebarProvider>
    </Screen>
  ),
  "sidebar-account": () => (
    <SidebarProvider className="min-h-0 w-full" keyboardShortcut={false}>
      <SidebarAccount email="ada@example.com" name="Ada Rivera" />
    </SidebarProvider>
  ),
  "site-header": () => (
    <Small at={0.75}>
      <SiteHeader
        actions={<Button size="sm">Sign in</Button>}
        brand={<ProductLockup product="Fabrials" size="sm" />}
        className="[--fui-page-padding:0px]"
        navigation={
          <>
            <a aria-current="page">News</a>
            <a>Docs</a>
          </>
        }
        sticky={false}
      />
    </Small>
  ),
  tabs: () => (
    <Tabs defaultValue="usage">
      <TabsList aria-label="Account">
        <TabsTrigger value="usage">Usage</TabsTrigger>
        <TabsTrigger value="cost">Cost</TabsTrigger>
        <TabsTrigger value="keys">Keys</TabsTrigger>
      </TabsList>
    </Tabs>
  ),
};

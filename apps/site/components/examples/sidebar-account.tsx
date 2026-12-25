"use client";

import { useState } from "react";
import {
  Button,
  DropdownMenuItem,
  Sidebar,
  SidebarAccount,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarInsetContent,
  SidebarInsetHeader,
  SidebarInsetHeaderActions,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSearch,
  useIsMobile,
  type ThemePreference,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const frame = {
  blockSize: "24rem",
  minBlockSize: 0,
  overflow: "clip",
  border: "1px solid var(--border)",
  borderRadius: "var(--fui-radius-lg)",
} as const;

const CHATS = ["Harbour notes", "Orchard survey", "Quarry ledger"];

function AccountMenu() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  return (
    <SidebarProvider style={{ ...frame, inlineSize: "min(100%, 16rem)", blockSize: "8rem" }}>
      <Sidebar collapsible="none">
        <SidebarContent />
        <SidebarFooter>
          <SidebarAccount email="ada@example.com" name="Ada Rivera" onThemeChange={setTheme} theme={theme}>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuItem>Sign out</DropdownMenuItem>
          </SidebarAccount>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  );
}

function SidebarApp() {
  const [current, setCurrent] = useState(CHATS[0]);
  // On a phone the sidebar is the sheet behind the key of the bar. In a wide window it stands in its place.
  const phone = useIsMobile();
  return (
    <SidebarProvider style={{ ...frame, inlineSize: "min(100%, 40rem)" }}>
      <Sidebar collapsible={phone ? "offcanvas" : "none"}>
        <SidebarHeader>
          <SidebarSearch aria-label="Search chats" placeholder="Search chats" />
        </SidebarHeader>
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
          <SidebarAccount email="ada@example.com" name="Ada Rivera" />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <SidebarInsetHeader title={current} visibility="always">
          <SidebarInsetHeaderActions>
            <Button size="sm" variant="ghost">
              Share
            </Button>
          </SidebarInsetHeaderActions>
        </SidebarInsetHeader>
        <SidebarInsetContent style={{ padding: "var(--fui-space-5)" }}>
          <p style={{ margin: 0, color: "var(--muted-foreground)" }}>Three keys share this session.</p>
        </SidebarInsetContent>
      </SidebarInset>
    </SidebarProvider>
  );
}

export const sidebarAccountExamples: ExampleSet = {
  examples: [
    {
      id: "account",
      title: "The account row at the foot",
      description:
        "`SidebarAccount` shows the picture (or the initials of the name), the name and a second line, and a menu above it. With `theme` and `onThemeChange` the menu ends with a labelled group of three, ready for a `ThemeProvider`.",
      code: `<SidebarFooter>
  <SidebarAccount name="Ada Rivera" email="ada@example.com" theme={theme} onThemeChange={setTheme}>
    <DropdownMenuItem>Settings</DropdownMenuItem>
    <DropdownMenuItem>Sign out</DropdownMenuItem>
  </SidebarAccount>
</SidebarFooter>`,
      render: () => <AccountMenu />,
      align: "start",
    },
    {
      id: "app",
      title: "The row, the search and the bar",
      description:
        "A sidebar app: `SidebarSearch` at the top, the rows, the account row at the foot, and `SidebarInsetHeader` over the page beside it. A part deep in the page adds its key to that bar with `SidebarInsetHeaderActions`, without knowing where the bar is.",
      code: `<SidebarProvider>
  <Sidebar collapsible="none">
    <SidebarHeader><SidebarSearch aria-label="Search chats" /></SidebarHeader>
    <SidebarContent>{…rows…}</SidebarContent>
    <SidebarFooter><SidebarAccount name={name} email={email} /></SidebarFooter>
  </Sidebar>
  <SidebarInset>
    <SidebarInsetHeader title={current}>
      <SidebarInsetHeaderActions>
        <Button size="sm" variant="ghost">Share</Button>
      </SidebarInsetHeaderActions>
    </SidebarInsetHeader>
    <SidebarInsetContent>{…the page…}</SidebarInsetContent>
  </SidebarInset>
</SidebarProvider>`,
      render: () => <SidebarApp />,
      align: "start",
    },
  ],
};

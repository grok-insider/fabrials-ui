"use client";

import { useState, type CSSProperties } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarInsetHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useIsMobile,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const frame = {
  inlineSize: "min(100%, 34rem)",
  blockSize: "18rem",
  minBlockSize: 0,
  overflow: "clip",
  border: "1px solid var(--border)",
  borderRadius: "var(--fui-radius-lg)",
} as const;

const PLACES = ["Overview", "Accounts", "Keys"];

function Places({ current, onChoose }: { current: string; onChoose?: (place: string) => void }) {
  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>North workspace</SidebarGroupLabel>
        <SidebarMenu>
          {PLACES.map((place) => (
            <SidebarMenuItem key={place}>
              <SidebarMenuButton isActive={place === current} onClick={() => onChoose?.(place)}>
                {place}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
  );
}

function NavigationSidebar() {
  const [place, setPlace] = useState("Overview");
  // The sheet is a phone's. In a wide window the same sidebar stands in its place.
  const phone = useIsMobile();
  return (
    <SidebarProvider navigationKey={place} style={frame}>
      <Sidebar collapsible={phone ? "offcanvas" : "none"} sheetCloseButton>
        <Places current={place} onChoose={setPlace} />
      </Sidebar>
      <SidebarInset>
        <SidebarInsetHeader title={place} visibility="always" />
      </SidebarInset>
    </SidebarProvider>
  );
}

export const sidebarExamples: ExampleSet = {
  examples: [
    {
      id: "navigation",
      title: "A sheet that closes on navigation",
      description:
        "On a phone the sidebar is a sheet. `navigationKey` is any value that changes when the person navigates, such as the path: the sheet closes with it, so a row that is a link needs no handler. `sheetCloseButton` puts the close key in a row of its own at the top; `SidebarClose` is the same key for a header that has room for it.",
      code: `<SidebarProvider navigationKey={pathname}>
  <Sidebar sheetCloseButton>
    <SidebarContent>
      <SidebarMenu>
        {places.map((place) => (
          <SidebarMenuItem key={place.href}>
            <SidebarMenuButton render={<a href={place.href} />} isActive={place.href === pathname}>
              {place.name}
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarContent>
  </Sidebar>
</SidebarProvider>`,
      render: () => <NavigationSidebar />,
      align: "start",
    },
    {
      id: "tokens",
      title: "The current row, painted by tokens",
      description:
        "The current row is filled with `--fui-sidebar-active`; `-ink` is its words and `-icon` its icon. A product sets them on the page, the provider or one sidebar and they follow the theme. `-bar` adds a line at the start of the row, for a product that wants one.",
      code: `<SidebarProvider style={{ "--fui-sidebar-active-ink": "var(--brand-ink)" }}>
  <Sidebar>…</Sidebar>
</SidebarProvider>`,
      render: () => (
        <SidebarProvider
          style={
            {
              ...frame,
              inlineSize: "min(100%, 16rem)",
              blockSize: "12rem",
              "--fui-sidebar-active-ink": "var(--brand-ink)",
            } as CSSProperties
          }
        >
          <Sidebar collapsible="none">
            <Places current="Accounts" />
          </Sidebar>
        </SidebarProvider>
      ),
      align: "start",
    },
  ],
};

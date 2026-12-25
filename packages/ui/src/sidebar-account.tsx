"use client";
// Origin: Radiant's account menu at the foot of its sidebar (the behaviour only).

import type { ReactNode } from "react";
import { ChevronsUpDown, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import { avatarInitials } from "./avatar-initials";
import { useLabels } from "./labels";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./menu";
import { classes } from "./shared";
import { SidebarMenuButton } from "./sidebar";
import type { ThemePreference } from "./toggle-group";

export type SidebarAccountLabels = {
  /** The row's name. `name` is the person's name, or the email when there is none. */
  trigger?: (name: string) => string;
  /** What the row says when nobody is signed in. */
  account?: string;
  /** The theme choice's group label, and its three words. */
  theme?: string;
  system?: string;
  light?: string;
  dark?: string;
};

const ACCOUNT_LABELS: Required<SidebarAccountLabels> = {
  trigger: (name) => `Account menu for ${name}`,
  account: "Account",
  theme: "Theme",
  system: "System",
  light: "Light",
  dark: "Dark",
};

const THEMES: Array<[ThemePreference, LucideIcon]> = [
  ["system", Monitor],
  ["light", Sun],
  ["dark", Moon],
];

export type SidebarAccountProps = {
  name?: string;
  email?: string;
  /** The picture; the initials of `name` stand in until it loads, and when it fails. */
  image?: string;
  /** The row is the page a person is on (their settings, say): it is the current row. */
  active?: boolean;
  /** The theme choice, for a host that has a `ThemeProvider`: the menu gains a labelled group of three. */
  theme?: ThemePreference;
  onThemeChange?: (theme: ThemePreference) => void;
  /** The menu's items: the host's links, and its "Sign out" as a `DropdownMenuItem`. */
  children?: ReactNode;
  labels?: SidebarAccountLabels;
  /** Where the menu opens from the row. Above it by default, as it sits at the foot of the sidebar. */
  menuSide?: "top" | "bottom";
  menuAlign?: "start" | "center" | "end";
  className?: string;
  menuClassName?: string;
};

/**
 * The account at the foot of a sidebar: a row with a picture, a name and a second line, and a menu above it that says who
 * you are, holds your items and, given `theme` and `onThemeChange`, the choice of theme. Folded to icons, the row is the
 * picture.
 */
export function SidebarAccount({
  name,
  email,
  image,
  active = false,
  theme,
  onThemeChange,
  children,
  labels: ownLabels,
  menuSide = "top",
  menuAlign = "start",
  className,
  menuClassName,
}: SidebarAccountProps) {
  const labels = useLabels("sidebarAccount", ACCOUNT_LABELS, ownLabels);
  const displayName = name?.trim() || email?.trim() || labels.account;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            aria-label={labels.trigger(displayName)}
            className={classes("fui-sidebar-account-trigger", className)}
            isActive={active}
            size="lg"
            tooltip={displayName}
          />
        }
      >
        <Avatar size="sm">
          {image ? <AvatarImage alt="" src={image} /> : null}
          <AvatarFallback>{avatarInitials(name?.trim() || email || "")}</AvatarFallback>
        </Avatar>
        <span className="fui-sidebar-account-text">
          <span className="fui-sidebar-account-name" dir="auto" title={displayName}>
            {displayName}
          </span>
          {email && email.trim() !== displayName ? (
            <span className="fui-sidebar-account-email" dir="auto" title={email}>
              {email}
            </span>
          ) : null}
        </span>
        <ChevronsUpDown aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={menuAlign} className={classes("fui-sidebar-account-menu", menuClassName)} side={menuSide} sideOffset={6}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="fui-sidebar-account-identity">
            <span className="fui-sidebar-account-name" dir="auto">
              {displayName}
            </span>
            {email ? (
              <span className="fui-sidebar-account-email" dir="auto">
                {email}
              </span>
            ) : null}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        {children ? (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        ) : null}
        {theme !== undefined && onThemeChange ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup value={theme} onValueChange={(value) => onThemeChange(value as ThemePreference)}>
              <DropdownMenuLabel>{labels.theme}</DropdownMenuLabel>
              {THEMES.map(([value, Icon]) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  <Icon aria-hidden size={16} />
                  {labels[value]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

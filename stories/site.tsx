import { useState } from "react";
import { Menu } from "lucide-react";
import {
  Button,
  ProductLockup,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SiteHeader,
  ThemeSwitcher,
  type ThemePreference,
} from "@fabrials/ui";

const links = [
  ["Products", "#products"],
  ["Usage AI", "#usage"],
  ["News", "#news"],
  ["Learn", "#learn"],
] as const;

/** The header of the public reference pages: on a phone its links are in a sheet. */
export function FabrialsHeader({ current }: { current?: string }) {
  const [theme, setTheme] = useState<ThemePreference>("system");
  return (
    <SiteHeader
      brand={
        <a aria-label="Fabrials home" className="pg-home" href="#top">
          <ProductLockup product="Fabrials" />
        </a>
      }
      navigation={
        <nav aria-label="Main">
          {links.map(([name, href]) => (
            <a aria-current={name === current ? "page" : undefined} href={href} key={name}>
              {name}
            </a>
          ))}
        </nav>
      }
      actions={
        <>
          <ThemeSwitcher onValueChange={setTheme} value={theme} />
          <Button size="sm" variant="outline">
            Sign in
          </Button>
        </>
      }
      mobileMenu={
        <Sheet>
          <SheetTrigger render={<Button aria-label="Open menu" size="icon-sm" variant="ghost" />}>
            <Menu aria-hidden />
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Fabrials</SheetTitle>
            </SheetHeader>
            <SheetBody>
              <nav aria-label="Main">
                <SidebarMenu>
                  {links.map(([name, href]) => (
                    <SidebarMenuItem key={name}>
                      <SidebarMenuButton isActive={name === current} render={<a href={href} />} size="touch">
                        {name}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </nav>
            </SheetBody>
          </SheetContent>
        </Sheet>
      }
    />
  );
}

export type DirectoryEntry = { name: string; text: string; href: string; /** What the link does. Without it the name is the link. */ link?: string };

/** A list of names, each with what it is and where it goes. */
export function Directory({ entries, headingLevel = 3, target }: { entries: readonly DirectoryEntry[]; headingLevel?: 2 | 3; target?: string }) {
  const Heading = `h${headingLevel}` as "h2" | "h3";
  return (
    <ul className="pg-directory">
      {entries.map(({ name, text, href, link }) => {
        const to = (words: string) => (
          <a className="fui-link" href={href} target={target}>
            {words}
          </a>
        );
        return (
          <li key={name}>
            <Heading>{link ? name : to(name)}</Heading>
            <p>{text}</p>
            {link ? to(link) : null}
          </li>
        );
      })}
    </ul>
  );
}

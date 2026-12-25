import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { File, Files, Folder } from "@/components/docs/file-tree";

it("a folder is the browser's own disclosure: it opens with no script, and what it hides is in the page", () => {
  const html = renderToStaticMarkup(
    <Files>
      <Folder name="components" defaultOpen>
        <File name="button.tsx" note="shim" />
      </Folder>
      <Folder name="lib" note="5 files">
        <File name="utils.ts" />
      </Folder>
    </Files>,
  );
  expect(html.match(/<details( open="")?><summary>/g)).toEqual(['<details open=""><summary>', "<details><summary>"]);
  expect(html).toContain("<code>button.tsx</code><small>shim</small>");
  expect(html).toContain("<code>utils.ts</code></span>");
  expect(html).not.toMatch(/<button|aria-label/);
});

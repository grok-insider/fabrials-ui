import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { WhenNear } from "@/components/when-near";

// The browser's half is in docs-frame.test.tsx, with the index of components.
it("the server draws what the browser takes over when the reader comes near", () => {
  expect(renderToStaticMarkup(<WhenNear className="stage"><p>Tide</p></WhenNear>)).toBe('<div class="stage"><p>Tide</p></div>');
});

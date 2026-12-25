import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CommandTrigger,
  ConfirmActionButton,
  ConfirmDialog,
  FileThumb,
  FilterChip,
  SettingsSection,
  ShimmerText,
  SuggestionCard,
  SuggestionGrid,
  TruncatedText,
  fileTypeLabel,
} from "../../packages/ui/src/index";

test("confirm action button renders only its trigger until opened", () => {
  const html = renderToStaticMarkup(
    <ConfirmActionButton
      buttonProps={{ variant: "outline", size: "sm" }}
      confirmLabel="Revoke"
      description="Anyone with the link loses access."
      destructive
      onConfirm={async () => ({ ok: true })}
      title="Revoke link?"
    >
      Revoke link
    </ConfirmActionButton>,
  );
  assert.match(html, /type="button"/);
  assert.match(html, /data-variant="outline"/);
  assert.match(html, />Revoke link</);
  assert.doesNotMatch(html, /Revoke link\?/);
  assert.equal(
    renderToStaticMarkup(
      <ConfirmDialog
        confirmLabel="Delete"
        description="Gone for good."
        onConfirm={() => undefined}
        onOpenChange={() => undefined}
        open={false}
        title="Delete?"
      />,
    ),
    "",
  );
});

test("truncated text is the whole text and nothing else until it is measured to be cut", () => {
  const html = renderToStaticMarkup(
    <div>
      <TruncatedText className="row-title">A very long conversation title that overflows</TruncatedText>
    </div>,
  );
  assert.equal(html, '<div><span class="fui-truncated-text row-title">A very long conversation title that overflows</span></div>');
});

test("settings section labels itself with its heading and description", () => {
  const html = renderToStaticMarkup(
    <SettingsSection
      description="Shown to other members."
      id="profile"
      status={<span>Saved</span>}
      title="Profile"
    >
      <input aria-label="Name" />
    </SettingsSection>,
  );
  assert.match(html, /<section id="profile" aria-labelledby="profile-heading" aria-describedby="profile-description"/);
  assert.match(html, /<h2 id="profile-heading" class="fui-settings-section-title">Profile<\/h2><span>Saved<\/span>/);
  assert.match(html, /<p id="profile-description"/);
  const generated = renderToStaticMarkup(
    <SettingsSection headingLevel={3} title="Danger zone">
      body
    </SettingsSection>,
  );
  const labelled = generated.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelled);
  assert.match(generated, new RegExp(`<h3 id="${labelled.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.doesNotMatch(generated, /aria-describedby/);
});

test("filter chip: a name and value, then a clear key of its own, a link or a button with an accessible name", () => {
  const link = renderToStaticMarkup(<FilterChip className="host" href="/files" label="Type" value="image/png" />);
  // The chip is not a control; the class goes on it and every other prop on the key.
  assert.match(link, /^<span class="fui-filter-chip host">/);
  assert.match(link, /<span class="fui-filter-chip-text" title="Type: image\/png"><span class="fui-filter-chip-label">Type:<\/span><span class="fui-filter-chip-value">image\/png<\/span><\/span>/);
  assert.match(link, /<a class="fui-filter-chip-remove" aria-label="Clear type filter \(image\/png\)" href="\/files">/);
  assert.equal(link.match(/<a /g)?.length, 1);

  const routed = renderToStaticMarkup(
    <FilterChip href="/chats" label="Owner" render={<a data-router="" />} value="Ada" />,
  );
  assert.match(routed, /<a data-router="" class="fui-filter-chip-remove"[^>]*href="\/chats"/);

  const button = renderToStaticMarkup(
    <FilterChip clearLabel="Remove owner" disabled id="owner-chip" label="Owner" onRemove={() => undefined} value="Ada" />,
  );
  assert.match(button, /^<span class="fui-filter-chip">/);
  assert.match(button, /<button type="button" class="fui-filter-chip-remove" aria-label="Remove owner" disabled="" id="owner-chip">/);
  assert.equal(button.match(/<button/g)?.length, 1);
});

test("suggestion grid wraps each card in a list item", () => {
  const html = renderToStaticMarkup(
    <SuggestionGrid aria-label="Suggestions" columns={3}>
      <SuggestionCard description="Summarize the release notes" icon={<svg />} title="Summarize" />
      {null}
      <SuggestionCard disabled title="Plan" />
    </SuggestionGrid>,
  );
  assert.match(html, /<ul class="fui-suggestion-grid" style="--fui-suggestion-columns:3" aria-label="Suggestions">/);
  assert.equal(html.match(/<li class="fui-suggestion-grid-item">/g)?.length, 2);
  assert.match(html, /<span aria-hidden="true" class="fui-suggestion-card-icon">/);
  assert.match(html, /fui-suggestion-card-description">Summarize the release notes/);
  assert.match(html, /<button type="button" class="fui-suggestion-card" disabled="">/);
});

test("words at work are plain text: one element, one class and a tone", () => {
  assert.equal(renderToStaticMarkup(<ShimmerText as="span">Thinking</ShimmerText>), '<span class="fui-shimmer-text">Thinking</span>');
  assert.equal(renderToStaticMarkup(<ShimmerText tone="light">Reading</ShimmerText>), '<p class="fui-shimmer-text" data-tone="light">Reading</p>');
});

test("file thumb shows an image for image sources and a typed tile otherwise", () => {
  const image = renderToStaticMarkup(<FileThumb mime="image/png" src="/files/1" />);
  assert.match(image, /^<img src="\/files\/1" alt="" width="40" height="40" loading="lazy"/);
  const tile = renderToStaticMarkup(<FileThumb filename="report.final.pdf" mime="application/pdf" src="/files/2" />);
  assert.match(tile, /aria-hidden="true"/);
  assert.match(tile, /fui-file-thumb-ext">PDF</);
  const labelled = renderToStaticMarkup(<FileThumb alt="Archive" mime="application/zip" size={56} />);
  assert.match(labelled, /role="img" aria-label="Archive"/);
  assert.match(labelled, /--fui-file-thumb-size:56px/);
  // Two lines need 36 px: under that the tile is its icon.
  assert.match(renderToStaticMarkup(<FileThumb filename="report.pdf" size={36} />), /fui-file-thumb-ext/);
  assert.doesNotMatch(renderToStaticMarkup(<FileThumb filename="report.pdf" size={35} />), /fui-file-thumb-ext/);
  assert.equal(fileTypeLabel(null, "application/vnd.ms-excel"), "XLS");
  assert.equal(fileTypeLabel("notes", "text/markdown; charset=utf-8"), "MARK");
  assert.equal(fileTypeLabel(undefined, undefined), "FILE");
  assert.equal(fileTypeLabel("photo.JPEG", "image/jpeg"), "JPEG");
});

// ---------------------------------------------------------- CommandTrigger variant (0.8.1)

test("CommandTrigger: `variant` reaches the button, the default is the 0.8.0 look byte for byte", () => {
  const before = "<button type=\"button\" tabindex=\"0\" data-slot=\"button\" data-variant=\"secondary\" data-size=\"lg\" aria-label=\"Search\" aria-keyshortcuts=\"Control+K Meta+K\" class=\"fui-button fui-command-trigger\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-search\" aria-hidden=\"true\"><path d=\"m21 21-4.34-4.34\"></path><circle cx=\"11\" cy=\"11\" r=\"8\"></circle></svg><span class=\"fui-command-trigger-label\">Search</span><kbd class=\"fui-kbd-group fui-command-trigger-keys\" aria-hidden=\"true\"><kbd class=\"fui-kbd\">Ctrl</kbd><kbd class=\"fui-kbd\">K</kbd></kbd></button>";
  assert.equal(renderToStaticMarkup(<CommandTrigger label="Search" keys={["mod", "K"]} />), before);
  assert.equal(renderToStaticMarkup(<CommandTrigger label="Search" keys={["mod", "K"]} variant="secondary" />), before);
  const outline = renderToStaticMarkup(<CommandTrigger label="Search" keys={["mod", "K"]} variant="outline" />);
  assert.equal(outline, before.replace('data-variant="secondary"', 'data-variant="outline"'));
  // it is a launcher whatever its look: the size, the class and the accessible name do not change
  assert.match(outline, /data-size="lg"/);
  assert.match(outline, /class="fui-button fui-command-trigger"/);
  assert.match(outline, /aria-label="Search"/);
});

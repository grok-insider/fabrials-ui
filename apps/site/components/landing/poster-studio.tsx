"use client";

import { useState } from "react";
import { Palette, Shuffle } from "lucide-react";
import { ImageViewerProvider, MediaGrid } from "@fabrials/ui";
import { ChatComposer, ComposerButton, ComposerSelect } from "@fabrials/ai-ui";

// Each print uses its own paper and three flat inks, independent of the UI theme.
const papers = [
  { label: "Cobalt", colors: ["#153abc", "#ff613d", "#fff4ce", "#111831"] },
  { label: "Lilac", colors: ["#c4b8ff", "#ff541f", "#251638", "#fff4ce"] },
  { label: "Lagoon", colors: ["#003833", "#aeeb62", "#f7e3ac", "#0c957f"] },
];

function posterSet(title: string, palette: number) {
  const text = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const size = Math.min(108, 650 / Array.from(title).length);
  const repeat = (count: number, draw: (i: number) => string) =>
    Array.from({ length: count }, (_, i) => draw(i)).join("");
  const prints = [
    {
      name: "Waves",
      height: 960,
      drawing: `<circle cx="360" cy="345" r="220" fill="var(--accent)"/>
        ${repeat(16, (i) => `<path transform="translate(0 ${i * 26})" d="M-50 355Q130 238 340 402T780 370" stroke="var(--ink)" stroke-width="12" fill="none"/>`)}`,
    },
    {
      name: "Bloom",
      height: 480,
      drawing: `<g transform="translate(565 230)">
        ${repeat(13, (i) => `<ellipse transform="rotate(${(i * 360) / 13})" cx="153" rx="155" ry="38" fill="var(--accent)"/>`)}
        <circle r="77" fill="var(--shadow)"/><circle r="46" fill="var(--ink)"/></g>`,
    },
    {
      name: "Canopy",
      height: 480,
      drawing: `<g transform="translate(630 500) rotate(-25)">
        ${repeat(7, (i) => `<path transform="translate(0 ${-i * 76})" fill="var(--accent)" d="M0 0 Q-145 15 -255 -145 Q-62 -122 0 0 M0 0 Q145 15 255 -145 Q62 -122 0 0"/>`)}
        <path stroke="var(--shadow)" stroke-width="8" d="M0 0V-640"/></g>`,
    },
  ];

  return prints.map(({ name, height, drawing }, index) => {
    const [paper, accent, ink, shadow] = papers[(palette + index) % papers.length].colors;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${height}" viewBox="0 0 720 ${height}" style="--ink:${ink};--accent:${accent};--shadow:${shadow}">
      <rect width="720" height="${height}" fill="${paper}"/>
      ${drawing}
      <text x="32" y="${height - 36}" font-family="sans-serif" font-weight="700" font-size="${size}" letter-spacing="-0.05em" fill="${ink}" stroke="${paper}" stroke-width="9" paint-order="stroke">${text}</text>
    </svg>`;
    return {
      src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
      alt: `${title} poster: ${name}`,
      width: 720,
      height,
      downloadName: `${name.toLowerCase()}.svg`,
    };
  });
}

export function PosterStudio() {
  const [title, setTitle] = useState("Overtones");
  const [palette, setPalette] = useState(0);
  return (
    <section className="landing-posters" aria-label="Poster studio">
      <ImageViewerProvider label="Posters" thumbnails actions={["download"]}>
        <MediaGrid items={posterSet(title, palette)} openWith="viewer" ratio="3 / 2" caption="Exhibition posters" />
      </ImageViewerProvider>
      <div className="landing-pad">
        <h2>Poster studio</h2>
        <ChatComposer
          label="Poster title"
          sendLabel="Apply title"
          placeholder="Give the posters a title"
          submitOnEnter
          textareaProps={{ maxLength: 18 }}
          onSubmit={(value) => {
            const line = value.trim().replace(/\s+/g, " ");
            setTitle(line.replace(/[^\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "�"));
          }}
          tools={
            <>
              <ComposerSelect
                label="Palette"
                icon={<Palette />}
                options={papers.map(({ label }, index) => ({ value: String(index), label }))}
                value={String(palette)}
                onValueChange={(next) => setPalette(Number(next))}
              />
              <ComposerButton
                icon={<Shuffle />}
                label="Next palette"
                onClick={() => setPalette((palette + 1) % papers.length)}
              />
            </>
          }
        />
      </div>
    </section>
  );
}

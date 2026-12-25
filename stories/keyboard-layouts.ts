import type { OnScreenKey } from "@fabrials/ui";

// A few keys of four scripts, as a host would pass them: the package ships no layout of its own. The letters are the ones that show
// what a key may not cut: tails, dots under a letter, and the vowels and tones that stand over and under one.

const letters = (row: string, lang: string): OnScreenKey[] => row.split(" ").map((value) => ({ value, lang }));
/** A mark that is written on a letter shows on a dotted circle. */
const marks = (row: string, lang: string): OnScreenKey[] => row.split(" ").map((value) => ({ value, label: `\u25cc${value}`, lang }));

export const LATIN: OnScreenKey[][] = [
  letters("q w e r t y u i o p", "en"),
  letters("a s d f g h j k l", "en"),
  [...letters("z x c v b n m", "en"), { value: "ñ", name: "eñe", lang: "es" }],
  [
    { value: "", kind: "shift", width: 1.5 },
    { value: " ", kind: "space", width: 5 },
    { value: "", kind: "backspace", width: 1.5 },
  ],
];

export const ARABIC: OnScreenKey[][] = [
  letters("ض ص ث ق ف غ ع ه", "ar"),
  letters("ش س ي ب ل ا ت ن", "ar"),
  [
    { value: "،", name: "Arabic comma", lang: "ar" },
    { value: " ", kind: "space", width: 4 },
    { value: "", kind: "backspace", width: 1.5 },
    { value: "", kind: "enter", width: 1.5 },
  ],
];

export const DEVANAGARI: OnScreenKey[][] = [
  [...marks("ौ ै ा ी ू", "hi"), ...letters("ब ह ग द ज", "hi")],
  [...marks("ो े ् ि ु", "hi"), ...letters("प र क त च", "hi")],
  [...marks("ं", "hi"), ...letters("क्ष श्र ज्ञ ट्ठ म न व ल स", "hi")],
  [
    { value: " ", kind: "space", width: 6 },
    { value: "", kind: "backspace", width: 2 },
  ],
];

export const THAI: OnScreenKey[][] = [
  [...letters("ๆ ไ พ ะ", "th"), ...marks("ั ี", "th"), ...letters("ร น ย ฐ", "th")],
  [...letters("ฟ ห ก ด เ", "th"), ...marks("้ ่", "th"), ...letters("า ส ว", "th")],
  [...letters("ผ ป แ อ", "th"), ...marks("ิ ื ุ ู", "th"), ...letters("ญ ฎ", "th")],
  [
    { value: " ", kind: "space", width: 6 },
    { value: "", kind: "backspace", width: 2 },
  ],
];

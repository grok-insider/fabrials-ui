import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { renderToStaticMarkup } from "react-dom/server";
import { Spreadsheet, type Workbook } from "@fabrials/ui";
import { csvToSheet, readSpreadsheet, readXlsx, SpreadsheetError } from "@fabrials/ui/spreadsheet";
import { cellAddress, cellText, columnName, parseAddress } from "../../packages/ui/src/spreadsheet-data";
import {
  csvNumber,
  detectDelimiter,
  formatNumber,
  isDateFormat,
  parseCsv,
  parseXml,
  serialToDate,
  unzip,
} from "../../packages/ui/src/spreadsheet-read";

/** A ZIP archive by hand: stored or deflated entries, so both of the reader's paths are exercised. */
function zip(files: Record<string, string>, deflate = true): Uint8Array {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const raw = encoder.encode(content);
    const data = deflate ? new Uint8Array(deflateRawSync(raw)) : raw;
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(8, deflate ? 8 : 0, true);
    view.setUint32(18, data.length, true);
    view.setUint32(22, raw.length, true);
    view.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    const central = new Uint8Array(46 + nameBytes.length);
    const cview = new DataView(central.buffer);
    cview.setUint32(0, 0x02014b50, true);
    cview.setUint16(10, deflate ? 8 : 0, true);
    cview.setUint32(20, data.length, true);
    cview.setUint32(24, raw.length, true);
    cview.setUint16(28, nameBytes.length, true);
    cview.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const eview = new DataView(end.buffer);
  eview.setUint32(0, 0x06054b50, true);
  eview.setUint16(8, centrals.length, true);
  eview.setUint16(10, centrals.length, true);
  eview.setUint32(12, centralSize, true);
  eview.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22);
  let at = 0;
  for (const part of [...locals, ...centrals, end]) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const workbookFiles = (sheet: string, extra: Record<string, string> = {}) => ({
  "xl/workbook.xml": `<?xml version="1.0"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><workbookPr date1904="0"/><sheets><sheet name="Budget" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  "xl/_rels/workbook.xml.rels": `<?xml version="1.0"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
  "xl/sharedStrings.xml": `<sst><si><t>Item</t></si><si><r><t>Rent </t></r><r><t xml:space="preserve">&amp; power</t></r><rPh><t>ignored</t></rPh></si></sst>`,
  "xl/styles.xml": `<styleSheet><numFmts><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="14"/><xf numFmtId="10"/></cellXfs></styleSheet>`,
  "xl/worksheets/sheet1.xml": sheet,
  ...extra,
});

test("addresses: column letters both ways, and A1 notation", () => {
  assert.deepEqual([0, 25, 26, 27, 701, 702].map(columnName), ["A", "Z", "AA", "AB", "ZZ", "AAA"]);
  assert.equal(cellAddress(3, 1), "B4");
  assert.deepEqual(parseAddress("$AB$12"), { row: 11, column: 27 });
  assert.equal(parseAddress("12AB"), undefined);
});

test("CSV: quotes, doubled quotes, line breaks in a field, the delimiter found, numbers kept as written", () => {
  assert.deepEqual(parseCsv('a,"b ""q""",c\n1,"two\nlines",3\r\n'), [["a", 'b "q"', "c"], ["1", "two\nlines", "3"]]);
  assert.equal(detectDelimiter("a;b;c\n1;2;3"), ";");
  assert.equal(detectDelimiter("a\tb\n1\t2"), "\t");
  assert.equal(csvNumber("1,234.5"), 1234.5);
  assert.equal(csvNumber("007"), undefined);
  assert.equal(csvNumber("12345678901234567"), undefined);
  assert.equal(csvNumber("1.234,5", ";"), 1234.5);
  const sheet = csvToSheet("\uFEFFname;amount\nNorth;1.234,50\nHarbour;", "usage");
  assert.equal(sheet.name, "usage");
  assert.deepEqual(sheet.rows[1]![1], { value: 1234.5, text: "1.234,50" });
  assert.equal(sheet.rows[2]![1], undefined);
});

test("XML: names lose their prefix, entities decode, attributes keep both names", () => {
  const root = parseXml(`<?xml version="1.0"?><x:c r="A1" t="s"><x:v>&lt;3 &#x41;&#66;</x:v><![CDATA[<raw>]]></x:c>`);
  const cell = root.children[0]!;
  assert.equal(cell.name, "c");
  assert.equal(cell.attrs.r, "A1");
  assert.equal(cell.children[0]!.text, "<3 AB");
  assert.equal(cell.text, "<raw>");
});

test("formats: dates are found, numbers follow decimals, grouping, percent, currency and exponents", () => {
  assert.equal(isDateFormat("yyyy-mm-dd"), true);
  assert.equal(isDateFormat("[$-409]d-mmm-yy;@"), true);
  assert.equal(isDateFormat("[h]:mm:ss"), true);
  assert.equal(isDateFormat("#,##0.00"), false);
  assert.equal(isDateFormat('0.00 "days"'), false);
  assert.equal(formatNumber(1234.5, "#,##0.00", "en-GB"), "1,234.50");
  assert.equal(formatNumber(0.125, "0.0%", "en-GB"), "12.5%");
  assert.equal(formatNumber(-1234.5, "#,##0.00;(#,##0.00)", "en-GB"), "(1,234.50)");
  assert.equal(formatNumber(1234.5, '"$"#,##0.00', "en-GB"), "$1,234.50");
  assert.equal(formatNumber(1234.5, "[$€-2] #,##0.00", "en-GB"), "€1,234.50");
  assert.equal(formatNumber(12345, "0.00E+00", "en-GB"), "1.23E+04");
  assert.equal(serialToDate(46027).toISOString().slice(0, 10), "2026-01-05");
  assert.equal(serialToDate(59).toISOString().slice(0, 10), "1900-02-28");
  assert.equal(serialToDate(0, true).toISOString().slice(0, 10), "1904-01-01");
});

test("XLSX by hand: shared and rich strings, styles, a formula's cached result, errors, booleans, gaps, deflated and stored", async () => {
  const sheet = `<worksheet><sheetViews><sheetView><pane xSplit="1" ySplit="1" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="20" customWidth="1"/></cols><sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Due</t></is></c></row>
    <row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" s="1"><v>1234.5</v></c><c r="C2" s="2"><v>46027</v></c><c r="D2" s="3"><v>0.125</v></c></row>
    <row r="4"><c r="A4" t="b"><v>1</v></c><c r="B4" s="1"><f>SUM(B2:B3)</f><v>1234.5</v></c><c r="C4" t="e"><f>1/0</f><v>#DIV/0!</v></c><c r="D4" t="str"><f>"x"&amp;"y"</f><v>xy</v></c></row>
  </sheetData><mergeCells count="1"><mergeCell ref="A6:C6"/></mergeCells></worksheet>`;
  for (const deflate of [true, false]) {
    const book = await readXlsx(zip(workbookFiles(sheet), deflate), { locale: "en-GB" });
    const budget = book.sheets[0]!;
    assert.equal(budget.name, "Budget");
    assert.equal(cellText(budget.rows[0]![0]), "Item");
    assert.equal(cellText(budget.rows[0]![2]), "Due");
    assert.equal(cellText(budget.rows[1]![0]), "Rent & power");
    assert.deepEqual(budget.rows[1]![1], { value: 1234.5, text: "$1,234.50" });
    assert.equal(cellText(budget.rows[1]![2]), "5 Jan 2026");
    assert.equal(cellText(budget.rows[1]![3]), "12.50%");
    assert.equal(budget.rows[2]!.length, 0);
    assert.deepEqual(budget.rows[3]![0], { value: true });
    assert.deepEqual(budget.rows[3]![1], { value: 1234.5, text: "$1,234.50", formula: "SUM(B2:B3)" });
    assert.deepEqual(budget.rows[3]![2], { value: null, error: "#DIV/0!", formula: "1/0" });
    assert.equal(cellText(budget.rows[3]![3]), "xy");
    assert.equal(budget.columnWidths?.[0], 145);
    assert.deepEqual(budget.merges, [{ top: 5, left: 0, bottom: 5, right: 2 }]);
    assert.deepEqual(budget.frozen, { rows: 1, columns: 1 });
  }
});

test("a cell with the format of a date and a value past every calendar keeps its value, and the workbook opens", async () => {
  const cells = '<c r="A1" s="2"><v>34600123456</v></c><c r="B1" s="2" t="d"><v>soon</v></c><c r="C1" s="2" t="d"><v>2026-01-05</v></c>';
  const { sheets } = await readXlsx(zip(workbookFiles(`<worksheet><sheetData><row r="1">${cells}</row></sheetData></worksheet>`)), { locale: "en-GB" });
  assert.deepEqual(sheets[0]!.rows, [[{ value: 34600123456, text: "34600123456" }, { value: "soon" }, { value: new Date(Date.UTC(2026, 0, 5)), text: "5 Jan 2026" }]]);
  // A sheet the host makes may have a date that is not one.
  assert.equal(cellText(new Date("")), "");
});

test("a length of time is not a time of the day", async () => {
  // Three of the format codes every workbook has, one of its own, and a time of the day beside them.
  const cells: [format: number, days: number, text: string][] = [
    [46, 1.5, "36:00:00"],
    [45, 330 / 86_400, "5:30"],
    [47, 90 / 1440, "90:00"],
    [170, -0.25, "-6:00:00"],
    [20, 0.5, "12:00"],
  ];
  const styles = `<styleSheet><numFmts><numFmt numFmtId="170" formatCode="[h]:mm"/></numFmts><cellXfs>${cells.map(([format]) => `<xf numFmtId="${format}"/>`).join("")}</cellXfs></styleSheet>`;
  const row = cells.map(([, days], style) => `<c s="${style}"><v>${days}</v></c>`).join("");
  const { sheets } = await readXlsx(zip(workbookFiles(`<worksheet><sheetData><row>${row}</row></sheetData></worksheet>`, { "xl/styles.xml": styles })), { locale: "en-GB" });
  assert.deepEqual(sheets[0]!.rows[0]!.map((cell) => cellText(cell)), cells.map(([, , text]) => text));
  assert.deepEqual(sheets[0]!.rows[0]![0], { value: 1.5, text: "36:00:00" });
});

test("a workbook made by another program (openpyxl) reads: visible sheets only, formats, dates, merges, frozen panes", async () => {
  const book = await readXlsx(readFileSync(new URL("../fixtures/workbook.xlsx", import.meta.url)), { locale: "en-GB" });
  assert.deepEqual(book.sheets.map((sheet) => sheet.name), ["Usage", "Notes"]);
  const usage = book.sheets[0]!;
  assert.equal(cellText(usage.rows[0]![0]), "Account");
  assert.equal(cellText(usage.rows[1]![1]), "41,250");
  assert.equal(cellText(usage.rows[1]![2]), "€1,234.50");
  assert.equal(cellText(usage.rows[1]![3]), "42.0%");
  assert.equal(cellText(usage.rows[1]![4]), "15 Jan 2026");
  assert.equal(cellText(usage.rows[3]![5]), "FALSE");
  assert.equal((usage.rows[5]![1] as { formula?: string }).formula, "SUM(B2:B4)");
  assert.deepEqual(usage.merges, [{ top: 7, left: 0, bottom: 7, right: 2 }]);
  assert.deepEqual(usage.frozen, { rows: 1, columns: 1 });
  assert.ok((usage.columnWidths?.[0] ?? 0) > 150);
  assert.equal(cellText(book.sheets[1]!.rows[0]![0]), "Ünïcode & <tags> are text");
});

test("files: XLSX by signature, CSV by default, an old .xls refused with a reason, a broken ZIP refused", async () => {
  const xlsx = await readSpreadsheet(new Blob([readFileSync(new URL("../fixtures/workbook.xlsx", import.meta.url))]));
  assert.equal(xlsx.sheets.length, 2);
  const csv = await readSpreadsheet(new File(["a,b\n1,2"], "export.csv"));
  assert.equal(csv.sheets[0]!.name, "export");
  await assert.rejects(readSpreadsheet(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0])), (error) => error instanceof SpreadsheetError && error.code === "unsupported");
  await assert.rejects(readXlsx(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])), (error) => error instanceof SpreadsheetError && error.code === "corrupt");
  const files = await unzip(zip({ "a.txt": "hello", "b.txt": "world" }), (name) => name === "b.txt");
  assert.deepEqual([...files.keys()], ["b.txt"]);
});

test("a long file is cut at `maxCells` and says so, with its merged cells, whether it is a workbook or a CSV", async () => {
  const rows = Array.from({ length: 10 }, (_, row) => `<row r="${row + 1}"><c r="A${row + 1}"><v>${row}</v></c><c r="B${row + 1}"><v>1</v></c></row>`).join("");
  const book = zip(workbookFiles(`<worksheet><sheetData>${rows}</sheetData><mergeCells><mergeCell ref="A1:B1"/></mergeCells></worksheet>`));
  const cut = (await readSpreadsheet(book, { maxCells: 7 })).sheets[0]!;
  assert.equal(cut.truncated, true);
  assert.deepEqual(cut.rows.map((row) => row.length), [2, 2, 2, 1]);
  assert.deepEqual(cut.merges, [{ top: 0, left: 0, bottom: 0, right: 1 }]);
  assert.equal((await readSpreadsheet(book)).sheets[0]!.truncated, undefined);
  const csv = new File(["a,b\n1,2\n3,4\n"], "export.csv");
  assert.deepEqual((await readSpreadsheet(csv, { maxCells: 4 })).sheets, [{ name: "export", rows: [[{ value: "a" }, { value: "b" }], [{ value: 1, text: "1" }, { value: 2, text: "2" }]], truncated: true }]);
  assert.equal((await readSpreadsheet(csv)).sheets[0]!.truncated, undefined);
});

test("the thread is given back every 30 ms while strings and rows are read", async () => {
  const strings = Array.from({ length: 9 }, (_, row) => `<si><t>Row ${row + 1}</t></si>`).join("");
  const rows = Array.from({ length: 9 }, (_, row) => `<row r="${row + 1}"><c r="A${row + 1}" t="s"><v>${row}</v></c></row>`).join("");
  const book = zip(workbookFiles(`<worksheet><sheetData>${rows}</sheetData></worksheet>`, { "xl/sharedStrings.xml": `<sst>${strings}</sst>` }), false);
  const csv = new TextEncoder().encode("a\nb\nc\nd\ne\nf\ng\nh\ni");
  const { now } = performance;
  const later = globalThis.setTimeout;
  let clock = 0;
  let turns = 0;
  // Every look at the clock finds 10 ms gone, so the third row of three is where the page gets its turn.
  performance.now = () => (clock += 10);
  globalThis.setTimeout = ((...args: Parameters<typeof setTimeout>) => {
    turns += 1;
    return later(...args);
  }) as typeof setTimeout;
  try {
    assert.equal((await readSpreadsheet(csv)).sheets[0]!.rows.length, 9);
    assert.equal(turns, 3);
    assert.equal(cellText((await readSpreadsheet(book)).sheets[0]!.rows[8]![0]), "Row 9");
    assert.equal(turns, 9);
  } finally {
    performance.now = now;
    globalThis.setTimeout = later;
  }
});

/** The first element of a markup with these attributes, whatever their order. */
const element = (html: string, ...attributes: string[]) => html.match(/<[a-z]+ [^>]*>/g)!.find((tag) => attributes.every((attribute) => tag.includes(` ${attribute}`)));

test("the viewer: a read-only grid with letters, row numbers, the address bar, tabs, and only a window of a large sheet", () => {
  const rows = Array.from({ length: 5000 }, (_, row) => [`Row ${row + 1}`, row * 3, row % 2 === 0]);
  const html = renderToStaticMarkup(
    <Spreadsheet
      aria-label="Usage export"
      workbook={{ sheets: [{ name: "Usage", rows, merges: [{ top: 0, left: 0, bottom: 0, right: 1 }] }, { name: "Notes", rows: [["n"]] }] }}
      height={300}
    />,
  );
  assert.ok(element(html, 'role="grid"', 'aria-label="Usage export, Usage"', 'aria-readonly="true"', 'aria-rowcount="5001"', 'aria-colcount="4"', 'tabindex="0"'));
  assert.match(html, /class="fui-spreadsheet-address">A1</);
  assert.match(html, /role="columnheader" aria-colindex="2"[^>]*>A</);
  assert.match(html, /role="rowheader" aria-colindex="1"[^>]*>1</);
  assert.ok((html.match(/role="row"/g)?.length ?? 0) < 60);
  assert.match(html, /data-kind="number"[^>]*>3</);
  assert.match(html, /data-kind="boolean"[^>]*>TRUE</);
  assert.ok(element(html, 'role="gridcell"', 'aria-colspan="2"', 'aria-selected="true"'));
  // Firefox stops Tab at whatever scrolls, and here the tabs are the stops.
  assert.match(html, /<div class="fui-tabs-strip fui-spreadsheet-tabs" tabindex="-1"><div role="tablist" aria-label="Sheets"/);
  assert.match(html, /role="tab" aria-selected="true"/);
  const empty = renderToStaticMarkup(<Spreadsheet workbook={{ sheets: [{ name: "Blank", rows: [] }] }} />);
  assert.match(empty, /This sheet is empty\./);
  assert.doesNotMatch(empty, /tabindex/);
});

test("130,000 rows are drawn like thirty, and the margin is as wide as their longest address", () => {
  const rows = Array.from({ length: 130_000 }, (_, row) => [row, "a"]);
  const html = renderToStaticMarkup(<Spreadsheet workbook={{ sheets: [{ name: "Log", rows }] }} />);
  assert.ok(element(html, 'role="grid"', 'aria-rowcount="130001"'));
  assert.ok(html.match(/role="row"/g)!.length < 30);
  assert.match(html, /--fui-spreadsheet-gutter:67px/);
  assert.match(renderToStaticMarkup(<Spreadsheet workbook={{ sheets: [{ name: "Short", rows: [[1]] }] }} />), /--fui-spreadsheet-gutter:48px/);
});

test("what a file brings: a hidden column, merged cells once, a formula in words for a reader, an error, a cut sheet", () => {
  const book: Workbook = {
    sheets: [
      {
        name: "Plan",
        columnWidths: [80, 0, 60],
        merges: [{ top: 1, left: 0, bottom: 2, right: 0 }],
        rows: [
          ["Item", "secret", { value: 12, text: "12", formula: "SUM(C2:C3)" }],
          ["Both", "secret", { value: null, error: "#REF!", formula: "Old!A1" }],
          ["covered", "secret", 7],
        ],
        truncated: true,
      },
    ],
  };
  const html = renderToStaticMarkup(<Spreadsheet workbook={book} />);
  assert.doesNotMatch(html, /secret|covered|>B</);
  assert.equal(html.match(/role="columnheader"/g)!.length, 2);
  assert.equal(html.match(/>Both</g)!.length, 1);
  assert.ok(element(html, 'aria-rowspan="2"', "style=\"inset-block-start:0;inset-inline-start:48px;inline-size:80px;block-size:56px\""));
  assert.ok(element(html, 'aria-description="=SUM(C2:C3)"', 'data-kind="number"'));
  assert.match(html, /data-kind="error"[^>]*>#REF!</);
  assert.match(html, /only its first part is shown/);
});

test("a sheet with every column hidden says that it is empty, and has no active cell", () => {
  const html = renderToStaticMarkup(<Spreadsheet workbook={{ sheets: [{ name: "Plan", columnWidths: [0, 0], rows: [["a", "b"]] }] }} />);
  assert.match(html, /class="fui-spreadsheet-address"><\/span>.*This sheet is empty\./);
  assert.doesNotMatch(html, /role="grid"/);
});

test("merged cells that go past the last value are part of the sheet, and those that start there are not", () => {
  const rows = [["Rounds"], ["What to look at"]];
  const merges = [
    { top: 1, left: 0, bottom: 3, right: 1 },
    { top: 8, left: 0, bottom: 9, right: 0 },
  ];
  const html = renderToStaticMarkup(<Spreadsheet workbook={{ sheets: [{ name: "Plan", merges, rows }] }} />);
  assert.ok(element(html, 'role="grid"', 'aria-rowcount="5"'));
  assert.deepEqual([...html.matchAll(/role="rowheader"[^>]*>(\d+)</g)].map(([, number]) => number), ["1", "2", "3", "4"]);
});

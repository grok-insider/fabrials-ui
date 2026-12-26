import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dropzone, Spreadsheet, type Workbook } from "@fabrials/ui";
import { readSpreadsheet, SpreadsheetError } from "@fabrials/ui/spreadsheet";
import { Block, Frame, Page } from "./story-frame";

const meta = {
  title: "Tests/Documents",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const ACCOUNTS = ["North workspace", "Harbour lab", "Field office", "Night shift", "Orchard studio", "Quarry records"];

// Synthetic: a usage export as a reader would hand it over (values plus the text the file showed).
const BOOK: Workbook = {
  sheets: [
    {
      name: "Usage",
      frozen: { rows: 1, columns: 1 },
      columnWidths: [170, 96, 110, 80, 110, 70],
      rows: [
        ["Account", "Requests", "Cost", "Share", "Since", "Active"],
        ...Array.from({ length: 240 }, (_, index) => {
          const requests = 900 + ((index * 7919) % 41000);
          return [
            `${ACCOUNTS[index % ACCOUNTS.length]} ${Math.floor(index / ACCOUNTS.length) + 1}`,
            { value: requests, text: requests.toLocaleString("en-GB") },
            { value: requests * 0.03, text: `€${(requests * 0.03).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
            { value: requests / 100000, text: `${((requests / 100000) * 100).toFixed(1)}%` },
            { value: new Date(Date.UTC(2025, index % 12, 1 + (index % 27))), text: new Date(Date.UTC(2025, index % 12, 1 + (index % 27))).toISOString().slice(0, 10) },
            index % 5 !== 0,
          ];
        }),
        [],
        ["Total", { value: 0, text: "1,234,567", formula: "SUM(B2:B241)" }, { value: null, error: "#REF!", formula: "SUM(Archive!C2:C241)" }, "Totals come from the source file."],
      ],
      merges: [{ top: 242, left: 3, bottom: 242, right: 5 }],
    },
    {
      name: "Notes",
      rows: [["Synthetic data for the catalogue."], ["Ünïcode, emoji 🌒 and long text that the cell cuts with an ellipsis rather than wrapping across its neighbours."]],
      columnWidths: [320],
    },
    { name: "Empty", rows: [] },
  ],
};

// A title over every column and past the frozen one, a name that lasts six rows, a column the file hides, and a cut. It opens on the
// last of its sheets, which are more than fit under it.
const PLAN: Workbook = {
  sheets: [
    ...Array.from({ length: 9 }, (_, index) => ({ name: `Week ${31 + index}`, rows: [["Archived."]] })),
    {
      name: "Rounds",
      frozen: { rows: 2, columns: 1 },
      columnWidths: [96, 84, 0, 84, 84, 84, 84],
      rows: [
        ["Rounds of the week, by house and by day"],
        ["House", "Mon", "Hidden", "Tue", "Wed", "Thu", "Fri"],
        ...Array.from({ length: 12 }, (_, index) => [index % 6 ? null : ["Harbour", "Orchard"][index / 6]!, 4 + (index % 5), null, 7 - (index % 3), 5, index === 4 ? { value: null, error: "#N/A" } : 6, 3 + (index % 2)]),
      ],
      merges: [{ top: 0, left: 0, bottom: 0, right: 6 }, ...[2, 8].map((top) => ({ top, left: 0, bottom: top + 5, right: 0 }))],
      truncated: true,
    },
  ],
};

const ARABIC: Workbook = {
  sheets: [
    {
      name: "الاستخدام",
      frozen: { rows: 1, columns: 1 },
      columnWidths: [120, 84, 84, 84, 84, 84],
      rows: [["الحساب", "الطلبات", "التكلفة", "الحصة", "نشط", "ملاحظات"], ...Array.from({ length: 12 }, (_, index) => [`المختبر ${index + 1}`, 900 + index * 731, { value: 27 + index * 22, text: `€${27 + index * 22}.00` }, { value: 0.1, text: "10%" }, index % 2 === 0, null])],
    },
    { name: "ملاحظات", rows: [["بيانات تجريبية."]] },
  ],
};

function SheetsPage() {
  const [opened, setOpened] = useState<{ book: Workbook; name: string } | null>(null);
  const [problem, setProblem] = useState<string | undefined>();
  return (
    <Page
      title="Spreadsheets"
      description="A read-only workbook: letters and row numbers that stay in view, the file's frozen panes, merged cells, the address and contents of the active cell, and sheet tabs. Only the cells on screen are drawn."
    >
      <Block title="A workbook" description="Click a cell or use the arrows; Ctrl+Home and Ctrl+End go to the corners, Ctrl+C copies the cell.">
        <Spreadsheet workbook={BOOK} aria-label="Usage export" height={360} locale="en-GB" />
      </Block>
      <Block title="What a file brings" description="Merged cells that cross the frozen edge, a hidden column, an error, a sheet that was cut, and more sheets than fit. The second one reads from right to left.">
        <div style={{ display: "grid", alignItems: "start", gap: "var(--fui-space-4)", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
          <Spreadsheet workbook={PLAN} aria-label="Plan" defaultSheet={PLAN.sheets.length - 1} height={240} locale="en-GB" />
          <Frame dir="rtl">
            <Spreadsheet workbook={ARABIC} aria-label="تصدير" height={240} locale="ar-EG" labels={{ sheets: "الأوراق" }} />
          </Frame>
        </div>
      </Block>
      <Block title="Open a file" description="CSV, TSV and .xlsx are read in the browser with no dependency. An old .xls is refused with the reason.">
        <Dropzone
          label="Drop a spreadsheet here"
          buttonLabel="Choose a spreadsheet"
          accept=".csv,.tsv,.txt,.xlsx,.xlsm,.xls"
          multiple={false}
          error={problem}
          onFilesChange={async ([file]) => {
            if (!file) return;
            try {
              setOpened({ book: await readSpreadsheet(file, { locale: "en-GB" }), name: file.name });
              setProblem(undefined);
            } catch (error) {
              setOpened(null);
              setProblem(error instanceof SpreadsheetError ? error.message : "The file could not be read.");
            }
          }}
        />
        {opened ? <Spreadsheet workbook={opened.book} aria-label={opened.name} height={320} locale="en-GB" /> : null}
      </Block>
    </Page>
  );
}

export const Sheets: Story = { render: () => <SheetsPage /> };

/** As long as an export gets. Chrome holds no spread over so many rows. */
const longBook = (): Workbook => ({
  sheets: [
    {
      name: "Log",
      frozen: { rows: 1 },
      columnWidths: [96, 220, 84],
      rows: [["Entry", "Event", "Size"], ...Array.from({ length: 130_000 }, (_, index) => [index + 1, `Synced ${ACCOUNTS[index % ACCOUNTS.length]}`, (index * 7919) % 4096])],
    },
  ],
});

function LongPage() {
  const [book] = useState(longBook);
  return (
    <Page title="A long sheet" description="130,000 rows, of which the screen draws some twenty.">
      <Spreadsheet workbook={book} aria-label="Event log" height={360} locale="en-GB" />
    </Page>
  );
}

export const Long: Story = { render: () => <LongPage /> };

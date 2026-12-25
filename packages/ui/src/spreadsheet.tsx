"use client";
// A workbook to read. Only the cells on screen are drawn, so a sheet of a hundred thousand rows scrolls like a short one. Files are
// read by "@fabrials/ui/spreadsheet".

import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { useLabels, useLocale } from "./labels";
import { classes } from "./shared";
import { asCell, cellAddress, cellKind, cellText, columnName, type SheetMerge, type Workbook, type Worksheet } from "./spreadsheet-data";
import { useCopy } from "./use-copy";
import { useRevealSelected } from "./use-reveal-selected";
import { partAt, useScrollWindow } from "./use-scroll-window";

export type SpreadsheetLabels = {
  sheets: string;
  empty: string;
  truncated: string;
  copied: (address: string) => string;
};

const LABELS: SpreadsheetLabels = {
  sheets: "Sheets",
  empty: "This sheet is empty.",
  truncated: "The sheet is longer than this viewer reads; only its first part is shown.",
  copied: (address) => `${address} copied`,
};

export type SpreadsheetProps = Omit<ComponentProps<"div">, "children"> & {
  workbook: Workbook;
  /** The sheet on show (an index). */
  sheet?: number;
  defaultSheet?: number;
  onSheetChange?: (index: number) => void;
  /** For numbers and dates the file did not format; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
  /** The grid's height: a CSS length or px. */
  height?: number | string;
  /** In px, as the widths of the columns are. All of them grow with the text of a reader who has made it larger. */
  rowHeight?: number;
  /** For columns the file gives no width. */
  columnWidth?: number;
  labels?: Partial<SpreadsheetLabels>;
};

/** The height of the row of letters, in px. */
const LETTERS = 28;
const OVERSCAN = 4;
const NO_SHEET: Worksheet = { name: "", rows: [] };

type Layout = {
  rows: number;
  columns: number;
  /** How high a row is, and the one of the letters, in px. */
  rowHeight: number;
  letters: number;
  /** Where each column starts, and where the last one ends, in px. A hidden column ends where it starts. */
  left: number[];
  /** The column of the row numbers, as wide as the sheet's longest address: the bar writes the active one over it. */
  gutter: number;
  /** Without a value, or without a column to show one in. */
  empty: boolean;
};

function layOut({ rows, merges = [], columnWidths }: Worksheet, columnWidth: number, rowHeight: number, scale: number): Layout {
  let columns = 1;
  let valued = false;
  for (const row of rows) {
    if (row && row.length > columns) columns = row.length;
    valued ||= !!row?.some((cell) => cellKind(cell) !== "empty");
  }
  // A block of merged cells is shown whole, past the last value too.
  let count = Math.max(rows.length, 1);
  for (const { top, right, bottom } of merges) {
    columns = Math.max(columns, right + 1);
    if (top < rows.length) count = Math.max(count, bottom + 1);
  }
  const scaled = (size: number) => Math.round(size * scale);
  const left = [0];
  for (let column = 0; column < columns; column += 1) left.push(left[column]! + scaled(columnWidths?.[column] ?? columnWidth));
  return {
    rows: count,
    columns,
    rowHeight: scaled(rowHeight),
    letters: scaled(LETTERS),
    left,
    gutter: scaled(Math.max(48, Math.ceil(cellAddress(count - 1, columns - 1).length * 7.2) + 16)),
    empty: !valued || !left[columns],
  };
}

/** The size of the reader's text: 1 at 16 px to the rem. */
function useTextScale() {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => setScale(parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1), []);
  return scale;
}

/** The merged cells that hold a place, or the one cell there. */
const blockAt = (merges: SheetMerge[] | undefined, row: number, column: number): SheetMerge =>
  merges?.find(({ top, left, bottom, right }) => row >= top && row <= bottom && column >= left && column <= right) ?? { top: row, left: column, bottom: row, right: column };

/** The least scroll that shows a stretch in a window: whole, or a part of it when it is longer than the window. */
function nearest(start: number, end: number, at: number, size: number) {
  const long = end - start > size;
  if (long ? end > at && start < at + size : start >= at && end <= at + size) return at;
  return start < at === long ? end - size : start;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, index) => from + index);

type Drawn = Pick<Layout, "left" | "gutter" | "letters" | "rowHeight"> & {
  id: string;
  sheet: Worksheet;
  locale: Intl.LocalesArgument;
  frozenRows: number;
  frozenColumns: number;
  firstColumn: number;
  lastColumn: number;
};

/** Drawn again only when its columns or its share of the active cell change, not when its neighbours come and go. */
const SheetRow = /* @__PURE__ */ memo(function SheetRow({
  drawn: { id, sheet, locale, left, gutter, letters, rowHeight, frozenRows, frozenColumns, firstColumn, lastColumn },
  row,
  first,
  active,
}: {
  drawn: Drawn;
  row: number;
  /** The first row on show, which draws the merged cells that began above it. */
  first: boolean;
  /** The first column of the active cell when this row holds a part of it, else -1. */
  active: number;
}) {
  const merges = sheet.merges?.filter(({ top, bottom }) => row >= top && row <= bottom);
  const cells = (from: number, to: number, pane: number) => {
    const out: ReactNode[] = [];
    for (let column = from; column < to; column += 1) {
      const { top, left: start, bottom, right } = blockAt(merges, row, column);
      column = right;
      if ((row > top && !first) || left[start] === left[right + 1]) continue;
      const cell = asCell(sheet.rows[top]?.[start]);
      // Merged cells that cross out of a frozen pane are drawn on both sides of its edge. The second drawing is only a picture.
      const own = start >= pane && top >= (row < frozenRows ? 0 : frozenRows);
      out.push(
        <div
          key={start}
          id={own ? `${id}-r${top}c${start}` : undefined}
          role="gridcell"
          aria-hidden={!own || undefined}
          aria-rowindex={top === row ? undefined : top + 2}
          aria-colindex={start + 2}
          aria-rowspan={bottom > top ? bottom - top + 1 : undefined}
          aria-colspan={right > start ? right - start + 1 : undefined}
          aria-selected={start === active || undefined}
          aria-description={cell?.formula && `=${cell.formula}`}
          data-kind={cellKind(cell)}
          className="fui-spreadsheet-cell"
          style={{
            insetBlockStart: (top - row) * rowHeight,
            insetInlineStart: gutter + left[start]!,
            inlineSize: left[right + 1]! - left[start]!,
            blockSize: (bottom - top + 1) * rowHeight,
          }}
        >
          {cellText(cell, locale)}
        </div>,
      );
    }
    return out;
  };
  return (
    <div role="row" aria-rowindex={row + 2} className="fui-spreadsheet-row" style={{ insetBlockStart: letters + row * rowHeight, blockSize: rowHeight }}>
      <div className="fui-spreadsheet-pinned" style={{ inlineSize: gutter + left[frozenColumns]! }}>
        <div role="rowheader" aria-colindex={1} data-active={active < 0 ? undefined : ""} className="fui-spreadsheet-rowheader">
          {row + 1}
        </div>
        {cells(0, frozenColumns, 0)}
      </div>
      {cells(firstColumn, lastColumn, frozenColumns)}
    </div>
  );
});

/** One sheet, from its first cell: the bar and the grid. */
function SheetView({
  id,
  name,
  sheet,
  layout: { rows, columns, left, gutter, letters, rowHeight, empty },
  locale,
  height,
  text,
}: {
  id: string;
  name: string;
  sheet: Worksheet;
  layout: Layout;
  locale: Intl.LocalesArgument;
  height: number | string;
  text: SpreadsheetLabels;
}) {
  const scroller = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState({ row: 0, column: 0 });
  const [said, setSaid] = useState("");
  const { copy, status } = useCopy();

  const [frozenRows, frozenColumns, firstRow, lastRow, firstColumn, lastColumn] = useScrollWindow(
    scroller,
    (view) => {
      // What the file freezes stays in view for as long as it leaves a third of the window to the rest.
      const down = Math.min(sheet.frozen?.rows ?? 0, rows - 1);
      const across = Math.min(sheet.frozen?.columns ?? 0, columns - 1);
      const above = letters + down * rowHeight <= (view.height * 2) / 3 ? down : 0;
      const before = gutter + left[across]! <= (view.width * 2) / 3 ? across : 0;
      const from = Math.abs(view.left); // from right to left a scroller counts down from 0
      return [
        above,
        before,
        Math.max(above, Math.floor(view.top / rowHeight) + above - OVERSCAN),
        Math.min(rows, Math.ceil((view.top + view.height) / rowHeight) + OVERSCAN),
        Math.max(before, partAt(left, from + left[before]!) - OVERSCAN),
        Math.min(columns, partAt(left, from + view.width) + 1 + OVERSCAN),
      ] as const;
    },
    { left: 0, top: 0, width: 960, height: typeof height === "number" ? height : 420 },
    !empty,
  );
  const drawn = useMemo(
    () => ({ id, sheet, locale, left, gutter, letters, rowHeight, frozenRows, frozenColumns, firstColumn, lastColumn }),
    [id, sheet, locale, left, gutter, letters, rowHeight, frozenRows, frozenColumns, firstColumn, lastColumn],
  );

  /** A place of the sheet: inside it, and past a hidden column or, with nothing on show beyond, back from it. */
  const settle = (row: number, column: number, by = 1) => {
    const shown = (at: number, by: number) => {
      while (left[at] === left[at + 1]) at += by;
      return at;
    };
    const to = shown(Math.max(0, Math.min(column, columns - 1)), by);
    return { row: Math.max(0, Math.min(row, rows - 1)), column: to < 0 || to === columns ? shown(to - by, -by) : to };
  };
  const { row, column } = settle(place.row, place.column);
  const active = blockAt(sheet.merges, row, column);
  const cell = asCell(sheet.rows[active.top]?.[active.left]);
  const address = cellAddress(active.top, active.left);
  const isDrawn =
    (active.top < frozenRows || (active.bottom >= firstRow && active.top < lastRow)) &&
    (active.left < frozenColumns || (active.right >= firstColumn && active.left < lastColumn));

  const reveal = ({ top, left: start, bottom, right }: SheetMerge) => {
    const node = scroller.current;
    if (!node) return;
    const edge = left[frozenColumns]!;
    const forward = getComputedStyle(node).direction === "rtl" ? -1 : 1;
    if (top >= frozenRows)
      node.scrollTop = nearest((top - frozenRows) * rowHeight, (bottom + 1 - frozenRows) * rowHeight, node.scrollTop, node.clientHeight - letters - frozenRows * rowHeight);
    if (start >= frozenColumns) node.scrollLeft = forward * nearest(left[start]! - edge, left[right + 1]! - edge, forward * node.scrollLeft, node.clientWidth - gutter - edge);
  };
  const move = (toRow: number, toColumn: number, by?: number) => {
    const next = settle(toRow, toColumn, by);
    setPlace(next);
    reveal(blockAt(sheet.merges, next.row, next.column));
  };

  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey) return;
    const command = event.ctrlKey || event.metaKey;
    if (command && !event.shiftKey && event.key.toLowerCase() === "c") {
      const source = cellText(cell, locale) || (cell?.formula && `=${cell.formula}`);
      if (!source) return;
      event.preventDefault();
      setSaid(text.copied(address));
      void copy(source);
      return;
    }
    const node = event.currentTarget;
    const page = Math.max(1, Math.floor((node.clientHeight - letters) / rowHeight) - frozenRows - 1);
    const rtl = getComputedStyle(node).direction === "rtl";
    const steps: Record<string, [row: number, column: number, by?: number]> = {
      ArrowUp: [active.top - 1, column],
      ArrowDown: [active.bottom + 1, column],
      [rtl ? "ArrowRight" : "ArrowLeft"]: [row, active.left - 1, -1],
      [rtl ? "ArrowLeft" : "ArrowRight"]: [row, active.right + 1],
      Home: [command ? 0 : row, 0],
      End: [command ? rows - 1 : row, columns - 1, -1],
      PageUp: [row - page, column],
      PageDown: [row + page, column],
    };
    const step = steps[event.key];
    if (!step || (command && event.key !== "Home" && event.key !== "End")) return;
    event.preventDefault();
    move(...step);
    // The first cell may sit in a frozen pane, which is always in view.
    if (command && event.key === "Home") node.scrollTo(0, 0);
  };

  const heads = (from: number, to: number) =>
    range(from, to).map((at) =>
      left[at] === left[at + 1] ? null : (
        <div
          key={at}
          role="columnheader"
          aria-colindex={at + 2}
          data-active={at >= active.left && at <= active.right ? "" : undefined}
          className="fui-spreadsheet-letter"
          style={{ insetInlineStart: gutter + left[at]!, inlineSize: left[at + 1]! - left[at]! }}
        >
          {columnName(at)}
        </div>
      ),
    );
  const lines = (from: number, to: number) =>
    range(from, to).map((at) => <SheetRow key={at} drawn={drawn} row={at} first={at === from} active={at >= active.top && at <= active.bottom ? active.left : -1} />);

  return (
    <>
      <div className="fui-spreadsheet-bar">
        <span aria-hidden="true" className="fui-spreadsheet-address">
          {empty ? null : address}
        </span>
        <span aria-hidden="true" className="fui-spreadsheet-contents">
          {cell?.formula ? <span className="fui-spreadsheet-formula">={cell.formula}</span> : null}
          {cellText(cell, locale)}
        </span>
        <span aria-live="polite" className="fui-spreadsheet-said">
          {status === "copied" ? said : null}
        </span>
      </div>
      {sheet.truncated ? (
        <p className="fui-spreadsheet-note">
          <TriangleAlert aria-hidden="true" />
          {text.truncated}
        </p>
      ) : null}
      {empty ? (
        <p id={`${id}-grid`} className="fui-spreadsheet-empty" style={{ blockSize: height }}>
          {text.empty}
        </p>
      ) : (
        <div
          ref={scroller}
          id={`${id}-grid`}
          role="grid"
          tabIndex={0}
          aria-label={name}
          aria-readonly="true"
          aria-rowcount={rows + 1}
          aria-colcount={columns + 1}
          aria-activedescendant={isDrawn ? `${id}-r${active.top}c${active.left}` : undefined}
          className="fui-spreadsheet-grid"
          style={{ blockSize: height }}
          onKeyDown={keydown}
          onKeyUp={(event) => {
            if (event.key === "Tab") reveal(active);
          }}
          onMouseDown={(event) => {
            const pressed = (event.target as Element).closest('[role="gridcell"]');
            if (!pressed) return;
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            move(Number(pressed.closest("[aria-rowindex]")!.getAttribute("aria-rowindex")) - 2, Number(pressed.getAttribute("aria-colindex")) - 2);
          }}
        >
          <div className="fui-spreadsheet-canvas" style={{ inlineSize: gutter + left[columns]!, blockSize: letters + rows * rowHeight }}>
            <div className="fui-spreadsheet-head" style={{ blockSize: letters + frozenRows * rowHeight }}>
              <div role="row" aria-rowindex={1} className="fui-spreadsheet-row" style={{ blockSize: letters }}>
                <div className="fui-spreadsheet-pinned" style={{ inlineSize: gutter + left[frozenColumns]! }}>
                  {heads(0, frozenColumns)}
                </div>
                {heads(firstColumn, lastColumn)}
              </div>
              {lines(0, frozenRows)}
            </div>
            {lines(firstRow, lastRow)}
          </div>
        </div>
      )}
    </>
  );
}

/**
 * A workbook on screen, read-only. The grid is one tab stop: arrows move the active cell, Home and End go to the row's
 * ends (with Ctrl, the sheet's), Page Up and Page Down move a screen, Ctrl+C copies the cell. The bar above says where you
 * are and what the cell holds (its formula, when it has one); the tabs below change the sheet.
 */
export function Spreadsheet({
  workbook: { sheets },
  sheet: ownSheet,
  defaultSheet = 0,
  onSheetChange,
  locale: ownLocale,
  height = 420,
  rowHeight = 28,
  columnWidth = 96,
  labels,
  className,
  style,
  "aria-label": name,
  ...props
}: SpreadsheetProps) {
  const text = useLabels("spreadsheet", LABELS, labels);
  const locale = useLocale(ownLocale);
  const id = useId();
  const [chosen, setChosen] = useState(defaultSheet);
  const index = Math.max(0, Math.min(ownSheet ?? chosen, sheets.length - 1));
  const sheet = sheets[index] ?? NO_SHEET;
  const scale = useTextScale();
  const layout = useMemo(() => layOut(sheet, columnWidth, rowHeight, scale), [sheet, columnWidth, rowHeight, scale]);
  const strip = useRef<HTMLDivElement>(null);
  useRevealSelected(strip, sheets.length > 1);
  const show = (next: number) => {
    if (next === index) return;
    if (ownSheet === undefined) setChosen(next);
    onSheetChange?.(next);
  };
  return (
    <div {...props} data-slot="spreadsheet" className={classes("fui-spreadsheet", className)} style={{ "--fui-spreadsheet-gutter": `${layout.gutter}px`, ...style } as CSSProperties}>
      <SheetView key={index} id={id} name={name ? `${name}, ${sheet.name}` : sheet.name} sheet={sheet} layout={layout} locale={locale} height={height} text={text} />
      {sheets.length > 1 ? (
        <div ref={strip} className="fui-tabs-strip fui-spreadsheet-tabs" tabIndex={-1}>
          <div
            role="tablist"
            aria-label={text.sheets}
            className="fui-tabs-list"
            onKeyDown={(event) => {
              if (event.altKey || event.ctrlKey || event.metaKey) return;
              const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
              const steps: Record<string, number> = { ArrowLeft: index - forward, ArrowRight: index + forward, Home: 0, End: sheets.length - 1 };
              const step = steps[event.key];
              if (step === undefined) return;
              event.preventDefault();
              const next = (step + sheets.length) % sheets.length;
              show(next);
              (event.currentTarget.children[next] as HTMLElement).focus();
            }}
          >
            {sheets.map(({ name: tab }, position) => (
              <button
                key={position}
                type="button"
                role="tab"
                aria-selected={position === index}
                aria-controls={`${id}-grid`}
                data-active={position === index ? "" : undefined}
                tabIndex={position === index ? 0 : -1}
                className="fui-tab"
                onClick={() => show(position)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

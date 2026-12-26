"use client";
import { useId, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  Button,
  Checkbox,
  NativeSelect,
  SearchInput,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  plural,
} from "@fabrials/ui";
import { cn } from "@/lib/utils";

export interface DataColumn<T> {
  key: keyof T & string;
  label: string;
  /** Digits under digits, at the end of the column. */
  numeric?: boolean;
  render?: (row: T) => ReactNode;
}

export function SearchFilter({
  query,
  onQueryChange,
  options = [],
  filter = "",
  onFilterChange,
  placeholder = "Search records",
}: {
  query: string;
  onQueryChange: (query: string) => void;
  options?: { value: string; label: string }[];
  filter?: string;
  onFilterChange?: (value: string) => void;
  /** The words in the empty field, and its name. */
  placeholder?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <SearchInput
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onValueChange={onQueryChange}
        className="min-w-52 flex-1"
      />
      {options.length > 0 && (
        <NativeSelect
          aria-label="Category"
          value={filter}
          onChange={(event) => onFilterChange?.(event.target.value)}
          className="w-auto min-w-40"
        >
          <option value="">All categories</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      )}
    </div>
  );
}

const compare = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a ?? "").localeCompare(String(b ?? ""), "en");

/**
 * Records with a name in the first column, which sort by any of them, turn pages and can be picked. Each is one line, and the
 * table scrolls where they do not fit.
 */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  pageSize = 5,
  selected = [],
  onSelectionChange,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  pageSize?: number;
  selected?: string[];
  onSelectionChange?: (ids: string[]) => void;
}) {
  const id = useId();
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<{ key: keyof T & string; direction: 1 | -1 } | null>(null);
  const sorted = useMemo(
    () => (sort ? [...rows].sort((a, b) => compare(a[sort.key], b[sort.key]) * sort.direction) : rows),
    [rows, sort],
  );
  const size = Math.max(1, pageSize);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages - 1);
  const first = current * size;
  const total = plural(rows.length, { one: "{count} record", other: "{count} records" });

  return (
    <div className="grid gap-2">
      <Table aria-label="Records" className="whitespace-nowrap">
        <TableHeader>
          <TableRow>
            {onSelectionChange && (
              <TableHead className="w-10 pe-0">
                <span className="sr-only">Select</span>
              </TableHead>
            )}
            {columns.map((column) => {
              const direction = sort?.key === column.key ? sort.direction : undefined;
              const Arrow = direction === -1 ? ArrowDown : ArrowUp;
              return (
                <TableHead
                  key={column.key}
                  data-numeric={column.numeric || undefined}
                  aria-sort={direction && (direction === 1 ? "ascending" : "descending")}
                >
                  <Button
                    variant="ghost"
                    size="xs"
                    // Its words stand on the line of the column, and its padding and its edge outside of it.
                    className={cn("-mx-[9px] -my-1.5 max-w-none align-middle text-inherit", column.numeric && "flex-row-reverse")}
                    onClick={() => {
                      setSort({ key: column.key, direction: direction === 1 ? -1 : 1 });
                      setPage(0);
                    }}
                  >
                    {column.label}
                    {/* Its room is there before it is, so that sorting moves no column. */}
                    <Arrow aria-hidden className={cn(!direction && "invisible")} />
                  </Button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.slice(first, first + size).map((row) => {
            const picked = selected.includes(row.id);
            return (
              <TableRow key={row.id} data-selected={picked || undefined}>
                {onSelectionChange && (
                  <TableCell className="pe-0">
                    <Checkbox
                      aria-labelledby={`${id}-${row.id}`}
                      checked={picked}
                      onCheckedChange={(checked) =>
                        onSelectionChange(checked ? [...selected, row.id] : selected.filter((item) => item !== row.id))
                      }
                    />
                  </TableCell>
                )}
                {columns.map((column, index) => {
                  const value = column.render?.(row) ?? String(row[column.key] ?? "");
                  return index === 0 ? (
                    <TableHead key={column.key} scope="row" id={`${id}-${row.id}`} className="font-medium">
                      {value}
                    </TableHead>
                  ) : (
                    <TableCell key={column.key} data-numeric={column.numeric || undefined}>
                      {value}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={columns.length + (onSelectionChange ? 1 : 0)} className="h-24 text-muted-foreground">
                No matching records.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span role="status">{pages > 1 ? `${first + 1}–${Math.min(first + size, rows.length)} of ${total}` : total}</span>
        {pages > 1 && (
          <div className="flex gap-2">
            {/* Focusable when off, so that the keyboard keeps its place on the first and the last page. */}
            <Button size="sm" variant="outline" focusableWhenDisabled disabled={current === 0} onClick={() => setPage(current - 1)}>
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              focusableWhenDisabled
              disabled={current + 1 === pages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

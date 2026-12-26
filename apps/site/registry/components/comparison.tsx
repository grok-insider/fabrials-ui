import type { ReactNode } from "react";
import { Badge, Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@fabrials/ui";
import { cn } from "@/lib/utils";

export interface ComparisonColumn {
  id: string;
  title: string;
  subtitle?: string;
  visual?: ReactNode;
  action?: ReactNode;
  /** The option to choose: its column is filled and says "Best fit". */
  recommended?: boolean;
}

export interface ComparisonRow {
  id: string;
  label: string;
  values: Record<string, ReactNode>;
  /** Tints the row that decides. */
  highlighted?: boolean;
}

// The names of the rows stay in sight while a table wider than its place scrolls.
const NAME = "sticky start-0 z-1 align-top break-words text-muted-foreground";

/** Options side by side. The host decides which one to recommend and which rows to point at. */
export function Comparison({
  columns,
  rows,
  caption,
  note,
}: {
  columns: ComparisonColumn[];
  rows: ComparisonRow[];
  /** The name of the table. */
  caption: string;
  /** Why the table points where it does: over it, and said when it changes. */
  note?: ReactNode;
}) {
  // Each option has 7rem at least, and the names take what that leaves, between 8 and 10.
  const options = `${columns.length * 7}rem`;
  return (
    <div className="@container w-full min-w-0">
      <div role="status" className={cn("text-sm", note ? "mb-3" : undefined)}>
        {note}
      </div>
      <Table aria-label={caption} className="table-fixed" style={{ minWidth: `calc(${options} + 8rem)` }}>
        <TableHeader>
          <TableRow>
            <TableCell className={NAME} style={{ width: `clamp(8rem, 100cqi - ${options}, 10rem)` }} />
            {columns.map((column) => (
              <TableHead
                key={column.id}
                data-recommended={column.recommended || undefined}
                className={cn("py-4 align-top whitespace-normal", column.recommended && "bg-fill")}
              >
                {column.visual}
                <span className="block text-sm font-semibold text-foreground">{column.title}</span>
                {column.subtitle}
                {column.recommended && (
                  <Badge variant="outline" className="mt-2 flex w-fit">
                    Best fit
                  </Badge>
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} data-selected={row.highlighted || undefined} className="group">
              <TableHead scope="row" className={cn(NAME, !row.highlighted && "bg-card group-hover:bg-[var(--fui-surface-hover)]")}>
                {row.label} {row.highlighted && <span className="sr-only">(highlighted)</span>}
              </TableHead>
              {columns.map((column) => (
                <TableCell key={column.id} className={cn("align-top", column.recommended && !row.highlighted && "bg-fill")}>
                  {row.values[column.id] ?? <span className="text-muted-foreground">Not stated</span>}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {columns.some((column) => column.action) && (
          <TableFooter>
            <TableRow>
              <TableHead scope="row" className={cn(NAME, "align-middle font-normal")}>
                Your choice
              </TableHead>
              {columns.map((column) => (
                <TableCell key={column.id} className={column.recommended ? "bg-fill" : undefined}>
                  {column.action}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </div>
  );
}

import type { ReactNode } from "react";

type Column = { id: string; title: string; subtitle: string; visual: ReactNode; action: ReactNode };
type Row = { id: string; label: string; highlighted?: boolean; values: Record<string, ReactNode> };

/** The table of the recorded film. The film has its own size, colours and stylesheet, so it does not draw the block. */
export function FilmComparison({ caption, columns, rows }: { caption: string; columns: Column[]; rows: Row[] }) {
  return (
    <div className="comparison-view">
      <table>
        <thead>
          <tr>
            <th>{caption}</th>
            {columns.map((column) => (
              <th key={column.id}>
                {column.visual}
                <div>{column.title}</div>
                <div>{column.subtitle}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-highlighted={row.highlighted || undefined}>
              <th>{row.label}</th>
              {columns.map((column) => (
                <td key={column.id}>{row.values[column.id]}</td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Your choice</td>
            {columns.map((column) => (
              <td key={column.id}>{column.action}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

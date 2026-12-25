import type { ReactNode } from "react";
import { Check } from "lucide-react";

export const NOOP = () => {};

/** A piece that is larger than its card, whole and smaller. */
export function Small({ at, children }: { at: number; children: ReactNode }) {
  return (
    <div className="w-full" style={{ zoom: at }}>
      {children}
    </div>
  );
}

/** A page, or a part of one, in a small window: what the piece fixes to the page is fixed to this one, and cut by its edges. */
export function Screen({ at = 0.6, children }: { at?: number; children: ReactNode }) {
  return (
    <div className="h-full w-full rounded-plate border" style={{ zoom: at, contain: "layout paint" }}>
      {children}
    </div>
  );
}

// What opens over the page is drawn at the end of it and takes the focus, so a card cannot hold the real one: it holds the plate
// and the rows of the real one, still.

export function Menu({ rows, chosen, children }: { rows: ReactNode[]; chosen?: number; children?: ReactNode }) {
  return (
    <div className="fui-menu w-full max-w-none">
      {rows.map((row, index) => (
        <div className="fui-menu-item" data-highlighted={index === 0 || undefined} key={index}>
          {row}
          {index === chosen && (
            <span className="fui-menu-indicator">
              <Check aria-hidden />
            </span>
          )}
        </div>
      ))}
      {children}
    </div>
  );
}

export function Question({ title, children, answers }: { title: string; children?: ReactNode; answers: ReactNode }) {
  return (
    <div className="fui-dialog static w-full [--fui-dialog-pad:1.25rem] [--fui-dialog-shadow:var(--fui-overlay-shadow)]">
      <div className="fui-dialog-header mb-0">
        <p className="fui-dialog-title">{title}</p>
      </div>
      {children}
      <div className="fui-dialog-footer mt-4">{answers}</div>
    </div>
  );
}

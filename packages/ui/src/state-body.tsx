import type { ReactNode } from "react";
import type { HeadingLevel } from "./page-header";

/** The words of a state and what to do about it, for `StatePanel` and `StatePage`. */
export function StateBody({
  title,
  description,
  actions,
  headingLevel,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  headingLevel: HeadingLevel;
  children?: ReactNode;
}) {
  const Heading = `h${headingLevel}` as "h2";
  return (
    <div className="fui-state-body">
      <div className="fui-state-text">
        <Heading className="fui-state-title">{title}</Heading>
        {description ? <p className="fui-description">{description}</p> : null}
        {children ? <div className="fui-state-content">{children}</div> : null}
      </div>
      {actions ? <div className="fui-actions">{actions}</div> : null}
    </div>
  );
}

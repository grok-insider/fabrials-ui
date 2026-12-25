"use client";
// The words the frame of a page says by itself, read from `LabelsProvider`. They are leaves of their own so that `WorkspaceShell`
// and `CollectionToolbar` stay plain components that a Server Component renders. Internal.

import type { ComponentProps } from "react";
import { useLabels } from "./labels";
import type { WorkspaceShellLabels } from "./layouts";
import type { CollectionToolbarLabels } from "./page-header";

const SHELL_LABELS: WorkspaceShellLabels = { skip: "Skip to content" };
const TOOLBAR_LABELS: CollectionToolbarLabels = { label: "Collection controls" };

export function SkipLink({ children, ...props }: ComponentProps<"a">) {
  const labels = useLabels("workspaceShell", SHELL_LABELS);
  return (
    <a className="fui-skip-link" {...props}>
      {children ?? labels.skip}
    </a>
  );
}

export function CollectionControls({ label, ...props }: ComponentProps<"div"> & { label?: string }) {
  const labels = useLabels("collectionToolbar", TOOLBAR_LABELS);
  return <div className="fui-collection-toolbar" role="group" aria-label={label ?? labels.label} {...props} />;
}

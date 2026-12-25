"use client";
// The browser's file input underneath and our surface on top, as in `FileInput`.

import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Upload } from "lucide-react";
import { buttonVariants } from "./button-variants";
import { useFieldControl } from "./field-context";
import { sortFiles, type FileRejection } from "./file-accept";
import { useLabels } from "./labels";
import { classes, idList } from "./shared";

export { acceptsFile, sortFiles, type FileRejection } from "./file-accept";

const LABELS: Record<"label" | "button" | "drop", ReactNode> = { label: "Drop files here", button: "Choose files", drop: "Drop to add" };

export type DropzoneProps = {
  /** The visible text, in the interface's language. */
  label?: ReactNode;
  /** The button inside the zone that opens the picker. */
  buttonLabel?: ReactNode;
  description?: ReactNode;
  /** Shown while files are dragged over the zone. */
  dropLabel?: ReactNode;
  accept?: string;
  multiple?: boolean;
  /** Bytes. Larger files are refused with reason "size". */
  maxSize?: number;
  maxFiles?: number;
  disabled?: boolean;
  name?: string;
  onFilesChange?: (files: File[]) => void;
  onFilesRejected?: (rejections: FileRejection[]) => void;
  error?: ReactNode;
  /** Below the zone: the host's list of chosen files (FileThumb rows). */
  children?: ReactNode;
  className?: string;
  id?: string;
};

type DropzoneControl = Pick<DropzoneProps, "id" | "disabled"> & { "aria-describedby"?: string; "aria-invalid"?: boolean };

/**
 * Where files are dropped or chosen. The zone is a large target for a drag; the keyboard reaches the real file input
 * through the button inside it. Files that do not match `accept`, `maxSize` or `maxFiles` are reported, not kept.
 */
export function Dropzone({
  label,
  buttonLabel,
  description,
  dropLabel,
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  name,
  onFilesChange,
  onFilesRejected,
  error,
  children,
  className,
  ...props
}: DropzoneProps) {
  const labels = useLabels("dropzone", LABELS, { label, button: buttonLabel, drop: dropLabel });
  // Not `required`: the input is emptied after each choice, so the browser would hold back a form that has its files.
  const { id, disabled, "aria-describedby": describedBy, "aria-invalid": wrong } = useFieldControl<DropzoneControl>(props);
  const invalid = !!error || wrong === true;
  const generated = useId();
  const base = id ?? generated;
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);
  const take = (files: File[]) => {
    const { accepted, rejected } = sortFiles(files, { accept, maxSize, maxFiles, multiple });
    if (accepted.length) onFilesChange?.(accepted);
    if (rejected.length) onFilesRejected?.(rejected);
  };
  const enter = (event: DragEvent<HTMLDivElement>) => {
    if (disabled || !Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };
  return (
    <div className={classes("fui-dropzone-field", className)}>
      <div
        className="fui-dropzone"
        data-dragging={dragging ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        onDragEnter={enter}
        onDragOver={(event) => {
          if (disabled || !Array.from(event.dataTransfer.types).includes("Files")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          if (disabled) return;
          event.preventDefault();
          depth.current = 0;
          setDragging(false);
          take(Array.from(event.dataTransfer.files));
        }}
      >
        <Upload aria-hidden="true" className="fui-dropzone-icon" />
        <p className="fui-dropzone-label">{dragging ? labels.drop : labels.label}</p>
        {description ? (
          <p className="fui-description fui-dropzone-description" id={`${base}-description`}>
            {description}
          </p>
        ) : null}
        <label
          className={classes(buttonVariants({ variant: "outline", size: "sm" }), "fui-dropzone-button")}
          data-variant="outline"
          data-size="sm"
          data-disabled={disabled ? "" : undefined}
        >
          <input
            id={base}
            type="file"
            name={name}
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            className="fui-sr-only"
            aria-describedby={idList(describedBy, !!description && `${base}-description`, !!error && `${base}-error`)}
            aria-invalid={invalid || undefined}
            onChange={(event) => {
              take(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = "";
            }}
          />
          {labels.button}
        </label>
      </div>
      {error ? (
        <p className="fui-field-error" id={`${base}-error`} role="alert">
          {error}
        </p>
      ) : null}
      {children}
    </div>
  );
}

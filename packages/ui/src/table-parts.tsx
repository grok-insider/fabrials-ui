// The parts of a table have no hook in them, so a Server Component can write its rows; only the scroll region round them does.
import type { ComponentProps } from "react";

export function TableHeader(props: ComponentProps<"thead">) {
  return <thead {...props} />;
}
export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />;
}
export function TableFooter(props: ComponentProps<"tfoot">) {
  return <tfoot {...props} />;
}
export function TableRow(props: ComponentProps<"tr">) {
  return <tr {...props} />;
}
export function TableHead({
  numeric,
  ...props
}: ComponentProps<"th"> & { numeric?: boolean }) {
  return <th scope="col" data-numeric={numeric || undefined} {...props} />;
}
export function TableCell({
  numeric,
  ...props
}: ComponentProps<"td"> & { numeric?: boolean }) {
  return <td data-numeric={numeric || undefined} {...props} />;
}
export function TableCaption(props: ComponentProps<"caption">) {
  return <caption {...props} />;
}

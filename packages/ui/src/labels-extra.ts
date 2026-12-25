// The words 0.12 adds to what a `LabelsProvider` can set, for the components of this package that gained one. Types only:
// the defaults live beside each component. `@fabrials/ai-ui` adds its own scopes in its own `labels.ts`.
import type { AlertLabels } from "./alert";
import type { CommandLabels } from "./command";
import type { ConfirmLabels } from "./confirm-dialog";
import type { CountLabels } from "./count";
import type { ColorRampLabels } from "./chart";
import type { DialogLabels } from "./dialog";
import type { FieldLabels } from "./field-parts";
import type { SidePanelLabels } from "./side-panel";
import type { ToasterLabels } from "./toaster";

declare module "@fabrials/ui" {
  interface FabrialsLabels {
    alert?: Partial<AlertLabels>;
    colorRamp?: Partial<ColorRampLabels>;
    command?: Partial<CommandLabels>;
    confirm?: Partial<ConfirmLabels>;
    count?: Partial<CountLabels>;
    dialog?: Partial<DialogLabels>;
    field?: Partial<FieldLabels>;
    sidePanel?: Partial<SidePanelLabels>;
    toaster?: Partial<ToasterLabels>;
  }
}

export type { AlertLabels, ColorRampLabels, CountLabels, FieldLabels };

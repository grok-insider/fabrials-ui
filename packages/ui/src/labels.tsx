"use client";
// A product's words and locale, set once. A component reads its own scope with `useLabels` and its locale with `useLocale`;
// what it is given as props always wins. `@fabrials/ai-ui` adds its scopes to `FabrialsLabels` by declaration merging.

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { AlertLabels } from "./alert";
import type { BulkActionsLabels } from "./bulk-actions";
import type { CalendarLabels, DatePickerLabels } from "./calendar";
import type { CarouselLabels } from "./carousel-logic";
import type { ColorRampLabels, SeriesChartLabels } from "./chart";
import type { ChoiceFeedbackLabels, ChoiceGroupLabels } from "./choice-group";
import type { ClipButtonLabels, ClipNoteLabels, SpeedToggleLabels } from "./clip-player";
import type { CodePanelLabels } from "./code-panel";
import type { CommandLabels } from "./command";
import type { CountLabels } from "./count";
import type { CountdownLabels } from "./countdown";
import type { DialogLabels } from "./dialog-parts";
import type { DropOverlayLabels } from "./drop-overlay";
import type { ErrorBoundaryLabels } from "./error-boundary";
import type { FieldLabels } from "./field-parts";
import type { FilterChipLabels } from "./filter-chip";
import type { MediaGridLabels } from "./image";
import type { ViewerLabels } from "./image-viewer";
import type { WorkspaceShellLabels } from "./layouts";
import type { AnnotationLabels, MarkLabels, TextDiffLabels } from "./marked-text";
import type { MultiSelectLabels } from "./multi-select";
import type { BreadcrumbLabels, PaginationLabels } from "./navigation";
import type { OnScreenKeyboardLabels } from "./on-screen-keyboard";
import type { CollectionToolbarLabels } from "./page-header";
import type { PlayerLabels } from "./player-frame";
import type { RecorderLabels } from "./recorder";
import type { RevealCardLabels } from "./reveal-card";
import type { SidePanelLabels } from "./side-panel";
import type { SidebarLabels } from "./sidebar";
import type { SidebarAccountLabels } from "./sidebar-account";
import type { CopyButtonLabels, SnippetLabels } from "./snippet";
import type { SpreadsheetLabels } from "./spreadsheet";
import type { StatLabels } from "./stat-trend";
import type { BackButtonLabels, ErrorStateLabels } from "./state-page";
import type { StepControlsLabels } from "./step-controls";
import type { TableLabels } from "./table";
import type { ToasterLabels } from "./toaster";
import type { ThemePreference } from "./toggle-group";
import type { ConfirmLabels } from "./use-confirm-action";
import type { ZoomPanLabels } from "./zoom-pan";

/**
 * The words of each component a `LabelsProvider` can set, one optional key per scope. Another package adds its own:
 * `declare module "@fabrials/ui" { interface FabrialsLabels { myScope?: Partial<MyLabels> } }`.
 */
export interface FabrialsLabels {
  alert?: Partial<AlertLabels>;
  animatedImage?: { play?: string; pause?: string };
  backButton?: Partial<BackButtonLabels>;
  breadcrumb?: Partial<BreadcrumbLabels>;
  bulkActions?: Partial<BulkActionsLabels>;
  calendar?: Partial<CalendarLabels>;
  carousel?: Partial<CarouselLabels>;
  chart?: Partial<SeriesChartLabels>;
  choiceFeedback?: Partial<ChoiceFeedbackLabels>;
  choiceGroup?: Partial<ChoiceGroupLabels>;
  clipButton?: Partial<ClipButtonLabels>;
  clipNote?: Partial<ClipNoteLabels>;
  codePanel?: Partial<CodePanelLabels>;
  collectionToolbar?: Partial<CollectionToolbarLabels>;
  colorRamp?: Partial<ColorRampLabels>;
  combobox?: { trigger?: string; clear?: string; remove?: string };
  command?: Partial<CommandLabels>;
  confirm?: Partial<ConfirmLabels>;
  copyButton?: Partial<CopyButtonLabels>;
  count?: Partial<CountLabels>;
  countdown?: Partial<CountdownLabels>;
  datePicker?: Partial<DatePickerLabels>;
  dialog?: Partial<DialogLabels>;
  dropOverlay?: Partial<DropOverlayLabels>;
  dropzone?: { label?: ReactNode; button?: ReactNode; drop?: ReactNode };
  editableText?: { trigger?: string; pending?: string };
  errorBoundary?: Partial<ErrorBoundaryLabels>;
  errorState?: Partial<ErrorStateLabels>;
  field?: Partial<FieldLabels>;
  fileInput?: { clear?: string };
  filterChip?: Partial<FilterChipLabels>;
  imageViewer?: Partial<ViewerLabels>;
  inputOtp?: { slot?: (position: number, length: number) => string };
  markedText?: Partial<MarkLabels & AnnotationLabels>;
  mediaGrid?: Partial<MediaGridLabels>;
  multiSelect?: Partial<MultiSelectLabels>;
  numberField?: { decrement?: string; increment?: string };
  onScreenKeyboard?: Partial<OnScreenKeyboardLabels>;
  pagination?: Partial<PaginationLabels>;
  passwordInput?: { show?: string; capsLock?: ReactNode };
  player?: Partial<PlayerLabels>;
  recorder?: Partial<RecorderLabels>;
  revealCard?: Partial<RevealCardLabels>;
  searchInput?: { clear?: string };
  sidebar?: Partial<SidebarLabels>;
  sidebarAccount?: SidebarAccountLabels;
  sidePanel?: Partial<SidePanelLabels>;
  snippet?: Partial<SnippetLabels>;
  speedToggle?: Partial<SpeedToggleLabels> & Record<string, string>;
  spreadsheet?: Partial<SpreadsheetLabels>;
  stat?: Partial<StatLabels>;
  stepControls?: Partial<StepControlsLabels>;
  table?: Partial<TableLabels>;
  textDiff?: Partial<TextDiffLabels>;
  themeSwitcher?: Partial<Record<ThemePreference, ReactNode>> & { label?: string };
  toaster?: Partial<ToasterLabels>;
  workspaceShell?: Partial<WorkspaceShellLabels>;
  zoomPan?: Partial<ZoomPanLabels>;
}

type Locale = NonNullable<Intl.LocalesArgument>;

type LabelsValue = { labels: FabrialsLabels; locale?: Locale };

const LabelsContext = createContext<LabelsValue>({ labels: {} });

// A key set to undefined means "not given": it never hides the layer below.
function layer<T extends object>(...layers: Array<Partial<T> | undefined>): T {
  const merged: Record<string, unknown> = {};
  for (const item of layers) {
    if (!item) continue;
    for (const [key, value] of Object.entries(item)) if (value !== undefined) merged[key] = value;
  }
  return merged as T;
}

export type LabelsProviderProps = {
  /**
   * The words, by component scope. A scope given here is merged over the same scope of a provider further out. Keep the object in a
   * constant: a new one on every render draws again whatever reads it.
   */
  labels?: FabrialsLabels;
  /** The locale for numbers, dates and plurals of every component inside that is not given its own. */
  locale?: Locale;
  children?: ReactNode;
};

/**
 * Sets the words and the locale of every component inside it. It is a client component, and label functions cannot cross
 * from a Server Component: render it from a client module of the product, next to its other providers.
 */
export function LabelsProvider({ labels, locale, children }: LabelsProviderProps) {
  const parent = useContext(LabelsContext);
  const value = useMemo<LabelsValue>(() => {
    const merged: Record<string, object | undefined> = { ...parent.labels };
    for (const [scope, own] of Object.entries(labels ?? {})) {
      if (own) merged[scope] = merged[scope] ? layer(merged[scope], own) : own;
    }
    return { labels: merged as FabrialsLabels, locale: locale ?? parent.locale };
  }, [parent, labels, locale]);
  return <LabelsContext.Provider value={value}>{children}</LabelsContext.Provider>;
}

/**
 * A component's words: its defaults, then the provider's for its scope, then its own `labels` prop. The result keeps its
 * identity while the three inputs keep theirs, so pass `defaults` as a module constant.
 */
export function useLabels<T extends object>(scope: keyof FabrialsLabels, defaults: T, own?: Partial<T>): T {
  const provided = useContext(LabelsContext).labels[scope] as Partial<T> | undefined;
  return useMemo(() => (provided || own ? layer(defaults, provided, own) : defaults), [defaults, provided, own]);
}

/** The locale somebody chose: the component's own, else the provider's, else none. For a default that is not a locale's. */
export function useProvidedLocale(own?: Intl.LocalesArgument): Locale | undefined {
  const provided = useContext(LabelsContext).locale;
  return own ?? provided;
}

/** The locale a component formats with: its own `locale` prop, else the provider's, else "en". */
export function useLocale(own?: Intl.LocalesArgument): Locale {
  return useProvidedLocale(own) ?? "en";
}

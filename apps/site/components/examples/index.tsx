"use client";

import type { ComponentType, ReactNode } from "react";
import dynamic from "next/dynamic";
import type { ExampleSet } from "./types";

type Show = ComponentType<{ children: (set: ExampleSet) => ReactNode }>;

const show =
  (set: ExampleSet): Show =>
  ({ children }) =>
    children(set);

/**
 * The examples of each page, by slug: a page loads the file of its own and no other. Each import is written out, because that is
 * where Next reads what a page needs and names it in its HTML, and where scripts/example-sets.ts reads which set is whose.
 */
export const exampleSets: Record<string, Show> = {
  accordion: dynamic(() => import("./structure").then((file) => show(file.accordionExamples))),
  "activity-disclosure": dynamic(() => import("./activity").then((file) => show(file.activityExamples))),
  "agent-thinking": dynamic(() => import("./agent-thinking").then((file) => show(file.agentThinkingExamples))),
  alert: dynamic(() => import("./status").then((file) => show(file.alertExamples))),
  attachments: dynamic(() => import("./composer").then((file) => show(file.attachmentsExamples))),
  avatar: dynamic(() => import("./data").then((file) => show(file.avatarExamples))),
  "avatar-group": dynamic(() => import("./avatar-group").then((file) => show(file.avatarGroupExamples))),
  badge: dynamic(() => import("./status").then((file) => show(file.badgeExamples))),
  button: dynamic(() => import("./actions").then((file) => show(file.buttonExamples))),
  card: dynamic(() => import("./data").then((file) => show(file.cardExamples))),
  carousel: dynamic(() => import("./carousel").then((file) => show(file.carouselExamples))),
  "chart-legend": dynamic(() => import("./chart-legend").then((file) => show(file.chartLegendExamples))),
  "chat-composer": dynamic(() => import("./composer").then((file) => show(file.composerExamples))),
  "chat-message": dynamic(() => import("./chat-message").then((file) => show(file.chatMessageExamples))),
  checkbox: dynamic(() => import("./forms").then((file) => show(file.checkboxExamples))),
  "choice-group": dynamic(() => import("./answers").then((file) => show(file.choiceGroupExamples))),
  "clip-button": dynamic(() => import("./sound").then((file) => show(file.clipButtonExamples))),
  "code-block": dynamic(() => import("./code-block").then((file) => show(file.codeBlockExamples))),
  combobox: dynamic(() => import("./combobox").then((file) => show(file.comboboxExamples))),
  command: dynamic(() => import("./command").then((file) => show(file.commandExamples))),
  "composer-select": dynamic(() => import("./composer-select").then((file) => show(file.composerSelectExamples))),
  "consumption-view": dynamic(() => import("./consumption-view").then((file) => show(file.consumptionViewExamples))),
  "context-meter": dynamic(() => import("./context-meter").then((file) => show(file.contextMeterExamples))),
  conversation: dynamic(() => import("./conversation").then((file) => show(file.conversationExamples))),
  countdown: dynamic(() => import("./states").then((file) => show(file.countdownExamples))),
  dialog: dynamic(() => import("./structure").then((file) => show(file.dialogExamples))),
  "dither-canvas": dynamic(() => import("./dither-canvas").then((file) => show(file.ditherCanvasExamples))),
  drawer: dynamic(() => import("./drawer").then((file) => show(file.drawerExamples))),
  "drop-overlay": dynamic(() => import("./drop-overlay").then((file) => show(file.dropOverlayExamples))),
  "dropdown-menu": dynamic(() => import("./structure").then((file) => show(file.dropdownMenuExamples))),
  "editable-message": dynamic(() => import("./editable-message").then((file) => show(file.editableMessageExamples))),
  "editable-text": dynamic(() => import("./editable-text").then((file) => show(file.editableTextExamples))),
  field: dynamic(() => import("./forms").then((file) => show(file.fieldExamples))),
  "field-parts": dynamic(() => import("./field-parts").then((file) => show(file.fieldPartsExamples))),
  "generation-frame": dynamic(() => import("./generation-frame").then((file) => show(file.generationExamples))),
  "hover-card": dynamic(() => import("./hover-card").then((file) => show(file.hoverCardExamples))),
  "icon-button": dynamic(() => import("./actions").then((file) => show(file.iconButtonExamples))),
  image: dynamic(() => import("./image").then((file) => show(file.imageExamples))),
  "image-viewer": dynamic(() => import("./image-viewer").then((file) => show(file.imageViewerExamples))),
  "inline-confirm": dynamic(() => import("./states").then((file) => show(file.inlineConfirmExamples))),
  input: dynamic(() => import("./input").then((file) => show(file.inputExamples))),
  item: dynamic(() => import("./structure").then((file) => show(file.itemExamples))),
  kbd: dynamic(() => import("./actions").then((file) => show(file.kbdExamples))),
  "live-pill": dynamic(() => import("./live").then((file) => show(file.livePillExamples))),
  "local-time": dynamic(() => import("./foundations").then((file) => show(file.localTimeExamples))),
  "markdown-callout": dynamic(() => import("./markdown-callout").then((file) => show(file.markdownCalloutExamples))),
  "media-grid": dynamic(() => import("./media-grid").then((file) => show(file.mediaGridExamples))),
  meter: dynamic(() => import("./data").then((file) => show(file.meterExamples))),
  "on-screen-keyboard": dynamic(() => import("./on-screen-keyboard").then((file) => show(file.onScreenKeyboardExamples))),
  popover: dynamic(() => import("./popover").then((file) => show(file.popoverExamples))),
  progress: dynamic(() => import("./progress").then((file) => show(file.progressExamples))),
  "provider-card": dynamic(() => import("./provider-card").then((file) => show(file.providerCardExamples))),
  "radio-group": dynamic(() => import("./forms").then((file) => show(file.radioGroupExamples))),
  "recorder-panel": dynamic(() => import("./sound").then((file) => show(file.recorderPanelExamples))),
  "reveal-card": dynamic(() => import("./answers").then((file) => show(file.revealCardExamples))),
  "scroll-area": dynamic(() => import("./scroll-area").then((file) => show(file.scrollAreaExamples))),
  select: dynamic(() => import("./forms").then((file) => show(file.selectExamples))),
  "shimmer-text": dynamic(() => import("./text").then((file) => show(file.shimmerTextExamples))),
  sidebar: dynamic(() => import("./sidebar").then((file) => show(file.sidebarExamples))),
  "sidebar-account": dynamic(() => import("./sidebar-account").then((file) => show(file.sidebarAccountExamples))),
  slider: dynamic(() => import("./forms").then((file) => show(file.sliderExamples))),
  spinner: dynamic(() => import("./status").then((file) => show(file.spinnerExamples))),
  stat: dynamic(() => import("./data").then((file) => show(file.statExamples))),
  "state-panel": dynamic(() => import("./status").then((file) => show(file.statePanelExamples))),
  "status-dot": dynamic(() => import("./status").then((file) => show(file.statusDotExamples))),
  "step-controls": dynamic(() => import("./answers").then((file) => show(file.stepControlsExamples))),
  switch: dynamic(() => import("./forms").then((file) => show(file.switchExamples))),
  table: dynamic(() => import("./data").then((file) => show(file.tableExamples))),
  tabs: dynamic(() => import("./structure").then((file) => show(file.tabsExamples))),
  "task-list": dynamic(() => import("./task-list").then((file) => show(file.taskListExamples))),
  textarea: dynamic(() => import("./textarea").then((file) => show(file.textareaExamples))),
  toaster: dynamic(() => import("./status").then((file) => show(file.toasterExamples))),
  toggle: dynamic(() => import("./toggle").then((file) => show(file.toggleExamples))),
  "toggle-group": dynamic(() => import("./actions").then((file) => show(file.toggleGroupExamples))),
  "tool-call": dynamic(() => import("./tool-call").then((file) => show(file.toolCallExamples))),
  tooltip: dynamic(() => import("./structure").then((file) => show(file.tooltipExamples))),
  "use-attachments": dynamic(() => import("./use-attachments").then((file) => show(file.useAttachmentsExamples))),
  "voice-input": dynamic(() => import("./live").then((file) => show(file.voiceInputExamples))),
  "working-light": dynamic(() => import("./context-meter").then((file) => show(file.workingLightExamples))),
  "zoom-pan": dynamic(() => import("./zoom-pan").then((file) => show(file.zoomPanExamples))),
};

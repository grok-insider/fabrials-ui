// The references of the stories that no other spec photographs: the chat benches, the generic patterns, the effects gallery, the
// notices, the motion vocabulary and the bench of parts. The clock is fixed, so a time printed beside a label reads the same every day.
import { references } from "./references";

const stories: { id: string; slug: string; ready?: string }[] = [
  { id: "tests-ai-chat--streamdown-output", slug: "ai-chat-streamdown-output", ready: ".fui-markdown" },
  { id: "tests-ai-chat--activity", slug: "ai-chat-activity", ready: ".fui-activity" },
  { id: "tests-ai-chat--attachment-states", slug: "ai-chat-attachment-states", ready: ".fui-attachments" },
  { id: "tests-ai-chat--voice-input", slug: "ai-chat-voice-input", ready: ".fui-voice-button" },
  { id: "tests-ai-chat--messages", slug: "ai-chat-messages", ready: ".fui-message-actions" },
  { id: "tests-ai-chat--composer", slug: "ai-chat-composer", ready: ".fui-composer" },
  { id: "patterns-generic--confirm-dialogs", slug: "patterns-confirm-dialogs" },
  { id: "patterns-generic--truncated-rows", slug: "patterns-truncated-rows" },
  { id: "patterns-generic--settings-sections", slug: "patterns-settings-sections" },
  { id: "patterns-generic--filter-chips", slug: "patterns-filter-chips" },
  { id: "patterns-generic--suggestion-cards", slug: "patterns-suggestion-cards" },
  { id: "patterns-generic--shimmer", slug: "patterns-shimmer" },
  { id: "patterns-generic--recency-groups", slug: "patterns-recency-groups" },
  { id: "patterns-generic--recency-groups-empty", slug: "patterns-recency-groups-empty" },
  { id: "patterns-generic--file-thumbnails", slug: "patterns-file-thumbnails" },
  { id: "foundations-effects--gallery", slug: "effects-gallery" },
  { id: "tests-toast--notices", slug: "toast-notices", ready: ".fui-toast" },
  { id: "tests-toast--notices-rtl", slug: "toast-notices-rtl", ready: ".fui-toast" },
  { id: "tests-toast--kinds", slug: "toast-kinds", ready: ".fui-toast" },
  { id: "foundations-motion--vocabulary", slug: "motion-vocabulary" },
  { id: "tests-behaviour--menu-rows", slug: "menu-rows", ready: ".fui-menu" },
  { id: "tests-behaviour--menu-rows-rtl", slug: "menu-rows-rtl", ready: ".fui-menu" },
  { id: "tests-parts--display", slug: "parts-display" },
  { id: "tests-parts--table-and-item", slug: "parts-table-and-item" },
  { id: "tests-parts--commands", slug: "parts-commands" },
  { id: "tests-parts--select-parts", slug: "parts-select", ready: "[role=listbox]" },
  { id: "tests-parts--sidebar-parts", slug: "parts-sidebar" },
  { id: "tests-parts--avatar-and-calendar", slug: "parts-avatar-and-calendar" },
  { id: "tests-parts--popover-and-card", slug: "parts-popover-and-card", ready: "[data-slot=popover-content]" },
  { id: "tests-parts--navigation-parts", slug: "parts-breadcrumb-ellipsis" },
  { id: "tests-parts--source-parts", slug: "parts-sources" },
  { id: "tests-parts--search-parts", slug: "parts-search-steps" },
];

for (const { id, slug, ready } of stories) references(slug, id, { ready, now: "2026-11-07T10:00:00Z" });

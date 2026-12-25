// The scopes `@fabrials/ai-ui` adds to the words a `LabelsProvider` of `@fabrials/ui` can set. Types only.
import type { AccountsLabels, SomeOf } from "./accounts-labels";
import type { ReasoningLabels, SearchLabels } from "./activity";
import type { AgentLabels } from "./agent-thinking";
import type { AttachmentsLabels } from "./attachments";
import type { AttachmentLabels } from "./attachments-logic";
import type { MarkdownCalloutLabels } from "./callout";
import type { MessageActionsLabels } from "./chat-message";
import type { SourcesLabels } from "./citations";
import type { CodeBlockLabels } from "./code-block";
import type { ChatComposerLabels } from "./composer";
import type { ComposerSelectLabels } from "./composer-select";
import type { ContextMeterLabels } from "./context-meter";
import type { ConversationCheckpointsLabels, ConversationLabels, ConversationScrollButtonLabels } from "./conversation-logic";
import type { EditableMessageLabels } from "./editable-message";
import type { GenerationLabels } from "./generation-frame";
import type { ReadAloudLabels } from "./read-aloud";
import type { SuggestionChipsLabels } from "./suggestion-chips";
import type { TaskListLabels } from "./task-list";
import type { ToolCallLabels } from "./tool-call";
import type { VoiceInputLabels } from "./voice-input";

declare module "@fabrials/ui" {
  interface FabrialsLabels {
    /** The accounts and usage pieces, a key for each: `{ balanceCard: { title: "Saldo" } }`. */
    accounts?: SomeOf<AccountsLabels>;
    agent?: Partial<AgentLabels>;
    attachments?: Partial<AttachmentsLabels>;
    codeBlock?: Partial<CodeBlockLabels>;
    composer?: Partial<ChatComposerLabels>;
    composerSelect?: Partial<ComposerSelectLabels>;
    contextMeter?: Partial<ContextMeterLabels>;
    /** The name of the log, and what an empty conversation says. */
    conversation?: Partial<ConversationLabels>;
    conversationCheckpoints?: Partial<ConversationCheckpointsLabels>;
    conversationScrollButton?: Partial<ConversationScrollButtonLabels>;
    editableMessage?: Partial<EditableMessageLabels>;
    generation?: Partial<GenerationLabels>;
    markdownCallout?: Partial<MarkdownCalloutLabels>;
    /** The names of the keys under a message. */
    messageActions?: Partial<MessageActionsLabels>;
    readAloud?: ReadAloudLabels;
    reasoning?: ReasoningLabels;
    search?: Partial<SearchLabels>;
    sources?: Partial<SourcesLabels>;
    suggestionChips?: SuggestionChipsLabels;
    taskList?: Partial<TaskListLabels>;
    toolCall?: Partial<ToolCallLabels>;
    /** The words of `useAttachments`: why an upload failed. */
    uploads?: AttachmentLabels;
    voiceInput?: VoiceInputLabels;
  }
}

export type {
  AgentLabels,
  AttachmentsLabels,
  CodeBlockLabels,
  ContextMeterLabels,
  GenerationLabels,
  SearchLabels,
  SourcesLabels,
};

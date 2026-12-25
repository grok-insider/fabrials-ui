"use client";

import { Spinner, useHydrated, useLabels, useSpeech, speakableText, type Speech, type SpeechClipLoader } from "@fabrials/ui";
import { SquareIcon, VolumeIcon } from "./chat-icons";
import { MessageAction, type MessageActionProps } from "./chat-message";

export type ReadAloudLabels = {
  /** The key's name while nothing is read. */
  read?: string;
  /** Its name while it reads: the same key stops it. */
  stop?: string;
};

const LABELS: Required<ReadAloudLabels> = { read: "Read aloud", stop: "Stop reading" };

export type ReadAloudActionProps = Omit<MessageActionProps, "children" | "id" | "label" | "lang" | "onClick"> & {
  /** The answer as markdown, or what gives it: read as plain words, without code, maths or marks. */
  text: string | (() => string);
  /** The language of the text, for the loader and the browser's own voice. */
  lang?: string;
  /** The host's voices. Without one the browser's voice reads, when it has one. */
  loadClip?: SpeechClipLoader;
  labels?: ReadAloudLabels;
  /** One reader for several answers, each with an `id` of its own. By default each key has its own reader. */
  speech?: Speech;
  /** What is being read, as the reader's `currentId` says it. */
  id?: string;
};

/**
 * Reads an answer aloud: one key that reads and stops, with a spinner while the first piece loads. One reader sounds at a time on the
 * page, so a second key stops the first. Nothing is drawn in a browser that cannot speak when the host brings no voices.
 */
export function ReadAloudAction({ text, lang, loadClip, labels, speech, id = "read-aloud", ...props }: ReadAloudActionProps) {
  const hydrated = useHydrated();
  const words = useLabels("readAloud", LABELS, labels);
  const own = useSpeech({ loadClip, lang });
  const reader = speech ?? own;
  if (!loadClip && !speech && !(hydrated && "speechSynthesis" in window)) return null;
  const reading = reader.speaking && reader.currentId === id;
  return (
    <MessageAction
      {...props}
      data-reading={reading || undefined}
      label={reading ? words.stop : words.read}
      onClick={() => {
        if (reading) reader.stop();
        else void reader.speak(speakableText(typeof text === "function" ? text() : text), { id });
      }}
    >
      {!reading ? <VolumeIcon /> : reader.loading ? <Spinner aria-hidden /> : <SquareIcon />}
    </MessageAction>
  );
}

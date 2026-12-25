"use client";
// Origin: Fabrials, 0.12, from Radiant's read-aloud action: the answer's words as sound, the host's voices a chunk at a
// time, the browser's when there is no loader. The reader itself is the library's `useSpeech`.

import { Spinner, useHydrated, useLabels, useSpeech, speakableText, type Speech, type SpeechClipLoader } from "@fabrials/ui";
import { SquareIcon, VolumeIcon } from "./chat-icons";
import { MessageAction } from "./chat-message";

function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export type ReadAloudLabels = {
  /** The action's name while nothing is read. */
  read?: string;
  /** The action's name while it reads: the same key stops it. */
  stop?: string;
};

const LABELS: Required<ReadAloudLabels> = { read: "Read aloud", stop: "Stop reading" };

export type ReadAloudActionProps = {
  /** The answer as markdown: read as plain words, without code, maths or marks. */
  text: string;
  /** The language of the text, for the loader and the browser's own voice. */
  lang?: string;
  /** The host's voices. Without one the browser's voice reads, when it has one. */
  loadClip?: SpeechClipLoader;
  labels?: ReadAloudLabels;
  /** One reader for several answers, or a fixed one for a bench. By default each action has its own. */
  speech?: Speech;
  /** What is being read, for the cache and for the reader's `currentId`. */
  id?: string;
  className?: string;
};

/**
 * Reads an answer aloud: the same key reads and stops, pressed while it sounds, with a spinner while the first piece loads.
 * One reader sounds at a time on the page, so a second key stops the first. Nothing is drawn in a browser that cannot speak
 * when the host brings no loader, so there is never a key that does nothing.
 */
export function ReadAloudAction({ text, lang, loadClip, labels, speech, id = "read-aloud", className }: ReadAloudActionProps) {
  const hydrated = useHydrated();
  const words = useLabels("readAloud", LABELS, labels);
  const own = useSpeech({ loadClip, lang });
  const reader = speech ?? own;
  if (!hydrated && loadClip === undefined && speech === undefined) return null;
  if (loadClip === undefined && speech === undefined && !canSpeak()) return null;
  const reading = reader.speaking;
  const name = reading ? words.stop : words.read;
  const toggle = () => {
    if (reading) {
      reader.stop();
      return;
    }
    void reader.speak(speakableText(text), { id });
  };
  return (
    <MessageAction aria-pressed={reading} className={className} data-reading={reading ? "" : undefined} label={name} onClick={toggle}>
      {reader.loading ? (
        <Spinner aria-hidden />
      ) : reading ? (
        <SquareIcon />
      ) : (
        <VolumeIcon />
      )}
    </MessageAction>
  );
}

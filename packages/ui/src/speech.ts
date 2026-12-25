"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSoundSource } from "./sound-source";
import { matchVoice, speechChunks } from "./speech-text";

/** Renders one piece of text as sound: a `Blob`, or a URL the browser can play. */
export type SpeechClipLoader = (text: string, context: { lang?: string; rate: number; signal: AbortSignal }) => Promise<Blob | string>;

export type UseSpeechOptions = {
  /** The host's voices. Without it the browser's voice reads, when `fallback` allows it. */
  loadClip?: SpeechClipLoader;
  /** The language of the text (a BCP 47 tag): passed to the loader, and used to pick the browser's voice. */
  lang?: string;
  /** How fast to read, 1 being usual. The loader renders at this rate; the browser's voice is set to it. */
  rate?: number;
  /** What reads when there is no loader, or when it fails: the browser's own voice, or nothing. */
  fallback?: "browser" | "none";
  /** The longest piece the loader is asked for, in characters. */
  chunkSize?: number;
  /** The loader failed. `fallback` says whether the browser's voice took over. */
  onError?: (error: unknown, context: { fallback: boolean }) => void;
};

export type Speech = {
  /** Something is being read, or is on its way. */
  speaking: boolean;
  /** The next piece is still loading and nothing sounds yet. */
  loading: boolean;
  /** What is being read: the `id` given to `speak`. */
  currentId: string | null;
  /** Settles when the reading ends or is stopped. */
  speak: (text: string, options?: { id?: string }) => Promise<void>;
  stop: () => void;
};

// A piece the browser's own voice reads in one go: long utterances are cut off mid-sentence by some engines.
const BROWSER_CHUNK = 240;
const KEPT_CLIPS = 24;

function browserSpeak(text: string, lang: string | undefined, rate: number): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    if (lang) utterance.lang = lang;
    utterance.rate = rate;
    const voice = matchVoice(synth.getVoices(), lang);
    if (voice) utterance.voice = voice;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    synth.speak(utterance);
  });
}

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

/**
 * Reads text aloud. With a loader it plays the host's clips a piece at a time (the next one loads while one plays) and keeps
 * the last few, so "listen" twice loads once; their object URLs are revoked when they leave the cache and when the reader
 * goes. Without one, or when it fails, the browser's voice reads in the text's language. One reader at a time on the page:
 * it holds the sound bus, so a second reader, a clip, a player or the microphone stops it.
 */
export function useSpeech({ loadClip, lang, rate = 1, fallback = "browser", chunkSize = 1200, onError }: UseSpeechOptions = {}): Speech {
  const [source] = useState(() => createSoundSource(KEPT_CLIPS));
  const [now, setNow] = useState<{ id: string; loading: boolean } | null>(null);
  const options = { loadClip, lang, rate, fallback, chunkSize, onError };
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const run = useRef(0);
  const byBrowser = useRef(false);

  const stop = useCallback(() => {
    run.current += 1;
    source.cancel();
    source.stop();
    if (byBrowser.current) window.speechSynthesis.cancel();
    byBrowser.current = false;
    setNow(null);
  }, [source]);

  useEffect(
    () => () => {
      stop();
      source.clear();
    },
    [source, stop],
  );

  const speak = useCallback(
    async (text: string, { id = "speech" }: { id?: string } = {}) => {
      stop();
      const mine = run.current;
      const current = () => run.current === mine;
      const asked = latest.current;
      const byItself = asked.fallback === "browser" && canSpeak();
      const readByBrowser = async (from: string) => {
        if (!byItself || !current()) return;
        byBrowser.current = true;
        setNow({ id, loading: false });
        for (const piece of speechChunks(from, Math.min(asked.chunkSize, BROWSER_CHUNK))) {
          await browserSpeak(piece, asked.lang, asked.rate);
          if (!current()) return;
        }
      };
      /** Has a piece ready to play, and answers the name it is kept under. */
      const ready = async (piece: string) => {
        const { loadClip: load, lang: language, rate: speed } = latest.current;
        const key = `${language ?? ""}\u0000${speed}\u0000${piece}`;
        await source.load(key, (signal) => load!(piece, { lang: language, rate: speed, signal }));
        return key;
      };
      // Whatever else sounds on the page stops, another reader included.
      source.claim(stop);
      setNow({ id, loading: true });
      try {
        if (!asked.loadClip) {
          await readByBrowser(text);
          return;
        }
        const pieces = speechChunks(text, asked.chunkSize);
        for (const [at, piece] of pieces.entries()) {
          const next = pieces[at + 1];
          try {
            const key = await ready(piece);
            if (!current()) return;
            // The next piece loads while this one plays, so the voice does not wait between them.
            if (next) void ready(next).catch(() => {});
            setNow({ id, loading: false });
            await new Promise<void>((resolve, reject) => {
              source.play(key, (error) => (error ? reject(error) : resolve())).catch(reject);
            });
          } catch (error) {
            if (!current()) return;
            asked.onError?.(error, { fallback: byItself });
            // The browser's voice carries on from the piece that failed, not from the top.
            await readByBrowser(pieces.slice(at).join(" "));
            return;
          }
          if (!current()) return;
          if (next) setNow({ id, loading: true });
        }
      } finally {
        if (current()) {
          byBrowser.current = false;
          stop();
        }
      }
    },
    [source, stop],
  );

  return useMemo(
    () => ({ speaking: now !== null, loading: now?.loading ?? false, currentId: now?.id ?? null, speak, stop }),
    [now, speak, stop],
  );
}

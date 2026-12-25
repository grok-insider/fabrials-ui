// A voice made of clips that a host loads: the element that plays them, the clips kept from before, and the claim on the page's
// sound. `useClipPlayer` and `useSpeech` stand on it. No React, and nothing of the browser's is made until something plays.

import { claimSound, releaseSound } from "./sound-bus";

/** `url` is there once it is ready. `made`: an object URL of ours, to be revoked; one the host answered with is the host's. */
type Clip = { ready: Promise<void>; url?: string; made?: boolean };

/** `limit`: how many clips are kept. The one used longest ago goes first. */
export function createSoundSource(limit = Infinity) {
  const owner = {};
  const clips = new Map<string, Clip>();
  let loads: AbortController | undefined;
  let audio: HTMLAudioElement | undefined;
  let over: ((error?: unknown) => void) | undefined;

  const drop = (key: string) => {
    const clip = clips.get(key);
    clips.delete(key);
    clip?.ready.then(
      () => clip.made && URL.revokeObjectURL(clip.url!),
      () => {},
    );
  };

  const end = (error?: unknown) => {
    const tell = over;
    over = undefined;
    tell?.(error);
  };

  /** Gives up what is still on its way. */
  const cancel = () => {
    loads?.abort();
    loads = undefined;
    for (const [key, clip] of clips) if (!clip.url) clips.delete(key);
  };

  return {
    cancel,

    /** Takes the sound of the page. `stop` is what to do when something else takes it. */
    claim: (stop: () => void) => claimSound(owner, stop),

    /** Makes a clip ready: kept from before, already on its way, or asked for now. One that fails is asked for again next time. */
    load(key: string, loader: (signal: AbortSignal) => Promise<Blob | string>): Promise<void> {
      let clip = clips.get(key);
      if (!clip) {
        const { signal } = (loads ??= new AbortController());
        const asked: Clip = { ready: Promise.resolve() };
        asked.ready = (async () => {
          const result = await loader(signal);
          if (signal.aborted) throw new DOMException("Given up.", "AbortError");
          asked.made = typeof result !== "string";
          asked.url = typeof result === "string" ? result : URL.createObjectURL(result);
        })();
        asked.ready.catch(() => {
          if (clips.get(key) === asked) clips.delete(key);
        });
        clip = asked;
      }
      // Used again, it moves to the young end.
      clips.delete(key);
      clips.set(key, clip);
      for (const old of clips.keys()) {
        if (clips.size <= limit) break;
        drop(old);
      }
      return clip.ready;
    },

    /**
     * Plays a clip that is ready. It resolves when the clip is heard and rejects when it cannot start. From then on `ended` is called
     * once: at the last note, at a stop, or with what broke it.
     */
    async play(key: string, ended: (error?: unknown) => void): Promise<void> {
      const element = (audio ??= new Audio());
      element.onended = () => end();
      element.onerror = () => {
        // An address that expired: the next time it is asked for again.
        drop(key);
        end(element.error);
      };
      element.src = clips.get(key)!.url!;
      await element.play();
      over = ended;
    },

    /** Silence, and the sound given back to the page. */
    stop() {
      audio?.pause();
      end();
      releaseSound(owner);
    },

    /** Gives up what is on its way and lets go of what is kept. */
    clear() {
      cancel();
      for (const key of clips.keys()) drop(key);
    },
  };
}

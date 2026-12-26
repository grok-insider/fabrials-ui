import captions from "@/video/remotion/captions.json";
import { selectionMotion } from "@/video/remotion/motion";
import timing from "@/video/remotion/timing.json";

const at = (scene: number, frame = 0) => (timing.scenes[scene]!.from + frame) / timing.fps;

/** The seconds at which the narration changes something in the shop. */
export const tourCues = {
  compare: at(1, 295),
  choose: at(3, selectionMotion.machineArrives),
  filter: at(3, selectionMotion.filterArrives),
  remove: at(4, selectionMotion.removeClick),
  review: at(4, selectionMotion.reviewClick + 10),
};

/** The tour ends with the person's decision. The film goes on to say what it is for. */
export const tourDuration = at(5);

/** What the shop holds at a moment of the tour. */
export const tourSnapshot = (seconds: number) => ({
  compared: seconds >= tourCues.compare,
  id: seconds >= tourCues.choose ? ("studio" as const) : null,
  filter: seconds >= tourCues.filter && seconds < tourCues.remove,
});

/** What the person asks for, and when they say it. */
export const tourPrompt = "Find a machine for a 32 cm counter that works with my 58 mm accessories.";
export const tourPromptStart = captions.find(({ text }) => text === "Two flat whites.")!.start;

/** How much of it is written: it takes as long as it does to say it. */
export const tourPromptLength = (time: number) =>
  Math.floor(Math.min(1, Math.max(0, (time - tourPromptStart) / 5.2)) * tourPrompt.length);

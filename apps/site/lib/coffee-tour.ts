import timing from "@/video/remotion/timing.json";
import { selectionMotion } from "@/video/remotion/motion";
export const tourDuration = timing.durationInFrames / timing.fps;
const at = (scene: number, frame = 0) =>
  (timing.scenes[scene].from + frame) / timing.fps;
export const tourCues = {
  compare: at(1, 295),
  choose: at(3, selectionMotion.machineArrives),
  filter: at(3, selectionMotion.filterArrives),
  remove: at(4, selectionMotion.removeClick),
  review: at(4, selectionMotion.reviewClick + 10),
  outro: at(5),
};
export function tourSnapshot(seconds: number) {
  return {
    compared: seconds >= tourCues.compare,
    id: seconds >= tourCues.choose ? ("studio" as const) : null,
    filter: seconds >= tourCues.filter && seconds < tourCues.remove,
    review: seconds >= tourCues.review && seconds < tourCues.outro,
  };
}

export type TaskRecordMode = "done" | "skip" | "note" | "media";
export function recordCompletesTask(mode: TaskRecordMode) { return mode === "done"; }
export function taskRecordTitle(title: string, mode: TaskRecordMode) {
  const prefixes = { done: "", skip: "Skipped — ", note: "Note — ", media: "Photos/video — " };
  return `${prefixes[mode]}${title}`;
}
import { expect, it } from "vitest";
import { recordCompletesTask, taskRecordTitle } from "@/lib/task-records";
it("only Done completes and reschedules a recurring task", () => {
  expect(recordCompletesTask("done")).toBe(true);
  for (const mode of ["skip", "note", "media"] as const) expect(recordCompletesTask(mode)).toBe(false);
});
it("distinguishes skipped and supporting records from completed work", () => {
  expect(taskRecordTitle("Change filter", "skip")).toBe("Skipped — Change filter");
  expect(taskRecordTitle("Change filter", "note")).toBe("Note — Change filter");
  expect(taskRecordTitle("Change filter", "media")).toBe("Photos/video — Change filter");
  expect(taskRecordTitle("Change filter", "done")).toBe("Change filter");
});
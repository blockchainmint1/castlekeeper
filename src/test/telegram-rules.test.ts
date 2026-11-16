import { describe, it, expect } from "vitest";
import { parseCommand } from "@/lib/telegram-rules";
describe("telegram commands", () => {
  it("reads /log with a description", () => { expect(parseCommand("/log Changed the filter")).toEqual({ name: "log", arg: "Changed the filter" }); });
  it("handles the @bot suffix", () => { expect(parseCommand("/due@castlekeeper_notify_bot")).toEqual({ name: "due", arg: "" }); });
  it("plain text is a question", () => { expect(parseCommand("why is my sink gurgling?").name).toBe(""); });
});

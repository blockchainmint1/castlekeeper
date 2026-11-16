import { describe, it, expect } from "vitest";
import { isCabinetRecord, isCabinetFile } from "@/lib/document-records";
describe("home file cabinet", () => {
  it("distinguishes private cabinet records from shareable maintenance proof", () => {
    expect(isCabinetRecord("Document — Receipts: Roof invoice")).toBe(true);
    expect(isCabinetRecord("Service — Roof: Repair")).toBe(false);
    expect(isCabinetRecord("Changed filter")).toBe(false);
  });
  it("accepts plans and common office documents, not executable or web files", () => {
    for (const name of ["plan.PDF", "invoice.docx", "budget.xlsx", "records.csv", "drawings.zip"]) expect(isCabinetFile(name)).toBe(true);
    for (const name of ["run.exe", "page.html", "script.js", "plan.pdf.exe"]) expect(isCabinetFile(name)).toBe(false);
  });
});
import { describe, it, expect } from "vitest";
import { isCabinetRecord, isCabinetFile, isProviderRecord, isWarrantyRecord } from "@/lib/document-records";
describe("home file cabinet", () => {
  it("warranty details remain private filings and are separate from provider contracts", () => {
    const title = "Document — Warranties: Example warranty";
    expect(isWarrantyRecord(title)).toBe(true);
    expect(isCabinetRecord(title)).toBe(true);
    expect(isProviderRecord(title)).toBe(false);
    expect(isWarrantyRecord("Document — Contracts & providers: Alarm")).toBe(false);
  });
  it("provider contracts remain private cabinet records, not completed maintenance", () => {
    const title = "Document — Contracts & providers: Pest company";
    expect(isProviderRecord(title)).toBe(true);
    expect(isCabinetRecord(title)).toBe(true);
    expect(isProviderRecord("Service — Pest company: treatment")).toBe(false);
  });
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
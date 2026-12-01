import { InvoiceLine } from "./invoice-line.js";
import { InvoiceNumberGenerator } from "./invoice-number-generator.js";
import { Matter } from "./matter.js";
import { calculateDiscountCents } from "./money.js";
import { TimeEntry } from "./time-entry.js";

export type InvoiceStatus = "DRAFT" | "FINALIZED" | "VOIDED";

export interface InvoiceOptions {
  matter: Matter;
  numberGenerator: InvoiceNumberGenerator;
  year?: number;
  discountPercent?: number;
}

export class Invoice {
  public readonly invoiceNumber: string;
  public readonly matterId: string;
  private readonly matter: Matter;
  private readonly lines: InvoiceLine[] = [];
  private readonly entriesById = new Map<string, TimeEntry>();
  private status: InvoiceStatus = "DRAFT";
  private discountPercent = 0;

  constructor(options: InvoiceOptions) {
    const year = options.year ?? new Date().getUTCFullYear();
    this.matter = options.matter;
    this.matterId = options.matter.id;
    this.invoiceNumber = options.numberGenerator.next(year);

    if (options.discountPercent !== undefined) {
      this.setDiscount(options.discountPercent);
    }
  }

  public getStatus(): InvoiceStatus {
    return this.status;
  }

  public getDiscountPercent(): number {
    return this.discountPercent;
  }

  public getLines(): readonly InvoiceLine[] {
    return [...this.lines];
  }

  public addEntry(entry: TimeEntry): void {
    this.assertDraft("add entries");

    if (entry.matterId !== this.matterId) {
      throw new Error(
        `Time entry ${entry.id} belongs to matter ${entry.matterId}, not ${this.matterId}.`
      );
    }
    if (this.entriesById.has(entry.id)) {
      throw new Error(
        `Time entry ${entry.id} is already on invoice ${this.invoiceNumber}.`
      );
    }

    entry.claimForInvoice(this.invoiceNumber);
    const rateCents = this.matter.getHourlyRateCents(entry.role);
    const line = InvoiceLine.fromTimeEntry(entry, rateCents);

    this.entriesById.set(entry.id, entry);
    this.lines.push(line);
  }

  public removeEntry(timeEntryId: string): void {
    this.assertDraft("remove entries");

    const entry = this.entriesById.get(timeEntryId);
    if (!entry) {
      throw new Error(
        `Time entry ${timeEntryId} is not on invoice ${this.invoiceNumber}.`
      );
    }

    this.entriesById.delete(timeEntryId);
    const index = this.lines.findIndex((l) => l.timeEntryId === timeEntryId);
    if (index !== -1) {
      this.lines.splice(index, 1);
    }
    entry.releaseFromInvoice(this.invoiceNumber);
  }

  public setDiscount(percent: number): void {
    this.assertDraft("change discount");
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new Error("Discount percentage must be a finite number between 0 and 100.");
    }
    this.discountPercent = percent;
  }

  public finalize(): void {
    this.assertDraft("finalize");
    if (this.lines.length === 0) {
      throw new Error("Cannot finalize an empty invoice.");
    }
    this.status = "FINALIZED";
  }

  public void(): void {
    if (this.status !== "FINALIZED") {
      throw new Error(
        `Only finalized invoices can be voided (current status: ${this.status}).`
      );
    }
    this.status = "VOIDED";
    for (const entry of this.entriesById.values()) {
      entry.releaseFromInvoice(this.invoiceNumber);
    }
  }

  public getSubtotalCents(): number {
    if (this.matter.billingType === "FLAT_FEE") {
      return this.matter.getFlatFeeCents() ?? 0;
    }
    return this.lines.reduce((sum, line) => sum + line.amountCents, 0);
  }

  public getDiscountCents(): number {
    return calculateDiscountCents(this.getSubtotalCents(), this.discountPercent);
  }

  public getTotalCents(): number {
    return this.getSubtotalCents() - this.getDiscountCents();
  }

  private assertDraft(action: string): void {
    if (this.status !== "DRAFT") {
      throw new Error(
        `Cannot ${action} on a ${this.status.toLowerCase()} invoice.`
      );
    }
  }
}

import { Role, VALID_ROLES } from "./matter.js";

export const MAX_DESCRIPTION_LENGTH = 200;

export interface TimeEntryOptions {
  id: string;
  personName: string;
  role: Role;
  matterId: string;
  date: Date | string;
  minutes: number;
  description: string;
}

function normalizeDate(input: Date | string): string {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new Error("Time entry date is invalid.");
    }
    return input.toISOString().slice(0, 10);
  }
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    throw new Error("Time entry date must be a valid Date or YYYY-MM-DD string.");
  }
  const parsed = new Date(`${input}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input) {
    throw new Error(`Time entry date is invalid: ${input}.`);
  }
  return input;
}

export class TimeEntry {
  public readonly id: string;
  public readonly personName: string;
  public readonly role: Role;
  public readonly matterId: string;
  public readonly date: string;
  public readonly minutes: number;
  public readonly description: string;
  private activeInvoiceNumber: string | null = null;

  constructor(options: TimeEntryOptions) {
    const id = options.id?.trim();
    const personName = options.personName?.trim();
    const matterId = options.matterId?.trim();
    const description = options.description?.trim();

    if (!id) {
      throw new Error("Time entry id is required.");
    }
    if (!personName) {
      throw new Error("Person name must not be empty.");
    }
    if (!VALID_ROLES.includes(options.role)) {
      throw new Error(`Invalid role: ${String(options.role)}.`);
    }
    if (!matterId) {
      throw new Error("Matter id is required.");
    }
    if (!description) {
      throw new Error("Description is required.");
    }
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      throw new Error(
        `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters.`
      );
    }
    if (!Number.isInteger(options.minutes) || options.minutes <= 0) {
      throw new Error("Minutes must be a whole number greater than 0.");
    }

    this.id = id;
    this.personName = personName;
    this.role = options.role;
    this.matterId = matterId;
    this.date = normalizeDate(options.date);
    this.minutes = options.minutes;
    this.description = description;
  }

  public isBilled(): boolean {
    return this.activeInvoiceNumber !== null;
  }

  public getActiveInvoiceNumber(): string | null {
    return this.activeInvoiceNumber;
  }

  /** @internal */
  public claimForInvoice(invoiceNumber: string): void {
    if (this.activeInvoiceNumber !== null) {
      throw new Error(
        `Time entry ${this.id} is already billed on invoice ${this.activeInvoiceNumber}.`
      );
    }
    this.activeInvoiceNumber = invoiceNumber;
  }

  /** @internal */
  public releaseFromInvoice(invoiceNumber: string): void {
    if (this.activeInvoiceNumber === invoiceNumber) {
      this.activeInvoiceNumber = null;
    }
  }
}

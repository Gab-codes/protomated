import { Role } from "./matter.js";
import {
  calculateBillableTenths,
  calculateLineAmountCents,
} from "./money.js";
import { TimeEntry } from "./time-entry.js";

/**
 * Immutable billing snapshot of a TimeEntry at the moment it is added to an Invoice.
 */
export class InvoiceLine {
  public readonly timeEntryId: string;
  public readonly description: string;
  public readonly workDate: string;
  public readonly personName: string;
  public readonly role: Role;
  public readonly billableTenths: number;
  public readonly billableHours: number;
  public readonly appliedHourlyRateCents: number;
  public readonly amountCents: number;

  private constructor(params: {
    timeEntryId: string;
    description: string;
    workDate: string;
    personName: string;
    role: Role;
    billableTenths: number;
    appliedHourlyRateCents: number;
    amountCents: number;
  }) {
    this.timeEntryId = params.timeEntryId;
    this.description = params.description;
    this.workDate = params.workDate;
    this.personName = params.personName;
    this.role = params.role;
    this.billableTenths = params.billableTenths;
    this.billableHours = params.billableTenths / 10;
    this.appliedHourlyRateCents = params.appliedHourlyRateCents;
    this.amountCents = params.amountCents;
  }

  public static fromTimeEntry(
    entry: TimeEntry,
    hourlyRateCents: number
  ): InvoiceLine {
    const billableTenths = calculateBillableTenths(entry.minutes);
    const amountCents = calculateLineAmountCents(billableTenths, hourlyRateCents);

    return new InvoiceLine({
      timeEntryId: entry.id,
      description: entry.description,
      workDate: entry.date,
      personName: entry.personName,
      role: entry.role,
      billableTenths,
      appliedHourlyRateCents: hourlyRateCents,
      amountCents,
    });
  }
}

import { describe, expect, it } from "vitest";
import {
  calculateBillableTenths,
  calculateDiscountCents,
  calculateLineAmountCents,
  dollarsToCents,
  formatCents,
  Invoice,
  type InvoiceLine,
  InvoiceNumberGenerator,
  Matter,
  roundHalfUp,
  TimeEntry,
  type Role,
} from "../src/index.js";

function makeHourlyMatter(
  id = "M-1",
  rateOverridesCents?: Partial<Record<Role, number>>
): Matter {
  return new Matter({
    id,
    name: "Acme Corp Dispute",
    billingType: "HOURLY",
    rateOverridesCents,
  });
}

function makeFlatFeeMatter(id = "M-FLAT", flatFeeCents = 250_000): Matter {
  return new Matter({
    id,
    name: "Trademark Filing",
    billingType: "FLAT_FEE",
    flatFeeCents,
  });
}

function makeEntry(overrides: Partial<ConstructorParameters<typeof TimeEntry>[0]> = {}): TimeEntry {
  return new TimeEntry({
    id: overrides.id ?? "TE-1",
    personName: overrides.personName ?? "Alice",
    role: overrides.role ?? "Partner",
    matterId: overrides.matterId ?? "M-1",
    date: overrides.date ?? "2026-03-15",
    minutes: overrides.minutes ?? 30,
    description: overrides.description ?? "Drafted motion to dismiss",
  });
}

describe("TimeEntry validation", () => {
  it("creates a valid time entry", () => {
    const entry = makeEntry();
    expect(entry.id).toBe("TE-1");
    expect(entry.personName).toBe("Alice");
    expect(entry.role).toBe("Partner");
    expect(entry.matterId).toBe("M-1");
    expect(entry.date).toBe("2026-03-15");
    expect(entry.minutes).toBe(30);
    expect(entry.description).toBe("Drafted motion to dismiss");
  });

  it("rejects empty person name", () => {
    expect(() => makeEntry({ personName: "   " })).toThrow();
  });

  it("rejects empty description", () => {
    expect(() => makeEntry({ description: "" })).toThrow();
    expect(() => makeEntry({ description: "   " })).toThrow();
  });

  it("rejects description exceeding 200 characters", () => {
    const tooLong = "a".repeat(201);
    expect(() => makeEntry({ description: tooLong })).toThrow();
    const exact = "a".repeat(200);
    expect(makeEntry({ description: exact }).description).toBe(exact);
  });

  it("rejects invalid minutes (zero, negative, fractional, non-finite)", () => {
    expect(() => makeEntry({ minutes: 0 })).toThrow();
    expect(() => makeEntry({ minutes: -5 })).toThrow();
    expect(() => makeEntry({ minutes: 6.5 })).toThrow();
    expect(() => makeEntry({ minutes: Number.NaN })).toThrow();
    expect(() => makeEntry({ minutes: Number.POSITIVE_INFINITY })).toThrow();
  });

  it("rejects invalid role", () => {
    expect(() => makeEntry({ role: "Intern" as Role })).toThrow();
  });

  it("rejects invalid dates", () => {
    expect(() => makeEntry({ date: "2026-02-30" })).toThrow();
    expect(() => makeEntry({ date: "not-a-date" })).toThrow();
    expect(() => makeEntry({ date: new Date("invalid") })).toThrow();
  });
});

describe("Billing calculations and rounding", () => {
  it("rounds minutes up to tenths of an hour (6-minute increments)", () => {
    expect(calculateBillableTenths(1)).toBe(1);
    expect(calculateBillableTenths(6)).toBe(1);
    expect(calculateBillableTenths(7)).toBe(2);
    expect(calculateBillableTenths(60)).toBe(10);
    expect(calculateBillableTenths(61)).toBe(11);
  });

  it("applies role-based default rates", () => {
    const matter = makeHourlyMatter();
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    inv.addEntry(makeEntry({ id: "E1", role: "Partner", minutes: 60 })); // $400.00
    inv.addEntry(makeEntry({ id: "E2", role: "Associate", minutes: 30 })); // 0.5 * $250 = $125.00
    inv.addEntry(makeEntry({ id: "E3", role: "Paralegal", minutes: 6 })); // 0.1 * $120 = $12.00

    expect(inv.getSubtotalCents()).toBe(53_700);
    expect(formatCents(inv.getTotalCents())).toBe("$537.00");
  });

  it("applies matter-specific rate overrides", () => {
    const matter = makeHourlyMatter("M-1", { Associate: 30_000 });
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    inv.addEntry(makeEntry({ id: "E1", role: "Associate", minutes: 60 }));
    expect(inv.getSubtotalCents()).toBe(30_000);
  });

  it("rejects negative rates or flat fees", () => {
    expect(
      () =>
        new Matter({
          id: "M-BAD",
          name: "Bad",
          billingType: "HOURLY",
          rateOverridesCents: { Partner: -100 },
        })
    ).toThrow();
    expect(
      () =>
        new Matter({
          id: "M-BAD2",
          name: "Bad2",
          billingType: "FLAT_FEE",
          flatFeeCents: -1,
        })
    ).toThrow();
  });
});

describe("Money and half-up rounding", () => {
  it("rounds halves up to the nearest cent", () => {
    expect(roundHalfUp(12.5)).toBe(13);
    expect(roundHalfUp(12.49)).toBe(12);
    // 1 tenth of $123.45/hr = $12.345 -> $12.35 (1235 cents)
    expect(calculateLineAmountCents(1, 12_345)).toBe(1235);
  });

  it("handles 0%, 100%, and intermediate discounts", () => {
    expect(calculateDiscountCents(10_000, 0)).toBe(0);
    expect(calculateDiscountCents(10_000, 100)).toBe(10_000);
    // 12.5% of $1.01 (101 cents) = 12.625 cents -> 13 cents
    expect(calculateDiscountCents(101, 12.5)).toBe(13);
    // 50% of $0.01 (1 cent) = 0.5 cents -> half-up to 1 cent
    expect(calculateDiscountCents(1, 50)).toBe(1);
  });

  it("rejects invalid discounts", () => {
    const matter = makeHourlyMatter();
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    expect(() => inv.setDiscount(-1)).toThrow();
    expect(() => inv.setDiscount(100.01)).toThrow();
    expect(() => inv.setDiscount(Number.NaN)).toThrow();
  });

  it("handles large monetary values without floating-point drift", () => {
    // 1000 hours at $400.00/hr = $400,000.00 = 40,000,000 cents
    const tenths = 10_000;
    const rate = dollarsToCents(400);
    expect(calculateLineAmountCents(tenths, rate)).toBe(40_000_000);
  });
});

describe("Matter and invoice rules", () => {
  it("bills flat-fee matters at the flat fee regardless of time entries", () => {
    const matter = makeFlatFeeMatter("M-FLAT", 150_000); // $1,500.00
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    inv.addEntry(makeEntry({ id: "E1", matterId: "M-FLAT", minutes: 600 }));
    expect(inv.getSubtotalCents()).toBe(150_000);

    inv.setDiscount(10);
    expect(inv.getDiscountCents()).toBe(15_000);
    expect(inv.getTotalCents()).toBe(135_000);
  });

  it("rejects entries from another matter", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    const otherEntry = makeEntry({ id: "E1", matterId: "M-2" });
    expect(() => inv.addEntry(otherEntry)).toThrow();
  });

  it("rejects duplicate entries on the same invoice", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    const entry = makeEntry({ id: "E1", matterId: "M-1" });
    inv.addEntry(entry);
    expect(() => inv.addEntry(entry)).toThrow();
  });

  it("prevents an entry from being on two active invoices and releases on void", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();
    const inv1 = new Invoice({ matter, numberGenerator: gen, year: 2026 });
    const inv2 = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    const entry = makeEntry({ id: "E1", matterId: "M-1" });
    inv1.addEntry(entry);
    expect(() => inv2.addEntry(entry)).toThrow();

    inv1.finalize();
    inv1.void();

    inv2.addEntry(entry);
    expect(inv2.getLines()).toHaveLength(1);
  });
});

describe("Invoice lifecycle and immutability", () => {
  it("allows editing draft invoices and prevents editing finalized or voided invoices", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });
    const e1 = makeEntry({ id: "E1", matterId: "M-1" });
    const e2 = makeEntry({ id: "E2", matterId: "M-1" });

    inv.addEntry(e1);
    inv.removeEntry("E1");
    expect(inv.getLines()).toHaveLength(0);

    inv.addEntry(e1);
    inv.setDiscount(5);
    inv.finalize();

    expect(() => inv.addEntry(e2)).toThrow();
    expect(() => inv.removeEntry("E1")).toThrow();
    expect(() => inv.setDiscount(10)).toThrow();
    expect(() => inv.finalize()).toThrow();

    inv.void();
    expect(inv.getStatus()).toBe("VOIDED");
    expect(() => inv.addEntry(e2)).toThrow();
    expect(() => inv.finalize()).toThrow();
    expect(() => inv.void()).toThrow();
  });

  it("rejects finalizing an empty invoice", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });

    expect(() => inv.finalize()).toThrow();
  });

  it("returns defensive copies of invoice lines", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();
    const inv = new Invoice({ matter, numberGenerator: gen, year: 2026 });
    inv.addEntry(makeEntry({ id: "E1", matterId: "M-1" }));

    const lines = inv.getLines() as InvoiceLine[];
    lines.pop();
    expect(inv.getLines()).toHaveLength(1);
  });
});

describe("Invoice numbering", () => {
  it("generates INV-YYYY-NNNN sequentially per year and never reuses voided numbers", () => {
    const matter = makeHourlyMatter("M-1");
    const gen = new InvoiceNumberGenerator();

    const inv1 = new Invoice({ matter, numberGenerator: gen, year: 2026 });
    const inv2 = new Invoice({ matter, numberGenerator: gen, year: 2026 });
    const inv2027 = new Invoice({ matter, numberGenerator: gen, year: 2027 });

    expect(inv1.invoiceNumber).toBe("INV-2026-0001");
    expect(inv2.invoiceNumber).toBe("INV-2026-0002");
    expect(inv2027.invoiceNumber).toBe("INV-2027-0001");

    inv1.addEntry(makeEntry({ id: "E1", matterId: "M-1" }));
    inv1.finalize();
    inv1.void();

    const inv3 = new Invoice({ matter, numberGenerator: gen, year: 2026 });
    expect(inv3.invoiceNumber).toBe("INV-2026-0003");
  });
});

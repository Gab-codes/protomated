/**
 * Integer-cent monetary utilities and 6-minute (0.1 hr) billing helpers.
 * All monetary values are stored and calculated as non-negative integer cents
 * to avoid IEEE 754 floating-point accumulation errors.
 */

export function roundHalfUp(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("roundHalfUp expects a finite non-negative number.");
  }
  return Math.floor(value + 0.5);
}

export function dollarsToCents(dollars: number): number {
  if (!Number.isFinite(dollars) || dollars < 0) {
    throw new Error("Monetary amount must be a finite non-negative number.");
  }
  return roundHalfUp(dollars * 100);
}

export function assertNonNegativeCents(cents: number, label = "Amount"): number {
  if (!Number.isInteger(cents) || cents < 0) {
    throw new Error(`${label} must be a non-negative integer number of cents.`);
  }
  return cents;
}

export function calculateBillableTenths(minutes: number): number {
  if (!Number.isInteger(minutes) || minutes <= 0) {
    throw new Error("Minutes must be a whole number greater than 0.");
  }
  return Math.ceil(minutes / 6);
}

export function calculateLineAmountCents(
  billableTenths: number,
  hourlyRateCents: number
): number {
  if (!Number.isInteger(billableTenths) || billableTenths <= 0) {
    throw new Error("Billable tenths must be a positive integer.");
  }
  assertNonNegativeCents(hourlyRateCents, "Hourly rate");
  return roundHalfUp((billableTenths * hourlyRateCents) / 10);
}

export function calculateDiscountCents(
  subtotalCents: number,
  discountPercent: number
): number {
  assertNonNegativeCents(subtotalCents, "Subtotal");
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new Error("Discount percentage must be a finite number between 0 and 100.");
  }
  return roundHalfUp((subtotalCents * discountPercent) / 100);
}

export function formatCents(cents: number): string {
  assertNonNegativeCents(cents, "Amount");
  const dollars = Math.floor(cents / 100);
  const remainder = cents % 100;
  return `$${dollars}.${String(remainder).padStart(2, "0")}`;
}

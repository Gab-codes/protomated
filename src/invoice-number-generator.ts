/**
 * In-memory sequential invoice number generator in INV-YYYY-NNNN format.
 * Note: Not safe across multiple processes or persistent restarts.
 */
export class InvoiceNumberGenerator {
  private readonly counters = new Map<number, number>();

  public next(year: number): string {
    if (!Number.isInteger(year) || year < 1970 || year > 9999) {
      throw new Error(`Invalid invoice year: ${String(year)}.`);
    }
    const nextSeq = (this.counters.get(year) ?? 0) + 1;
    this.counters.set(year, nextSeq);
    return `INV-${year}-${String(nextSeq).padStart(4, "0")}`;
  }
}

# Video Walkthrough Outline (3–5 Minutes)

1. **What the Module Does (45s)**
   - Time-and-billing domain module for Harbor & Finch Law in TypeScript.
   - Covers `Matter`, `TimeEntry`, `InvoiceLine`, `Invoice`, `InvoiceNumberGenerator`, and integer-cent `money.ts`.

2. **One Important OOP Design Decision (60s)**
   - `InvoiceLine` as an immutable snapshot + `Invoice` controlling all lifecycle transitions (`DRAFT → FINALIZED → VOIDED`).
   - `TimeEntry` tracks its `activeInvoiceNumber` so an entry cannot be on two active invoices at once, and voiding releases it.

3. **One Specification Ambiguity & Decision (45s)**
   - **Ambiguity:** When does rounding happen (per entry vs. aggregated), and what does a flat-fee discount apply to?
   - **Decision:** Round per entry (`Math.ceil(minutes / 6)`) so every >0 minute entry bills at least `0.1` hr; apply flat-fee discounts to the flat-fee subtotal.

4. **Running the Automated Tests (45s)**
   - Run `npm run typecheck` and `npm test` in the terminal, showing all Vitest cases passing.

5. **One Defect in the Supplied AI Code & How It Was Discovered (45s)**
   - `Invoice.entries = []` as a class attribute leaks entries across all invoices, and `round(minutes / 60, 1)` bills 1-minute entries as `$0.00`.
   - Show the tiny Python reproduction output (`inv2.total() == 400.0`, `1-min == 0.0`).

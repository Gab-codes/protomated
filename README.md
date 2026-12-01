# Harbor & Finch Law — Time & Billing Module

A focused TypeScript domain module implementing time-entry recording, 6-minute increment billing, integer-cent money handling, and invoice lifecycle management for Harbor & Finch Law.

## Setup & Running Tests

```bash
npm install
npm run typecheck
npm test
```

## Architecture & Class Responsibilities

- **`Matter`** (`src/matter.ts`): Defines a client matter (`HOURLY` or `FLAT_FEE`), optional `flatFeeCents`, and optional role-specific hourly rate overrides over the defaults (Partner `$400`, Associate `$250`, Paralegal `$120`).
- **`TimeEntry`** (`src/time-entry.ts`): Immutable record of work performed (person, role, matter, `YYYY-MM-DD` date, positive integer minutes, description ≤ 200 chars). Tracks active invoice ownership so an entry can only be on one active invoice at a time.
- **`InvoiceLine`** (`src/invoice-line.ts`): Immutable billing snapshot created when a `TimeEntry` is added to an `Invoice`, preserving billable tenths, applied rate, and calculated amount.
- **`InvoiceNumberGenerator`** (`src/invoice-number-generator.ts`): Generates sequential `INV-YYYY-NNNN` numbers per year without reusing voided numbers.
- **`Invoice`** (`src/invoice.ts`): Owns `DRAFT → FINALIZED → VOIDED` lifecycle transitions, enforces single-matter and no-duplicate rules, applies percentage discounts, and releases entries upon voiding.
- **`money.ts`** (`src/money.ts`): Integer-cent arithmetic, `Math.ceil(minutes / 6)` billing tenths, and explicit half-up rounding (`Math.floor(x + 0.5)` for non-negative values).

## Specification Ambiguities & Decisions

| Ambiguity | Decision | Rationale & Consequence |
| :--- | :--- | :--- |
| **1. When time is rounded** | Per time entry (`Math.ceil(minutes / 6)`), not aggregated. | Matches "Any entry longer than 0 minutes bills at least 0.1 hour." |
| **2. Flat-fee source** | Configured on `Matter` via `flatFeeCents`. | Flat fee is a property of the engagement, not individual entries. |
| **3. Flat-fee discount target** | Applied to the flat-fee subtotal. | Spec states discount is applied to the subtotal; flat-fee subtotal is the flat fee. |
| **4. Voided invoice numbers** | Never reused; sequence continues upward. | Preserves audit trail and prevents number collisions. |
| **5. Year in invoice number** | Uses the invoice creation year (defaults to current UTC year, injectable for testing). | Number is assigned at creation; avoids renumbering on finalization. |
| **6. Rate changes after draft creation** | `InvoiceLine` snapshots the rate when added; later changes do not alter existing lines. | Protects historical draft/finalized line amounts. |
| **7. Discount percentage precision** | Any finite number `0–100`; resulting discount cents are rounded half-up. | Supports fractional discounts (e.g., `12.5%`) without float drift. |
| **8. Editing a draft invoice** | Allowed (`addEntry`, `removeEntry`, `setDiscount`) until `finalize()`. | Standard draft workflow; blocked once finalized or voided. |
| **9. Reactivating a voided invoice** | Prohibited (`VOIDED` is terminal). | Voiding releases entries; re-billing creates a new invoice. |
| **10. Finalizing an empty invoice** | Prohibited (throws an error). | Prevents issuing `$0.00` invoices with no line items. |

## Known Limitations & Next Improvement

- **Limitations:** `InvoiceNumberGenerator` and `TimeEntry` billing state are in-memory only (not safe across process restarts or concurrent servers).
- **Next improvement:** Add a persistence/repository layer with optimistic locking or database-backed sequences for `InvoiceNumberGenerator` and `TimeEntry` billing claims.

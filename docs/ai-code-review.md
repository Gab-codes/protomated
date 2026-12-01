# Part 2: Review of Supplied AI-Written Code

## Defects Ordered by Business Impact

### 1. Shared Mutable Class Attribute (`Invoice.entries = []`)
- **What is wrong:** `entries = []` is defined at the class level on `Invoice` rather than inside `__init__` as `self.entries = []`. Every `Invoice` instance shares the exact same list.
- **Why it matters to the firm:** Client A's time entries silently appear on Client B's invoice. This causes severe overbilling, confidentiality breaches, and loss of client trust.
- **How to fix:** Initialize `self.entries = []` per instance in `__init__` and return a defensive copy from any getter.

### 2. Wrong Time-Rounding Rule (`round(self.minutes / 60, 1)`)
- **What is wrong:** The spec requires rounding **up** to the next tenth of an hour (6-minute increment), with any entry > 0 minutes billing at least `0.1` hours. `round(self.minutes / 60, 1)` rounds to nearest (and uses Python's round-half-to-even).
- **Why it matters to the firm:** A 1-minute or 2-minute call (`round(1/60, 1) == 0.0`) bills `$0.00` instead of `0.1` hours (`$40.00` for a Partner), directly losing revenue. Similarly, 7 minutes (`0.1167`) rounds down to `0.1` instead of `0.2`.
- **How to fix:** Use integer ceiling division: `billable_tenths = math.ceil(minutes / 6)` and `billable_hours = billable_tenths / 10`.

### 3. Floating-Point Arithmetic and Banker's Rounding (`round(..., 2)`)
- **What is wrong:** `subtotal` and `total()` use IEEE 754 floats and Python's `round(..., 2)`, which implements round-half-to-even (banker's rounding) rather than the spec's half-up rounding, and suffers from binary floating-point representation issues.
- **Why it matters to the firm:** Pennies can be off on discounted invoices or fractional rates, and float accumulation can drift over many line items.
- **How to fix:** Store and calculate all money in integer cents and implement explicit half-up rounding (`Decimal.quantize(..., ROUND_HALF_UP)` in Python, or `Math.floor(x + 0.5)` for non-negative values in TypeScript).

### 4. No Matter Isolation, Duplicate Prevention, or Single-Active-Invoice Enforcement
- **What is wrong:** `Invoice.add(entry)` appends any `TimeEntry` without checking whether it belongs to the invoice's matter, whether it is already on the invoice, or whether it is already billed on another active invoice.
- **Why it matters to the firm:** An attorney's time for Matter A can be billed to Matter B, or the same entry can be double-billed across two invoices.
- **How to fix:** Bind each `Invoice` to a single `Matter`, reject cross-matter entries, reject duplicate entry IDs, and track active invoice ownership on `TimeEntry` (releasing entries only when an invoice is voided).

### 5. No Invoice Lifecycle or Immutability
- **What is wrong:** There is no `DRAFT` / `FINALIZED` / `VOIDED` state machine, no `finalize()` or `void()` methods, and `Invoice.entries` and `TimeEntry` attributes are freely mutable.
- **Why it matters to the firm:** Finalized invoices can be altered after being sent to a client, and voided invoices cannot release their time entries for re-billing.
- **How to fix:** Enforce lifecycle transitions inside `Invoice`, block mutations outside `DRAFT`, and capture immutable `InvoiceLine` snapshots when entries are added.

### 6. Missing Flat-Fee Matters and Matter-Specific Rate Overrides
- **What is wrong:** `RATES` is a global constant dictionary, and `Invoice.total()` always sums `e.amount()`. There is no `Matter` class, no `FLAT_FEE` billing type, and no per-matter rate overrides.
- **Why it matters to the firm:** Flat-fee engagements would be billed hourly, and negotiated client rates cannot be applied.
- **How to fix:** Model `Matter` with `billingType` (`HOURLY` | `FLAT_FEE`), `flatFeeCents`, and `rateOverridesCents`.

### 7. Missing Input Validation
- **What is wrong:** `TimeEntry` accepts `minutes <= 0`, floats, `None`, empty descriptions, descriptions > 200 characters, and invalid roles (which only fail later with a `KeyError` in `amount()`). `Invoice` accepts `discount < 0` or `discount > 100`.
- **Why it matters to the firm:** Bad data enters the system silently and causes crashes or negative/inflated invoices at billing time.
- **How to fix:** Validate all invariants in constructors and setters with clear error messages.

### 8. Missing Required Domain Fields and Invoice Numbering
- **What is wrong:** `TimeEntry` is missing the person's name and work date. `Invoice` is missing an `INV-YYYY-NNNN` invoice number.
- **Why it matters to the firm:** Invoices cannot be audited, sequenced, or matched to staff members and dates.
- **How to fix:** Add `personName` and `date` to `TimeEntry`, and inject an `InvoiceNumberGenerator` into `Invoice`.

---

## Runnable Example of Actual Failures

Executed with Python:

```python
RATES = {'partner': 400, 'associate': 250, 'paralegal': 120}

class TimeEntry:
    def __init__(self, matter, role, minutes, description):
        self.matter = matter
        self.role = role
        self.minutes = minutes
        self.description = description
    def billable_hours(self):
        return round(self.minutes / 60, 1)
    def amount(self):
        return self.billable_hours() * RATES[self.role]

class Invoice:
    entries = []
    def __init__(self, discount=0):
        self.discount = discount
    def add(self, entry):
        self.entries.append(entry)
    def total(self):
        subtotal = sum(e.amount() for e in self.entries)
        return round(subtotal - self.discount / 100 * subtotal, 2)

inv1 = Invoice()
inv1.add(TimeEntry('Matter A', 'partner', 60, 'Contract review'))
inv2 = Invoice()
print('inv2.total() with no entries added:', inv2.total())

short = TimeEntry('Matter B', 'partner', 1, 'Quick call')
print('1-min billable_hours():', short.billable_hours(), 'amount():', short.amount())
```

**Actual Output:**
```text
inv2.total() with no entries added: 400.0
1-min billable_hours(): 0.0 amount(): 0.0
```

---

## Root Cause Analysis & Prompting Lessons

- **What likely went wrong:** The AI treated the prompt as a quick scripting exercise rather than a domain modeling problem. It used a class-level list by mistake, reached for `round()` instead of reading the "rounded up" 6-minute rule, omitted `Matter` and lifecycle state, and skipped validation.
- **What prompt/constraints would have helped:** Explicitly requiring: (1) integer-cent money and half-up rounding, (2) `ceil(minutes / 6)` for 6-minute increments, (3) `Matter` and `Invoice` lifecycle state machines, (4) constructor validation, and (5) unit tests for edge cases (1 min, 7 min, multiple invoices, voiding).
- **Why happy-path tests wouldn't catch this:** A single test creating one `Invoice`, adding a 60-minute `TimeEntry`, and checking `total() == 400` passes completely—while hiding the shared `entries` list, the `1`-minute `$0.00` bug, float rounding, and missing lifecycle/matter checks.

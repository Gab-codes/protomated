import { assertNonNegativeCents } from "./money.js";

export type Role = "Partner" | "Associate" | "Paralegal";
export type BillingType = "HOURLY" | "FLAT_FEE";

export const VALID_ROLES: readonly Role[] = ["Partner", "Associate", "Paralegal"];

export const DEFAULT_HOURLY_RATES_CENTS: Readonly<Record<Role, number>> = {
  Partner: 40_000,
  Associate: 25_000,
  Paralegal: 12_000,
};

export interface MatterOptions {
  id: string;
  name: string;
  billingType: BillingType;
  flatFeeCents?: number;
  rateOverridesCents?: Partial<Record<Role, number>>;
}

export class Matter {
  public readonly id: string;
  public readonly name: string;
  public readonly billingType: BillingType;
  private readonly flatFeeCents: number | null;
  private readonly rateOverridesCents: Partial<Record<Role, number>>;

  constructor(options: MatterOptions) {
    const id = options.id?.trim();
    const name = options.name?.trim();
    if (!id) {
      throw new Error("Matter id is required.");
    }
    if (!name) {
      throw new Error("Matter name is required.");
    }
    if (options.billingType !== "HOURLY" && options.billingType !== "FLAT_FEE") {
      throw new Error(`Invalid billing type: ${String(options.billingType)}.`);
    }

    if (options.billingType === "FLAT_FEE") {
      if (options.flatFeeCents === undefined) {
        throw new Error("Flat-fee matters must specify flatFeeCents.");
      }
      assertNonNegativeCents(options.flatFeeCents, "Flat fee");
      this.flatFeeCents = options.flatFeeCents;
    } else {
      if (options.flatFeeCents !== undefined) {
        throw new Error("Hourly matters cannot specify flatFeeCents.");
      }
      this.flatFeeCents = null;
    }

    const overrides: Partial<Record<Role, number>> = {};
    if (options.rateOverridesCents) {
      for (const [role, rate] of Object.entries(options.rateOverridesCents)) {
        if (!VALID_ROLES.includes(role as Role)) {
          throw new Error(`Invalid role in rate overrides: ${role}.`);
        }
        if (rate !== undefined) {
          assertNonNegativeCents(rate, `Rate override for ${role}`);
          overrides[role as Role] = rate;
        }
      }
    }

    this.id = id;
    this.name = name;
    this.billingType = options.billingType;
    this.rateOverridesCents = overrides;
  }

  public getHourlyRateCents(role: Role): number {
    if (!VALID_ROLES.includes(role)) {
      throw new Error(`Invalid role: ${String(role)}.`);
    }
    return this.rateOverridesCents[role] ?? DEFAULT_HOURLY_RATES_CENTS[role];
  }

  public getFlatFeeCents(): number | null {
    return this.flatFeeCents;
  }

  public getRateOverridesCents(): Readonly<Partial<Record<Role, number>>> {
    return { ...this.rateOverridesCents };
  }
}

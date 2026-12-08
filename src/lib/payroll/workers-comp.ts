// ---------------------------------------------------------------------------
// Workers' compensation premium estimate
// ---------------------------------------------------------------------------
// Premium = payroll ÷ 100 × class rate, added up over the classes, × experience
// mod, then the insurer's credit or debit and fees. The class rate always comes
// from the visitor's quote or policy: class rates differ by state and insurer,
// and the published NCCI tables may not be copied (their license forbids it).

export interface WorkersCompClass {
  payroll: number;
  /** Dollars per $100 of payroll */
  rate: number;
}

export interface WorkersCompInput {
  classes: WorkersCompClass[];
  /** Experience modification factor; 1 when the business has none */
  mod?: number;
  /** Insurer credit (negative) or debit (positive) in percent */
  adjustmentPct?: number;
  /** Expense constant, state assessments and other flat fees */
  fees?: number;
  /** Overtime pay at time and a half inside the payroll figures; the extra half is not rated */
  overtimePay?: number;
  employees?: number;
}

export function computeWorkersComp({ classes, mod = 1, adjustmentPct = 0, fees = 0, overtimePay = 0, employees = 0 }: WorkersCompInput) {
  const payroll = classes.reduce((sum, c) => sum + c.payroll, 0);
  // At time and a half, one third of the overtime pay is the extra half
  const excluded = Math.min(overtimePay, payroll) / 3;
  const ratedShare = payroll > 0 ? (payroll - excluded) / payroll : 0;
  const lines = classes.map((c) => ({ ...c, premium: ((c.payroll * ratedShare) / 100) * c.rate }));
  const manualPremium = lines.reduce((sum, l) => sum + l.premium, 0);
  const modEffect = manualPremium * (mod - 1);
  const adjustment = manualPremium * mod * (adjustmentPct / 100);
  const total = manualPremium + modEffect + adjustment + fees;
  return {
    payroll,
    excluded,
    ratedPayroll: payroll - excluded,
    lines,
    manualPremium,
    modEffect,
    adjustment,
    total,
    perMonth: total / 12,
    perEmployee: employees > 0 ? total / employees : null,
    /** Over a 2,080-hour year for every employee */
    perHour: employees > 0 ? total / (employees * 2080) : null,
    pctOfPayroll: payroll > 0 ? (total / payroll) * 100 : 0,
  };
}

// ── State comparison ───────────────────────────────────────────────────────

export const WC_INDEX_YEAR = 2024;
/**
 * Index rate per $100 of payroll, highest first: Oregon Department of Consumer
 * and Business Services, 2024 premium rate ranking (study date January 1, 2024).
 * https://www.oregon.gov/dcbs/reports/cost/Pages/oregon-vs-nation.aspx
 * A weighted average of the same 50 job classes in every state. It compares
 * states; it is not the average rate that employers of a state pay.
 */
export const WC_STATE_INDEX: readonly { state: string; index: number }[] = [
  ['Hawaii', 2.52], ['New Jersey', 2.16], ['New York', 1.98], ['California', 1.86], ['Vermont', 1.6], ['Connecticut', 1.48], ['Wisconsin', 1.42],
  ['Wyoming', 1.41], ['Louisiana', 1.41], ['Rhode Island', 1.38], ['Maine', 1.37], ['Washington', 1.35], ['Illinois', 1.34], ['Montana', 1.34],
  ['Oklahoma', 1.33], ['Missouri', 1.31], ['Minnesota', 1.25], ['New Hampshire', 1.22], ['Iowa', 1.21], ['Alaska', 1.16], ['Pennsylvania', 1.14],
  ['South Dakota', 1.13], ['Nebraska', 1.12], ['Alabama', 1.11], ['Idaho', 1.1], ['Georgia', 1.09], ['New Mexico', 1.05], ['Colorado', 1.05],
  ['South Carolina', 1.03], ['Florida', 1.0], ['Massachusetts', 0.97], ['Delaware', 0.97], ['North Carolina', 0.95], ['Mississippi', 0.94],
  ['Kansas', 0.91], ['Michigan', 0.9], ['Maryland', 0.89], ['Oregon', 0.89], ['Tennessee', 0.8], ['Texas', 0.78], ['Kentucky', 0.76],
  ['Nevada', 0.73], ['District of Columbia', 0.73], ['Virginia', 0.73], ['Indiana', 0.71], ['Arizona', 0.7], ['Ohio', 0.68], ['Utah', 0.63],
  ['West Virginia', 0.54], ['Arkansas', 0.53], ['North Dakota', 0.5],
].map(([state, index]) => ({ state: state as string, index: index as number }));

/** The middle jurisdiction of the 51 */
export const WC_MEDIAN_INDEX = WC_STATE_INDEX[25].index;

/** States where coverage comes from the state fund and not from private insurers */
export const WC_STATE_FUND_ONLY = ['North Dakota', 'Ohio', 'Washington', 'Wyoming'];

/**
 * Average employer cost of workers' compensation per hour worked, private
 * industry, June 2026 (BLS, Employer Costs for Employee Compensation,
 * USDL-26-1494, Table 1), with total wages per hour from the same table.
 */
export const BLS_WC_PER_HOUR = 0.43;
export const BLS_WAGES_PER_HOUR = 32.82;

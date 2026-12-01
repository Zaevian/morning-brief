import type {
  BillsMonthEnd,
  BillsNewThisWeek,
  BillsNext7Day,
  BillsSection,
} from "@/lib/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Hide card or account endings such as "Visa 4270" or a trailing four-digit number.
 * "Example Visa 0000" → "Example". "Demo Credit Union 1111" → "Demo Credit Union".
 * Names with no ending, such as "Sample Checking", are unchanged.
 */
const ACCOUNT_ENDING =
  /\s+(?:visa|mastercard|master\s*card|amex|american\s*express|discover)?\s*#?\d{4}\s*$/i;

const moneyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const billDateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});

const asOfFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

function text(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function dateText(value: unknown): string | undefined {
  const raw = text(value);
  return raw && DATE_RE.test(raw) ? raw : undefined;
}

function amount(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return value;
}

export function maskAccount(account: string): string {
  const masked = account.replace(ACCOUNT_ENDING, "").trim();
  return masked.length > 0 ? masked : account.trim();
}

export function displayAccount(account: string, maskAccounts: boolean): string {
  return maskAccounts ? maskAccount(account) : account;
}

export function formatUsd(value: number): string {
  return moneyFormat.format(value);
}

export function formatBillDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return billDateFormat.format(date);
}

export function formatBillsAsOf(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return asOfFormat.format(date);
}

function parseNext7Day(value: unknown): BillsNext7Day | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const date = dateText(record.date);
  const name = text(record.name);
  const dollars = amount(record.amount);
  const account = text(record.account);
  if (!date || !name || dollars === undefined || !account) return undefined;
  return { date, name, amount: dollars, account };
}

function parseMonthEnd(value: unknown): BillsMonthEnd | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const account = text(record.account);
  const dollars = amount(record.amount);
  if (!account || dollars === undefined) return undefined;
  const note = text(record.note);
  return note ? { account, amount: dollars, note } : { account, amount: dollars };
}

function parseNewThisWeek(value: unknown): BillsNewThisWeek | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const name = text(record.name);
  const dollars = amount(record.amount);
  const cadence = text(record.cadence);
  const account = text(record.account);
  if (!name || dollars === undefined || !cadence || !account) return undefined;
  return { name, amount: dollars, cadence, account };
}

/** Validate unknown JSON into a BillsSection. Invalid or empty input yields undefined. */
export function parseBills(value: unknown): BillsSection | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const asOf = dateText(record.asOf);
  if (!asOf) return undefined;
  if (!Array.isArray(record.next7Days)) return undefined;
  if (!Array.isArray(record.monthEndByAccount)) return undefined;
  if (!Array.isArray(record.newThisWeek)) return undefined;

  const next7Days: BillsNext7Day[] = [];
  for (const item of record.next7Days) {
    const parsed = parseNext7Day(item);
    if (!parsed) return undefined;
    next7Days.push(parsed);
  }

  const monthEndByAccount: BillsMonthEnd[] = [];
  for (const item of record.monthEndByAccount) {
    const parsed = parseMonthEnd(item);
    if (!parsed) return undefined;
    monthEndByAccount.push(parsed);
  }

  const newThisWeek: BillsNewThisWeek[] = [];
  for (const item of record.newThisWeek) {
    const parsed = parseNewThisWeek(item);
    if (!parsed) return undefined;
    newThisWeek.push(parsed);
  }

  return { asOf, next7Days, monthEndByAccount, newThisWeek };
}

export function monthEndTotal(rows: BillsMonthEnd[]): number {
  return rows.reduce((sum, row) => sum + row.amount, 0);
}

export function searchFlagOn(
  searchParams: Record<string, string | string[] | undefined> | undefined,
  name: string
): boolean {
  const value = searchParams?.[name];
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "1";
}

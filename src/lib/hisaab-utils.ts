export type ThemeMode = "light" | "dark";
export type ActiveTab = "wallet" | "analytics" | "coach";
export type AnalyticsTimeframe = "week" | "month" | "year" | "all";
export type TransactionType = "expense" | "income";
export type ExportFormat = "pdf" | "excel" | "csv";

export type TransactionCategory =
  | "Food"
  | "Transport"
  | "Bills"
  | "Shopping"
  | "Education"
  | "Health"
  | "Entertainment"
  | "Freelance/Income"
  | "Other";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  description: string;
  reply: string;
  createdAt: string;
}

export interface CategorySlice {
  name: TransactionCategory;
  value: number;
  fill: string;
  percent: number;
}

export interface SeriesPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
}

export interface SpendingLimitSummary {
  limit: number;
  spent: number;
  remaining: number;
  usedPercent: number;
  barWidthPercent: number;
  monthElapsedPercent: number;
  daysLeft: number;
  dailyAllowance: number;
  isOnPace: boolean;
  tone: "emerald" | "amber" | "coral";
  note: string;
}

export interface AnalyticsSummary {
  filteredTransactions: Transaction[];
  series: SeriesPoint[];
  categoryBreakdown: CategorySlice[];
  totalIncome: number;
  totalExpenses: number;
  expenseCount: number;
  categoryCount: number;
  avgDailySpend: number;
  biggestDay: {
    key: string;
    label: string;
    amount: number;
    transactions: Transaction[];
  } | null;
}

export interface Last7DaysSummary {
  totalSpent: number;
  bars: { key: string; letter: string; fullDate: string; amount: number }[];
  transactions: Transaction[];
}

export interface TodaySummary {
  totalSpent: number;
  expenseCount: number;
  topItems: Transaction[];
  allItems: Transaction[];
}

export interface ThisMonthSnapshot {
  dateRangeLabel: string;
  totalSpent: number;
  expenseCount: number;
  categoryBreakdown: CategorySlice[];
}

export type UserRole =
  | "Student"
  | "Freelancer"
  | "Job Holder"
  | "Businessman";

export type FinancialGoal =
  | "Save More Money"
  | "Track Daily Expenses"
  | "Control Overspending"
  | "Build Emergency Fund";

export interface UserProfile {
  name: string;
  age: number | null;
  role: UserRole;
  goal: FinancialGoal;
  onboardingCompleted: boolean;
}

export const TRANSACTIONS_STORAGE_KEY = "hisaab-bolo:transactions:v1";
export const THEME_STORAGE_KEY = "hisaab-bolo:theme:v1";
export const GOAL_STORAGE_KEY = "hisaab-bolo:savings-goal:v1";
export const LIMIT_STORAGE_KEY = "hisaab-bolo:spending-limit:v1";
export const PROFILE_STORAGE_KEY = "hisaab_profile";
export const TUTORIAL_STORAGE_KEY = "tutorialCompleted";

export const USER_ROLES: UserRole[] = [
  "Student",
  "Freelancer",
  "Job Holder",
  "Businessman",
];

export const FINANCIAL_GOALS: FinancialGoal[] = [
  "Save More Money",
  "Track Daily Expenses",
  "Control Overspending",
  "Build Emergency Fund",
];

export const DEFAULT_SPENDING_LIMIT = 50_000;
export const EMPTY_TRANSACTIONS: Transaction[] = [];

export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  Food: "#10B981",
  Transport: "#3B82F6",
  Bills: "#F59E0B",
  Shopping: "#EC4899",
  Education: "#06B6D4",
  Health: "#F43F5E",
  Entertainment: "#8B5CF6",
  "Freelance/Income": "#22C55E",
  Other: "#8E929B",
};

export const SAMPLE_COMMANDS = [
  "Aaj 450 ki biryani khai",
  "300 ki chai aur 250 ride ke diye",
  "5000 freelance se aaye",
  "1200 bijli ka bill diya",
];

export const GOAL_PRESETS = [10000, 25000, 50000, 100000];
export const LIMIT_PRESETS = [25000, 50000, 75000, 100000];

// ---------- External Storage Stores (SSR-safe) ----------

function createLocalStorageStore<T>(
  key: string,
  fallback: T,
  parse: (raw: string | null) => T,
  serialize: (val: T) => string,
) {
  let cached: T = fallback;
  let initialized = false;
  const listeners = new Set<() => void>();

  const getSnapshot = (): T => {
    if (typeof window === "undefined") return fallback;
    if (!initialized) {
      try {
        cached = parse(window.localStorage.getItem(key));
      } catch {
        cached = fallback;
      }
      initialized = true;
    }
    return cached;
  };

  const write = (next: T) => {
    cached = next;
    initialized = true;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(key, serialize(next));
      } catch {
        // Ignore quota errors
      }
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) {
        try {
          cached = parse(event.newValue);
        } catch {
          cached = fallback;
        }
        initialized = true;
        listener();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", onStorage);
    }
    return () => {
      listeners.delete(listener);
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", onStorage);
      }
    };
  };

  return { getSnapshot, write, subscribe };
}

export const transactionsStore = createLocalStorageStore<Transaction[]>(
  TRANSACTIONS_STORAGE_KEY,
  EMPTY_TRANSACTIONS,
  (raw) => {
    if (!raw) return EMPTY_TRANSACTIONS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_TRANSACTIONS;
    return parsed.filter(
      (item): item is Transaction =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        (item.type === "expense" || item.type === "income") &&
        typeof item.amount === "number" &&
        typeof item.category === "string" &&
        typeof item.description === "string" &&
        typeof item.createdAt === "string",
    );
  },
  (val) => JSON.stringify(val),
);

export const themeStore = createLocalStorageStore<ThemeMode>(
  THEME_STORAGE_KEY,
  "dark",
  (raw) => (raw === "light" ? "light" : "dark"),
  (val) => val,
);

export const savingsGoalStore = createLocalStorageStore<number>(
  GOAL_STORAGE_KEY,
  0,
  (raw) => {
    if (!raw) return 0;
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
  },
  (val) => String(Math.max(0, Math.round(val))),
);

export const spendingLimitStore = createLocalStorageStore<number>(
  LIMIT_STORAGE_KEY,
  DEFAULT_SPENDING_LIMIT,
  (raw) => {
    if (!raw) return DEFAULT_SPENDING_LIMIT;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0
      ? Math.round(num)
      : DEFAULT_SPENDING_LIMIT;
  },
  (val) =>
    String(
      Number.isFinite(val) && val > 0 ? Math.round(val) : DEFAULT_SPENDING_LIMIT,
    ),
);

export const profileStore = createLocalStorageStore<UserProfile | null>(
  PROFILE_STORAGE_KEY,
  null,
  (raw) => {
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.name !== "string" || !parsed.name.trim()) return null;
    const role = USER_ROLES.includes(parsed.role as UserRole)
      ? (parsed.role as UserRole)
      : "Freelancer";
    const goal = FINANCIAL_GOALS.includes(parsed.goal as FinancialGoal)
      ? (parsed.goal as FinancialGoal)
      : "Track Daily Expenses";
    const age =
      typeof parsed.age === "number" && Number.isFinite(parsed.age)
        ? parsed.age
        : null;
    return {
      name: parsed.name.trim(),
      age,
      role,
      goal,
      onboardingCompleted: Boolean(parsed.onboardingCompleted),
    };
  },
  (val) => (val ? JSON.stringify(val) : ""),
);

export const tutorialStore = createLocalStorageStore<boolean>(
  TUTORIAL_STORAGE_KEY,
  false,
  (raw) => raw === "true",
  (val) => (val ? "true" : "false"),
);

// ---------- Formatting Helpers ----------

export function formatPKR(amount: number): string {
  const absFormatted = new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0,
  }).format(Math.abs(Math.round(amount)));
  return amount < 0 ? `-Rs. ${absFormatted}` : `Rs. ${absFormatted}`;
}

export function formatCompactPKR(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) {
    const k = value / 1_000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${Math.round(value)}`;
}

export function formatDateLabel(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("en-PK", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toLocalMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

// ---------- Category & Analytics Computations ----------

export function buildCategoryBreakdown(
  transactions: Transaction[],
): { slices: CategorySlice[]; totalExpenses: number; expenseCount: number } {
  const totals = new Map<TransactionCategory, number>();
  let totalExpenses = 0;
  let expenseCount = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    totalExpenses += tx.amount;
    expenseCount += 1;
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
  }

  const slices = Array.from(totals.entries())
    .map(([category, value]) => ({
      name: category,
      value,
      fill: CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Other,
      percent: totalExpenses > 0 ? Math.round((value / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  return { slices, totalExpenses, expenseCount };
}

export function computeSpendingLimitSummary(
  transactions: Transaction[],
  spendingLimit: number,
  now?: Date,
): SpendingLimitSummary {
  const referenceNow = now ?? new Date();
  const year = referenceNow.getFullYear();
  const month = referenceNow.getMonth();
  const currentMonthKey = toLocalMonthKey(referenceNow);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = referenceNow.getDate();

  let spent = 0;
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const d = new Date(tx.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    if (toLocalMonthKey(d) === currentMonthKey) {
      spent += tx.amount;
    }
  }

  const limit = Math.max(1, spendingLimit);
  const remaining = limit - spent;
  const usedPercent = Math.round((spent / limit) * 100);
  const barWidthPercent = Math.min(100, Math.max(0, usedPercent));
  const monthElapsedPercent = Math.min(
    100,
    Math.max(2, Math.round((currentDay / daysInMonth) * 100)),
  );
  const daysLeft = Math.max(0, daysInMonth - currentDay);
  const dailyAllowance = Math.max(0, remaining) / Math.max(1, daysLeft + 1);
  const isOnPace = usedPercent <= monthElapsedPercent && spent <= limit;

  const tone: SpendingLimitSummary["tone"] =
    usedPercent > 90 ? "coral" : usedPercent >= 70 ? "amber" : "emerald";

  let note: string;
  if (usedPercent > 100) {
    note = `Over limit by ${formatPKR(spent - limit)} — review Analytics to trim spending.`;
  } else if (usedPercent > 90) {
    note = `Careful — ${usedPercent}% of your limit is used with ${daysLeft} days left.`;
  } else if (usedPercent >= 70) {
    note = `Heads up — you've used ${usedPercent}% of your limit with ${daysLeft} days left.`;
  } else if (usedPercent === 0) {
    note = "Fresh month — 100% of your monthly spending limit is available.";
  } else {
    note = `You're saving well — ${100 - usedPercent}% of your monthly limit is still safe.`;
  }

  return {
    limit,
    spent,
    remaining,
    usedPercent,
    barWidthPercent,
    monthElapsedPercent,
    daysLeft,
    dailyAllowance,
    isOnPace,
    tone,
    note,
  };
}

export function buildAnalyticsSummary(
  transactions: Transaction[],
  timeframe: AnalyticsTimeframe,
  now?: Date,
): AnalyticsSummary {
  const referenceNow = now ?? new Date();
  const todayStart = new Date(
    referenceNow.getFullYear(),
    referenceNow.getMonth(),
    referenceNow.getDate(),
  );
  const buckets = new Map<string, SeriesPoint>();
  let filtered: Transaction[] = [];
  let spanDays = 1;

  if (timeframe === "week") {
    const start = new Date(todayStart);
    start.setDate(todayStart.getDate() - 6);
    spanDays = 7;

    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = toLocalDayKey(d);
      const label = new Intl.DateTimeFormat("en-PK", {
        weekday: "short",
      }).format(d);
      buckets.set(key, { key, label, income: 0, expense: 0 });
    }

    filtered = transactions.filter((tx) => {
      const d = new Date(tx.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      return buckets.has(toLocalDayKey(d));
    });
  } else if (timeframe === "month") {
    const monthStart = new Date(
      referenceNow.getFullYear(),
      referenceNow.getMonth(),
      1,
    );
    const daysSoFar = referenceNow.getDate();
    spanDays = Math.max(1, daysSoFar);

    for (let day = 1; day <= daysSoFar; day += 1) {
      const d = new Date(
        referenceNow.getFullYear(),
        referenceNow.getMonth(),
        day,
      );
      const key = toLocalDayKey(d);
      const label = String(day);
      buckets.set(key, { key, label, income: 0, expense: 0 });
    }

    filtered = transactions.filter((tx) => {
      const d = new Date(tx.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      return d >= monthStart && buckets.has(toLocalDayKey(d));
    });
  } else if (timeframe === "year") {
    const currentYear = referenceNow.getFullYear();
    const yearStart = new Date(currentYear, 0, 1);
    spanDays = Math.max(
      1,
      Math.floor((todayStart.getTime() - yearStart.getTime()) / 86_400_000) + 1,
    );

    for (let m = 0; m <= referenceNow.getMonth(); m += 1) {
      const d = new Date(currentYear, m, 1);
      const key = toLocalMonthKey(d);
      const label = new Intl.DateTimeFormat("en-PK", {
        month: "short",
      }).format(d);
      buckets.set(key, { key, label, income: 0, expense: 0 });
    }

    filtered = transactions.filter((tx) => {
      const d = new Date(tx.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      return d.getFullYear() === currentYear;
    });
  } else {
    // All Time: group by month across available history (min 3 months)
    const currentMonthStart = new Date(
      referenceNow.getFullYear(),
      referenceNow.getMonth(),
      1,
    );
    let earliest = new Date(
      referenceNow.getFullYear(),
      referenceNow.getMonth() - 2,
      1,
    );
    let earliestDay = todayStart;

    for (const tx of transactions) {
      const d = new Date(tx.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const mStart = new Date(d.getFullYear(), d.getMonth(), 1);
      if (mStart < earliest) earliest = mStart;
      if (d < earliestDay) earliestDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    spanDays = Math.max(
      1,
      Math.floor((todayStart.getTime() - earliestDay.getTime()) / 86_400_000) + 1,
    );

    const cursor = new Date(earliest);
    while (cursor <= currentMonthStart) {
      const key = toLocalMonthKey(cursor);
      const label = new Intl.DateTimeFormat("en-PK", {
        month: "short",
      }).format(cursor);
      buckets.set(key, { key, label, income: 0, expense: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    filtered = transactions;
  }

  let totalIncome = 0;
  const dailyExpenseTotals = new Map<
    string,
    { key: string; label: string; amount: number; transactions: Transaction[] }
  >();

  for (const tx of filtered) {
    const d = new Date(tx.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const bucketKey =
      timeframe === "week" || timeframe === "month"
        ? toLocalDayKey(d)
        : toLocalMonthKey(d);
    const bucket = buckets.get(bucketKey);

    if (tx.type === "income") {
      totalIncome += tx.amount;
      if (bucket) bucket.income += tx.amount;
    } else {
      if (bucket) bucket.expense += tx.amount;
      const dayKey = toLocalDayKey(d);
      const dayLabel = new Intl.DateTimeFormat("en-PK", {
        month: "short",
        day: "numeric",
      }).format(d);
      const prev = dailyExpenseTotals.get(dayKey);
      if (prev) {
        prev.amount += tx.amount;
        prev.transactions.push(tx);
      } else {
        dailyExpenseTotals.set(dayKey, {
          key: dayKey,
          label: dayLabel,
          amount: tx.amount,
          transactions: [tx],
        });
      }
    }
  }

  const { slices, totalExpenses, expenseCount } =
    buildCategoryBreakdown(filtered);

  let biggestDay: AnalyticsSummary["biggestDay"] = null;
  for (const entry of dailyExpenseTotals.values()) {
    if (!biggestDay || entry.amount > biggestDay.amount) {
      biggestDay = entry;
    }
  }

  return {
    filteredTransactions: filtered,
    series: Array.from(buckets.values()),
    categoryBreakdown: slices,
    totalIncome,
    totalExpenses,
    expenseCount,
    categoryCount: slices.length,
    avgDailySpend: totalExpenses > 0 ? totalExpenses / spanDays : 0,
    biggestDay,
  };
}

export function buildLast7DaysSummary(
  transactions: Transaction[],
  now?: Date,
): Last7DaysSummary {
  const referenceNow = now ?? new Date();
  const todayStart = new Date(
    referenceNow.getFullYear(),
    referenceNow.getMonth(),
    referenceNow.getDate(),
  );
  const start = new Date(todayStart);
  start.setDate(todayStart.getDate() - 6);

  const weekdayLetters = ["S", "M", "T", "W", "T", "F", "S"];
  const map = new Map<
    string,
    { key: string; letter: string; fullDate: string; amount: number }
  >();

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toLocalDayKey(d);
    map.set(key, {
      key,
      letter: weekdayLetters[d.getDay()] ?? "D",
      fullDate: new Intl.DateTimeFormat("en-PK", {
        month: "short",
        day: "numeric",
      }).format(d),
      amount: 0,
    });
  }

  let totalSpent = 0;
  const matchedTransactions: Transaction[] = [];
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const d = new Date(tx.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const entry = map.get(toLocalDayKey(d));
    if (!entry) continue;
    entry.amount += tx.amount;
    totalSpent += tx.amount;
    matchedTransactions.push(tx);
  }

  return {
    totalSpent,
    bars: Array.from(map.values()),
    transactions: matchedTransactions,
  };
}

export function buildTodaySummary(
  transactions: Transaction[],
  now?: Date,
): TodaySummary {
  const todayKey = toLocalDayKey(now ?? new Date());
  const todayExpenses: Transaction[] = [];
  let totalSpent = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const d = new Date(tx.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    if (toLocalDayKey(d) === todayKey) {
      todayExpenses.push(tx);
      totalSpent += tx.amount;
    }
  }

  return {
    totalSpent,
    expenseCount: todayExpenses.length,
    topItems: todayExpenses.slice(0, 2),
    allItems: todayExpenses,
  };
}

export function buildThisMonthSnapshot(
  transactions: Transaction[],
  now?: Date,
): ThisMonthSnapshot {
  const referenceNow = now ?? new Date();
  const year = referenceNow.getFullYear();
  const month = referenceNow.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const currentMonthKey = toLocalMonthKey(referenceNow);

  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-PK", { month: "short", day: "numeric" }).format(d);

  const monthTransactions = transactions.filter((tx) => {
    const d = new Date(tx.createdAt);
    return !Number.isNaN(d.getTime()) && toLocalMonthKey(d) === currentMonthKey;
  });

  const { slices, totalExpenses, expenseCount } =
    buildCategoryBreakdown(monthTransactions);

  return {
    dateRangeLabel: `${fmt(monthStart)} – ${fmt(monthEnd)}, ${year}`,
    totalSpent: totalExpenses,
    expenseCount,
    categoryBreakdown: slices,
  };
}

// ---------- Export Helpers ----------

export interface ExportReportOptions {
  transactions: Transaction[];
  profile: UserProfile | null;
  reportPeriod: string;
  now?: Date;
}

function resolveProfileForExport(profile: UserProfile | null): {
  displayName: string;
  safeFilenameName: string;
  role: string;
} {
  const source = profile ?? profileStore.getSnapshot();
  const rawName = source?.name?.trim();
  const displayName = rawName && rawName.length > 0 ? rawName : "User";
  const safeFilenameName =
    displayName.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_-]/g, "") || "User";
  const role = source?.role ?? "Personal";
  return { displayName, safeFilenameName, role };
}

function getMonthYearTag(now?: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  })
    .format(now ?? new Date())
    .replace(/\s+/g, "");
}

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

function escapeTsvCell(value: string): string {
  return value.replace(/[\t\r\n]+/g, " ");
}

function buildReportRows({
  transactions,
  profile,
  reportPeriod,
}: ExportReportOptions): string[][] {
  const { displayName, role } = resolveProfileForExport(profile);

  let totalIncome = 0;
  let totalExpenses = 0;
  for (const tx of transactions) {
    if (tx.type === "income") totalIncome += tx.amount;
    else totalExpenses += tx.amount;
  }
  const netBalance = totalIncome - totalExpenses;

  const metadataRows: string[][] = [
    ["Report", "HisaabBolo Financial Report"],
    ["Name", displayName],
    ["Role", role],
    ["Report Period", reportPeriod],
    ["Total Income (PKR)", String(Math.round(totalIncome))],
    ["Total Expenses (PKR)", String(Math.round(totalExpenses))],
    ["Net Balance (PKR)", String(Math.round(netBalance))],
    [],
  ];

  const header = ["Date", "Type", "Category", "Description", "Amount (PKR)"];
  const txRows = transactions.map((tx) => [
    formatDateLabel(tx.createdAt),
    tx.type === "income" ? "Income" : "Expense",
    tx.category,
    tx.description,
    String(Math.round(tx.amount)),
  ]);

  return [...metadataRows, header, ...txRows];
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsvReport(options: ExportReportOptions) {
  const rows = buildReportRows(options);
  const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  const { safeFilenameName } = resolveProfileForExport(options.profile);
  const monthYear = getMonthYearTag(options.now);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerFileDownload(blob, `HisaabBolo_${safeFilenameName}_${monthYear}.csv`);
}

export function downloadExcelReport(options: ExportReportOptions) {
  const rows = buildReportRows(options);
  const tsvWithBom = `\uFEFF${rows
    .map((row) => row.map(escapeTsvCell).join("\t"))
    .join("\r\n")}`;
  const { safeFilenameName } = resolveProfileForExport(options.profile);
  const monthYear = getMonthYearTag(options.now);
  const blob = new Blob([tsvWithBom], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  triggerFileDownload(blob, `HisaabBolo_${safeFilenameName}_${monthYear}.xls`);
}

// ---------- Demo Data Generator (Hackathon Showcase) ----------

export function createDemoTransactions(now?: Date): Transaction[] {
  const referenceNow = now ?? new Date();
  const baseStamp = referenceNow.getTime();

  const hoursAgo = (daysOffset: number, hour: number, minute: number) => {
    const d = new Date(
      referenceNow.getFullYear(),
      referenceNow.getMonth(),
      referenceNow.getDate() - daysOffset,
      hour,
      minute,
      0,
      0,
    );
    // Clamp future hours today to a moment before referenceNow
    if (d.getTime() > baseStamp) {
      return new Date(baseStamp - minute * 60_000).toISOString();
    }
    return d.toISOString();
  };

  const seeds: Array<{
    type: TransactionType;
    amount: number;
    category: TransactionCategory;
    description: string;
    reply: string;
    createdAt: string;
  }> = [
    {
      type: "expense",
      amount: 650,
      category: "Food",
      description: "Student Biryani & Chai",
      reply: "Rs. 650 khane ke liye record kar liye.",
      createdAt: hoursAgo(0, 13, 25),
    },
    {
      type: "expense",
      amount: 1800,
      category: "Transport",
      description: "Petrol Full Tank",
      reply: "Rs. 1,800 petrol ke liye add ho gaye.",
      createdAt: hoursAgo(0, 10, 15),
    },
    {
      type: "income",
      amount: 35000,
      category: "Freelance/Income",
      description: "Upwork UI Design Payment",
      reply: "Rs. 35,000 freelance income add ho gayi!",
      createdAt: hoursAgo(1, 18, 40),
    },
    {
      type: "expense",
      amount: 4200,
      category: "Shopping",
      description: "Imtiaz Super Market Groceries",
      reply: "Rs. 4,200 groceries ke liye note kar liye.",
      createdAt: hoursAgo(1, 16, 10),
    },
    {
      type: "expense",
      amount: 6850,
      category: "Bills",
      description: "LESCO Electricity Bill",
      reply: "Rs. 6,850 bijli ka bill record ho gaya.",
      createdAt: hoursAgo(2, 11, 30),
    },
    {
      type: "expense",
      amount: 150,
      category: "Transport",
      description: "Orange Line Metro & Rickshaw",
      reply: "Rs. 150 safar ke liye add ho gaye.",
      createdAt: hoursAgo(3, 9, 20),
    },
    {
      type: "expense",
      amount: 2400,
      category: "Health",
      description: "Pharmacy Medicines",
      reply: "Rs. 2,400 sehat ke liye record kar liye.",
      createdAt: hoursAgo(4, 19, 5),
    },
    {
      type: "income",
      amount: 15000,
      category: "Freelance/Income",
      description: "Landing Page Milestone",
      reply: "Rs. 15,000 client payment add ho gayi!",
      createdAt: hoursAgo(5, 15, 45),
    },
    {
      type: "expense",
      amount: 3200,
      category: "Education",
      description: "Tech Books & Course Subscription",
      reply: "Rs. 3,200 taleem ke liye add ho gaye.",
      createdAt: hoursAgo(5, 12, 10),
    },
    {
      type: "expense",
      amount: 1900,
      category: "Entertainment",
      description: "Cinepax Movie & Snacks",
      reply: "Rs. 1,900 tafreeh ke liye record ho gaye.",
      createdAt: hoursAgo(6, 20, 30),
    },
  ];

  return seeds.map((item, idx) => ({
    id: `demo-${baseStamp}-${idx}`,
    ...item,
  }));
}

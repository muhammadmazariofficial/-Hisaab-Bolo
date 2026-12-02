"use client";

import { HisaabBoloLogo } from "@/components/BrandIcons";
import {
  buildCategoryBreakdown,
  CATEGORY_COLORS,
  formatCompactPKR,
  formatDateLabel,
  formatPKR,
  type Transaction,
  type UserProfile,
} from "@/lib/hisaab-utils";

interface PrintableReportProps {
  isClient: boolean;
  currentDate: Date | null;
  profile: UserProfile | null;
  reportPeriod: string;
  transactions: Transaction[];
  spendingLimit: number;
  monthSpent: number;
}

export function PrintableReport({
  isClient,
  currentDate,
  profile,
  reportPeriod,
  transactions,
  spendingLimit,
  monthSpent,
}: PrintableReportProps) {
  let totalIncome = 0;
  let totalExpenses = 0;
  for (const tx of transactions) {
    if (tx.type === "income") totalIncome += tx.amount;
    else totalExpenses += tx.amount;
  }
  const netBalance = totalIncome - totalExpenses;

  const { slices, totalExpenses: expenseTotal } =
    buildCategoryBreakdown(transactions);

  const userName = profile?.name?.trim() || "User";
  const userRole = profile?.role ?? "Personal";
  const limitPercent =
    spendingLimit > 0 ? Math.round((monthSpent / spendingLimit) * 100) : null;

  // Inline SVG Donut geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = slices.reduce<
    {
      name: string;
      fill: string;
      dashLength: number;
      dashOffset: number;
    }[]
  >((acc, slice) => {
    const prevLength = acc.reduce((sum, item) => sum + item.dashLength, 0);
    const ratio = expenseTotal > 0 ? slice.value / expenseTotal : 0;
    const dashLength = ratio * circumference;
    acc.push({
      name: slice.name,
      fill: slice.fill,
      dashLength,
      dashOffset: -prevLength,
    });
    return acc;
  }, []);

  // Inline SVG Segmented Bar geometry (width = 520)
  const segWidth = 520;
  const segRects = slices.reduce<
    { name: string; fill: string; x: number; width: number }[]
  >((acc, slice) => {
    const prevX = acc.reduce((sum, item) => sum + item.width, 0);
    const ratio = expenseTotal > 0 ? slice.value / expenseTotal : 0;
    acc.push({
      name: slice.name,
      fill: slice.fill,
      x: prevX,
      width: ratio * segWidth,
    });
    return acc;
  }, []);

  // Income vs. Spending comparison bar geometry
  const maxCashFlow = Math.max(1, totalIncome, totalExpenses);
  const incomeBarWidth = Math.max(
    totalIncome > 0 ? 12 : 0,
    Math.round((totalIncome / maxCashFlow) * 340),
  );
  const expenseBarWidth = Math.max(
    totalExpenses > 0 ? 12 : 0,
    Math.round((totalExpenses / maxCashFlow) * 340),
  );

  return (
    <div className="hidden bg-white p-8 font-sans text-[#111215] print:block">
      {/* Executive Report Header */}
      <div className="flex items-start justify-between border-b border-[#E5E5EA] pb-5">
        <div className="flex items-center gap-3">
          <HisaabBoloLogo size={36} variant="light" />
          <div>
            <h1 className="font-display text-[22px] font-bold tracking-tight text-[#111215]">
              HisaabBolo
            </h1>
            <p className="text-[12px] font-medium text-[#6B7280]">
              Personal Finance Report
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[13px] font-semibold text-[#111215]">
            Prepared for: {userName} ({userRole})
          </p>
          <p className="mt-0.5 text-[12px] text-[#6B7280]">
            Period: {reportPeriod}
          </p>
          {profile?.goal && (
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              Goal: {profile.goal}
            </p>
          )}
        </div>
      </div>

      {/* 3 Summary Metric Cards */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#E5E5EA] bg-[#F9FAFB] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Total Income
          </p>
          <p className="mt-1.5 text-[20px] font-bold text-[#059669] tabular-nums">
            +{formatPKR(totalIncome)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] bg-[#F9FAFB] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Total Expenses
          </p>
          <p className="mt-1.5 text-[20px] font-bold text-[#E11D48] tabular-nums">
            -{formatPKR(totalExpenses)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] bg-[#F9FAFB] p-4">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Net Balance
            </p>
            {limitPercent !== null && (
              <span className="rounded-full bg-[#E5E7EB] px-2 py-0.5 text-[10px] font-semibold text-[#374151] tabular-nums">
                Limit {limitPercent}%
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[20px] font-bold text-[#111215] tabular-nums">
            {formatPKR(netBalance)}
          </p>
        </div>
      </div>

      {/* Graphical Section (Inline SVGs for crisp PDF rendering) */}
      <div className="mt-6 rounded-2xl border border-[#E5E5EA] p-5">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#6B7280]">
          Spending &amp; Cash Flow Overview
        </h2>

        <div className="mt-4 grid grid-cols-12 items-center gap-6">
          {/* Category Breakdown Inline SVG Donut */}
          <div className="col-span-5 flex items-center justify-center">
            {slices.length === 0 ? (
              <p className="text-[12px] text-[#6B7280]">No expenses recorded</p>
            ) : (
              <svg viewBox="0 0 180 180" className="h-44 w-44">
                <circle
                  cx={90}
                  cy={90}
                  r={radius}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth={24}
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.name}
                    cx={90}
                    cy={90}
                    r={radius}
                    fill="none"
                    stroke={seg.fill}
                    strokeWidth={24}
                    strokeDasharray={`${seg.dashLength} ${circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    transform="rotate(-90 90 90)"
                  />
                ))}
                <text
                  x={90}
                  y={85}
                  textAnchor="middle"
                  fill="#6B7280"
                  fontSize="10"
                  fontWeight="600"
                >
                  TOTAL SPENT
                </text>
                <text
                  x={90}
                  y={103}
                  textAnchor="middle"
                  fill="#111215"
                  fontSize="14"
                  fontWeight="700"
                >
                  Rs.{formatCompactPKR(expenseTotal)}
                </text>
              </svg>
            )}
          </div>

          {/* Color-Coded Category Legend */}
          <div className="col-span-7 flex flex-col gap-2">
            {slices.length === 0 ? (
              <p className="text-[12px] text-[#6B7280]">
                No expense categories to display.
              </p>
            ) : (
              slices.map((slice) => (
                <div
                  key={slice.name}
                  className="flex items-center justify-between border-b border-[#F3F4F6] pb-1.5 text-[12px] last:border-b-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: slice.fill }}
                    />
                    <span className="font-semibold text-[#111215]">
                      {slice.name}
                    </span>
                    <span className="text-[#6B7280] tabular-nums">
                      ({slice.percent}%)
                    </span>
                  </div>
                  <span className="font-bold text-[#111215] tabular-nums">
                    {formatPKR(slice.value)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Multi-color Segmented Spending Bar */}
        {slices.length > 0 && (
          <div className="mt-5 border-t border-[#E5E5EA] pt-4">
            <p className="mb-2 text-[11px] font-semibold text-[#6B7280]">
              Category Allocation Bar
            </p>
            <svg viewBox="0 0 520 12" className="h-3 w-full">
              <defs>
                <clipPath id="pdfSegClip">
                  <rect x={0} y={0} width={520} height={12} rx={6} />
                </clipPath>
              </defs>
              <g clipPath="url(#pdfSegClip)">
                <rect x={0} y={0} width={520} height={12} fill="#E5E7EB" />
                {segRects.map((rect) => (
                  <rect
                    key={rect.name}
                    x={rect.x}
                    y={0}
                    width={Math.max(0, rect.width - 1.5)}
                    height={12}
                    fill={rect.fill}
                  />
                ))}
              </g>
            </svg>
          </div>
        )}

        {/* Income vs. Spending Inline SVG Comparison Bars */}
        <div className="mt-5 border-t border-[#E5E5EA] pt-4">
          <p className="mb-2 text-[11px] font-semibold text-[#6B7280]">
            Income vs. Spending Comparison
          </p>
          <svg viewBox="0 0 520 62" className="h-16 w-full">
            <text x={0} y={18} fill="#374151" fontSize="11" fontWeight="600">
              Income
            </text>
            <rect x={72} y={7} width={340} height={14} rx={7} fill="#F3F4F6" />
            <rect
              x={72}
              y={7}
              width={incomeBarWidth}
              height={14}
              rx={7}
              fill="#10B981"
            />
            <text
              x={424}
              y={18}
              fill="#059669"
              fontSize="11"
              fontWeight="700"
            >
              {formatPKR(totalIncome)}
            </text>

            <text x={0} y={48} fill="#374151" fontSize="11" fontWeight="600">
              Spending
            </text>
            <rect x={72} y={37} width={340} height={14} rx={7} fill="#F3F4F6" />
            <rect
              x={72}
              y={37}
              width={expenseBarWidth}
              height={14}
              rx={7}
              fill="#F43F5E"
            />
            <text
              x={424}
              y={48}
              fill="#E11D48"
              fontSize="11"
              fontWeight="700"
            >
              {formatPKR(totalExpenses)}
            </text>
          </svg>
        </div>
      </div>

      {/* Detailed Transactions Table */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#6B7280]">
            Detailed Transactions ({transactions.length})
          </h2>
        </div>

        <table className="mt-2.5 w-full border-collapse text-left text-[12px]">
          <thead>
            <tr className="border-b border-[#D1D5DB] bg-[#F3F4F6] text-[11px] font-semibold text-[#4B5563]">
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx, idx) => {
              const catColor =
                CATEGORY_COLORS[tx.category] ?? CATEGORY_COLORS.Other;
              return (
                <tr
                  key={tx.id}
                  className={`border-b border-[#E5E7EB] ${
                    idx % 2 === 1 ? "bg-[#F9FAFB]" : "bg-white"
                  }`}
                >
                  <td className="px-3 py-2 text-[11px] text-[#6B7280]">
                    {formatDateLabel(tx.createdAt)}
                  </td>
                  <td className="px-3 py-2 font-medium text-[#111215]">
                    {tx.description}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: `${catColor}1A`,
                        borderColor: `${catColor}4D`,
                        color: catColor,
                      }}
                    >
                      {tx.category}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-[11px] capitalize text-[#4B5563]">
                    {tx.type}
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-bold tabular-nums ${
                      tx.type === "income"
                        ? "text-[#059669]"
                        : "text-[#E11D48]"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatPKR(tx.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <footer className="mt-8 flex items-center justify-between border-t border-[#E5E5EA] pt-3 text-[11px] text-[#6B7280]">
        <span>Generated by HisaabBolo • Personal Finance Report</span>
        <span>
          {isClient && currentDate ? currentDate.toLocaleDateString("en-PK") : ""}
        </span>
      </footer>
    </div>
  );
}

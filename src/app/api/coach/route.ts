import dns from "node:dns";
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

dns.setDefaultResultOrder("ipv4first");

export const maxDuration = 60;

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"] as const;
const MODEL_TIMEOUT_MS = 12000;

interface CoachTransactionInput {
  type: "expense" | "income";
  amount: number;
  category: string;
  description: string;
  createdAt?: string;
}

interface CoachResponse {
  summary: string;
  tips: string[];
}

const COACH_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description:
        "A short, encouraging 1-2 sentence Roman Urdu summary of the user's current balance, spending, and savings goal progress.",
    },
    tips: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "string",
      },
      description:
        "Exactly 3 short, practical, friendly Roman Urdu tips tailored to the user's actual transactions and monthly savings goal.",
    },
  },
  required: ["summary", "tips"],
  additionalProperties: false,
};

const SYSTEM_INSTRUCTION = `You are a practical, friendly Pakistani personal finance coach ("HisaabBolo Coach").
Given the user's profile (name, age, role, primary financial goal), monthly income, expenses, category breakdown, recent transactions, and monthly savings goal (in PKR), give concise, actionable advice in natural Roman Urdu (with simple English financial terms where natural, like "budget", "savings", "food").

Rules:
1. "summary": 1-2 short, warm sentences in Roman Urdu addressing the user by name (if provided) and summarizing where they stand right now relative to their financial goal and savings target (mention actual Rs. numbers when helpful).
2. "tips": Exactly 3 short, practical, friendly Roman Urdu saving/spending tips (each 1 sentence, under 24 words) directly tailored to their role (e.g., Student, Freelancer, Job Holder, Businessman), their goal (e.g., Save More Money, Track Daily Expenses, Control Overspending, Build Emergency Fund), and their top spending categories/transactions. If they have no transactions yet, give 3 tailored starter tips for their role and goal.
3. Keep the tone supportive, realistic, and culturally relevant to Pakistan.`;

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }
  if (typeof error === "object" && error !== null) {
    const candidate = error as { message?: unknown; error?: unknown };
    if (typeof candidate.message === "string" && candidate.message.trim()) {
      return candidate.message;
    }
    if (
      typeof candidate.error === "object" &&
      candidate.error !== null &&
      typeof (candidate.error as { message?: unknown }).message === "string"
    ) {
      return (candidate.error as { message: string }).message;
    }
    try {
      return JSON.stringify(error);
    } catch {
      return "Unknown Gemini API error";
    }
  }
  return "Unknown Gemini API error";
}

function isValidTransaction(value: unknown): value is CoachTransactionInput {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    (record.type === "expense" || record.type === "income") &&
    typeof record.amount === "number" &&
    Number.isFinite(record.amount) &&
    record.amount >= 0 &&
    typeof record.category === "string" &&
    typeof record.description === "string"
  );
}

function isValidCoachResponse(value: unknown): value is CoachResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.summary === "string" &&
    record.summary.trim().length > 0 &&
    Array.isArray(record.tips) &&
    record.tips.length === 3 &&
    record.tips.every(
      (tip) => typeof tip === "string" && tip.trim().length > 0,
    )
  );
}

function formatPkrCompact(value: number): string {
  return `Rs. ${Math.round(Math.abs(value)).toLocaleString("en-PK")}`;
}

function buildLocalCoachFallback(params: {
  userName: string;
  userRole: string;
  userGoal: string;
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsGoal: number;
  topCategory: [string, number] | undefined;
  txCount: number;
}): CoachResponse {
  const {
    userName,
    userRole,
    userGoal,
    totalIncome,
    totalExpenses,
    netSavings,
    savingsGoal,
    topCategory,
    txCount,
  } = params;

  if (txCount === 0) {
    return {
      summary: `Salam ${userName}! Abhi aapka hisaab fresh hai — apni pehli entries add karein taake aapka ${userGoal} plan track ho sake.`,
      tips: [
        `Rozana choti expenses jaise chai ya ride foran voice se log karein taake mahine ke end par hisaab clear rahe.`,
        `As a ${userRole}, har income aane par kam az kam 15–20% pehle alag savings mein rakh dein.`,
        `Wallet tab par apna monthly spending limit set karein taake ${userGoal} ka target aasani se poora ho.`,
      ],
    };
  }

  const goalGap = Math.max(0, savingsGoal - Math.max(0, netSavings));
  const summary =
    savingsGoal > 0 && netSavings >= savingsGoal
      ? `Zabardast ${userName}! Aapka net balance ${formatPkrCompact(netSavings)} aapke ${formatPkrCompact(savingsGoal)} savings goal se aage nikal gaya hai.`
      : savingsGoal > 0
        ? `${userName}, aapki income ${formatPkrCompact(totalIncome)} aur kharch ${formatPkrCompact(totalExpenses)} hai — savings goal ke liye ${formatPkrCompact(goalGap)} mazeed chahiye.`
        : `${userName}, abhi tak total income ${formatPkrCompact(totalIncome)} aur kharch ${formatPkrCompact(totalExpenses)} record hui hai.`;

  const topCatTip = topCategory
    ? `Sabse zyada kharch ${topCategory[0]} (${formatPkrCompact(topCategory[1])}) par hua hai — is mein 10–15% cut kar ke savings barhayein.`
    : `Har week ke end par Analytics tab check karein taake unnecessary expenses time par pakray ja sakein.`;

  const roleTip =
    userRole === "Student"
      ? `Transport aur bahar ke khane ka weekly allowance fix karein taake pocket money mahine ke aakhir tak chale.`
      : userRole === "Freelancer"
        ? `Freelance payments irregular hoti hain, is liye har payout ka 20% emergency fund mein reserve karein.`
        : `Fixed bills aur groceries ko month ke start mein separate kar ke baaqi budget se daily pace control karein.`;

  const thirdTip =
    netSavings < 0
      ? `Abhi kharch income se ${formatPkrCompact(Math.abs(netSavings))} zyada hai — aglay 7 din sirf zaroori cheezon par spend karein.`
      : `Rozana ke chote expenses track karte rahein taake aapka "${userGoal}" goal steady pace par rahe.`;

  return {
    summary,
    tips: [topCatTip, roleTip, thirdTip],
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 },
    );
  }

  const rawTransactions = (body as { transactions?: unknown }).transactions;
  const rawSavingsGoal = (body as { savingsGoal?: unknown }).savingsGoal;
  const rawName = (body as { name?: unknown }).name;
  const rawAge = (body as { age?: unknown }).age;
  const rawRole = (body as { role?: unknown }).role;
  const rawGoal = (body as { goal?: unknown }).goal;

  const userName =
    typeof rawName === "string" && rawName.trim() ? rawName.trim() : "Friend";
  const userAge =
    typeof rawAge === "number" && Number.isFinite(rawAge) && rawAge > 0
      ? Math.round(rawAge)
      : null;
  const userRole =
    typeof rawRole === "string" && rawRole.trim() ? rawRole.trim() : "General";
  const userGoal =
    typeof rawGoal === "string" && rawGoal.trim()
      ? rawGoal.trim()
      : "Track Daily Expenses";

  if (!Array.isArray(rawTransactions)) {
    return NextResponse.json(
      { error: 'Field "transactions" must be an array.' },
      { status: 400 },
    );
  }

  const transactions = rawTransactions.filter(isValidTransaction).slice(0, 60);

  const savingsGoal =
    typeof rawSavingsGoal === "number" &&
    Number.isFinite(rawSavingsGoal) &&
    rawSavingsGoal >= 0
      ? Math.round(rawSavingsGoal)
      : 0;

  let totalIncome = 0;
  let totalExpenses = 0;
  const categoryTotals = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === "income") {
      totalIncome += tx.amount;
    } else {
      totalExpenses += tx.amount;
      categoryTotals.set(
        tx.category,
        (categoryTotals.get(tx.category) ?? 0) + tx.amount,
      );
    }
  }

  const netSavings = totalIncome - totalExpenses;
  const sortedCategories = Array.from(categoryTotals.entries()).sort(
    (a, b) => b[1] - a[1],
  );
  const categorySummary = sortedCategories
    .map(([cat, amt]) => `${cat}: Rs. ${Math.round(amt)}`)
    .join(", ");

  const recentList = transactions
    .slice(0, 15)
    .map(
      (tx) =>
        `- [${tx.type.toUpperCase()}] Rs. ${Math.round(tx.amount)} (${tx.category}): ${tx.description}`,
    )
    .join("\n");

  const prompt = `User Profile:
- Name: ${userName}
- Age: ${userAge !== null ? userAge : "Not specified"}
- Role: ${userRole}
- Primary Financial Goal: ${userGoal}

User Financial Snapshot (PKR):
- Monthly Savings Goal: Rs. ${savingsGoal}
- Total Income: Rs. ${Math.round(totalIncome)}
- Total Expenses: Rs. ${Math.round(totalExpenses)}
- Current Net Balance / Savings: Rs. ${Math.round(netSavings)}
- Expense Breakdown by Category: ${categorySummary || "None yet"}
- Total Entries: ${transactions.length}

Recent Transactions:
${recentList || "No transactions recorded yet."}`;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey && apiKey !== "YOUR_KEY_HERE") {
    const client = new GoogleGenAI({ apiKey });

    for (const model of GEMINI_MODELS) {
      try {
        const interaction = await client.interactions.create(
          {
            model,
            system_instruction: SYSTEM_INSTRUCTION,
            input: prompt,
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: COACH_RESPONSE_SCHEMA,
            },
          },
          {
            timeout_ms: MODEL_TIMEOUT_MS,
            retries: { strategy: "none" },
          },
        );

        if (interaction.errors && interaction.errors.length > 0) {
          console.warn(
            `Gemini interaction errors on ${model} in /api/coach:`,
            interaction.errors,
          );
          continue;
        }

        const outputText = interaction.output_text?.trim();
        if (!outputText) {
          console.warn(`Empty output from ${model} in /api/coach`);
          continue;
        }

        const parsed: unknown = JSON.parse(outputText);
        if (!isValidCoachResponse(parsed)) {
          console.warn(
            `Gemini coach response failed schema validation on ${model}:`,
            parsed,
          );
          continue;
        }

        return NextResponse.json(
          {
            summary: parsed.summary.trim(),
            tips: parsed.tips.map((tip) => tip.trim()),
          },
          { status: 200 },
        );
      } catch (error) {
        console.warn(
          `Model ${model} failed in /api/coach (${extractErrorMessage(error)}); trying next fallback.`,
        );
      }
    }
  } else {
    console.warn("GEMINI_API_KEY is missing in /api/coach; using local fallback.");
  }

  return NextResponse.json(
    buildLocalCoachFallback({
      userName,
      userRole,
      userGoal,
      totalIncome,
      totalExpenses,
      netSavings,
      savingsGoal,
      topCategory: sortedCategories[0],
      txCount: transactions.length,
    }),
    { status: 200 },
  );
}

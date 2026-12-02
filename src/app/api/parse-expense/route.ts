import dns from "node:dns";
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

dns.setDefaultResultOrder("ipv4first");

export const maxDuration = 30;

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"] as const;
const MODEL_TIMEOUT_MS = 8000;

const ALLOWED_TYPES = ["expense", "income"] as const;
const ALLOWED_CATEGORIES = [
  "Food",
  "Transport",
  "Bills",
  "Shopping",
  "Education",
  "Health",
  "Entertainment",
  "Freelance/Income",
  "Other",
] as const;

type TransactionType = (typeof ALLOWED_TYPES)[number];
type TransactionCategory = (typeof ALLOWED_CATEGORIES)[number];

interface ParsedTransactionItem {
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  description: string;
}

interface ParseExpenseResult {
  transactions: ParsedTransactionItem[];
  reply: string;
}

const EXPENSE_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    transactions: {
      type: "array",
      minItems: 1,
      description:
        "All transactions extracted from the user's command (one or multiple).",
      items: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: [...ALLOWED_TYPES],
            description: 'Whether the transaction is an "expense" or "income".',
          },
          amount: {
            type: "number",
            description: "Numeric transaction amount in PKR (Pakistani Rupees).",
          },
          category: {
            type: "string",
            enum: [...ALLOWED_CATEGORIES],
            description: "Best-fitting category from the allowed list.",
          },
          description: {
            type: "string",
            description: "Short, clean summary of this transaction.",
          },
        },
        required: ["type", "amount", "category", "description"],
        additionalProperties: false,
      },
    },
    reply: {
      type: "string",
      description:
        'Short, friendly Roman Urdu confirmation message covering all added transactions (e.g., "Rs. 450 Food aur Rs. 300 Transport mein add ho gaye!").',
    },
  },
  required: ["transactions", "reply"],
  additionalProperties: false,
};

const SYSTEM_INSTRUCTION = `You are a Pakistani personal finance assistant ("Hisaab Bolo") that parses Urdu, Roman Urdu, English, and mixed voice commands into structured PKR transaction JSON.

A single command may contain ONE or MULTIPLE transactions (e.g., "Aaj 450 ki biryani khai aur 300 ka petrol dalwaya", or "5000 freelance se aaye aur 1200 bijli ka bill diya"). Extract EVERY distinct transaction into the "transactions" array.

Rules for each item in "transactions":
1. "type": "income" if the user received/earned money (e.g., salary, freelance, bonus, aaye, mile, kamaye, received), otherwise "expense".
2. "amount": positive number in PKR. Convert colloquial/spoken or Urdu/Roman Urdu numbers (e.g., "sau" = 100, "dhai sau" = 250, "hazaar"/"hazar"/"k" = 1000, "paanch hazar" = 5000). If no amount is identifiable for an item, set amount to 0.
3. "category": strictly one of: ${ALLOWED_CATEGORIES.join(", ")}.
   - "Food": meals, snacks, chai, groceries, restaurants.
   - "Transport": petrol, fuel, Uber/InDrive/Careem/Yango, bus, rickshaw, fare.
   - "Bills": electricity, gas, internet, mobile load/package, rent, utilities.
   - "Shopping": clothes, shoes, electronics, household items.
   - "Education": fees, books, courses, stationery.
   - "Health": doctor, medicine, pharmacy, lab tests.
   - "Entertainment": movies, games, outings, subscriptions.
   - "Freelance/Income": freelance payments, salary, client payouts, or other income.
   - "Other": when none of the above apply.
4. "description": concise, clean English or Roman Urdu summary (2-6 words, e.g., "Biryani lunch", "Petrol refill", "Freelance payment").

Rule for "reply":
- Write a short, friendly Roman Urdu confirmation summarizing all extracted transactions (e.g., "Rs. 450 Food mein add ho gaye!" for one item, or "2 entries add ho gayin: Rs. 450 Food aur Rs. 300 Transport!" for multiple items).`;

function isValidTransactionItem(value: unknown): value is ParsedTransactionItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    typeof record.type === "string" &&
    (ALLOWED_TYPES as readonly string[]).includes(record.type) &&
    typeof record.amount === "number" &&
    Number.isFinite(record.amount) &&
    typeof record.category === "string" &&
    (ALLOWED_CATEGORIES as readonly string[]).includes(record.category) &&
    typeof record.description === "string" &&
    record.description.trim().length > 0
  );
}

function isValidParseExpenseResult(value: unknown): value is ParseExpenseResult {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    Array.isArray(record.transactions) &&
    record.transactions.length > 0 &&
    record.transactions.every(isValidTransactionItem) &&
    typeof record.reply === "string" &&
    record.reply.trim().length > 0
  );
}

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

// ---------- Local Regex / Keyword Fallback Parser (Zero-Fail Safety Net) ----------

const URDU_DIGIT_MAP: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

const WORD_NUMBERS: Record<string, number> = {
  ek: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  three: 3,
  chaar: 4,
  char: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  che: 6,
  chay: 6,
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
  bees: 20,
  twenty: 20,
  pachaas: 50,
  pachas: 50,
  fifty: 50,
};

const INCOME_PATTERN =
  /\b(freelance|upwork|fiverr|client|salary|tankhwa|tankhwah|pocket\s*money|eidi|bonus|commission|profit|income|refund|cashback|received|earned|aaye|aye|aayi|mile|mili|mila|milay|kamaye|bheje)\b|تنخواہ|فری\s*لانس|آئے|ملے|ملا/i;

const CATEGORY_KEYWORDS: Array<{
  category: TransactionCategory;
  pattern: RegExp;
}> = [
  {
    category: "Food",
    pattern:
      /\b(food|biryani|chai|tea|coffee|juice|nashta|breakfast|lunch|dinner|khana|khai|khaya|piya|burger|pizza|roll|shawarma|samosa|roti|naan|sabzi|fruit|milk|doodh|grocery|groceries|ration|mithai|ice\s*cream|restaurant|cafe|hotel|lassi|karahi|nihari|snack|snacks)\b|بریانی|چائے|کھانا|جوس/i,
  },
  {
    category: "Transport",
    pattern:
      /\b(petrol|fuel|diesel|cng|ride|uber|indrive|careem|yango|bykea|bike|rickshaw|taxi|cab|bus|train|metro|orange\s*line|speedo|ticket|toll|parking|fare|safar|transport|commute)\b|پٹرول|کرایہ|ٹرین|بس/i,
  },
  {
    category: "Bills",
    pattern:
      /\b(bill|bills|bijli|electricity|lesco|kelectric|wapda|gas|sui|ssgc|sngpl|internet|wifi|ptcl|nayatel|stormfiber|mobile|load|easyload|package|recharge|sim|rent|water|paani|utility|utilities|kiraya)\b|بجلی|بل|گیس|انٹرنیٹ/i,
  },
  {
    category: "Shopping",
    pattern:
      /\b(shop|shopping|kapre|kapray|clothes|shirt|shoes|jootay|joota|bag|watch|phone|charger|gift|makeup|electronics|daraz|imtiaz|store|mart|market)\b|خریداری|کپڑے/i,
  },
  {
    category: "Education",
    pattern:
      /\b(education|fee|fees|tuition|school|college|university|uni|book|books|kitab|course|udemy|coursera|notebook|stationery|pen|exam|admission)\b|فیس|کتاب/i,
  },
  {
    category: "Health",
    pattern:
      /\b(health|doctor|clinic|hospital|medicine|medicines|dawa|dawai|dawaai|tablet|pharmacy|medical|lab|test|checkup|dentist)\b|ڈاکٹر|دوائی/i,
  },
  {
    category: "Entertainment",
    pattern:
      /\b(entertainment|movie|cinema|cinepax|netflix|spotify|game|games|gaming|outing|picnic|park|concert|subscription|youtube|fun)\b|فلم/i,
  },
];

const DESCRIPTION_STOP_WORDS = new Set([
  "aaj",
  "kal",
  "abhi",
  "maine",
  "main",
  "humne",
  "rs",
  "pkr",
  "rupees",
  "rupay",
  "ki",
  "ka",
  "ke",
  "ko",
  "se",
  "par",
  "pe",
  "mein",
  "me",
  "khai",
  "khaya",
  "piya",
  "diya",
  "diye",
  "liya",
  "liye",
  "kar",
  "karwaya",
  "dalwaya",
  "aaye",
  "aye",
  "aayi",
  "mile",
  "mili",
  "mila",
  "milay",
  "kamaye",
  "bheje",
  "k",
  "hazar",
  "hazaar",
  "thousand",
  "sau",
  "hundred",
  "lakh",
  "lac",
  "dhai",
  "derh",
  "dedh",
  "for",
  "spent",
  "paid",
  "received",
  "earned",
  "on",
  "of",
  "the",
  "a",
  "an",
  "in",
  "to",
  "and",
  "aur",
]);

function normalizeUrduNumerals(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => URDU_DIGIT_MAP[d] ?? d)
    .replace(/(\d),(\d)/g, "$1$2");
}

function extractAmountFromClause(clause: string): number {
  const normalized = normalizeUrduNumerals(clause).toLowerCase();

  const digitMatch = normalized.match(
    /(?:\b(?:rs\.?|pkr)\s*)?(\d+(?:\.\d+)?)\s*(k|hazar|hazaar|thousand|sau|lakh|lac)?\b/i,
  );
  if (digitMatch) {
    const base = Number(digitMatch[1]);
    if (Number.isFinite(base) && base > 0) {
      const unit = (digitMatch[2] ?? "").toLowerCase();
      const multiplier =
        unit === "k" ||
        unit === "hazar" ||
        unit === "hazaar" ||
        unit === "thousand"
          ? 1000
          : unit === "sau"
            ? 100
            : unit === "lakh" || unit === "lac"
              ? 100_000
              : 1;
      return Math.round(base * multiplier);
    }
  }

  if (/\bdhai\s+(?:hazar|hazaar|thousand)\b/i.test(normalized)) return 2500;
  if (/\b(?:derh|dedh)\s+(?:hazar|hazaar|thousand)\b/i.test(normalized))
    return 1500;
  if (/\bdhai\s+sau\b/i.test(normalized)) return 250;
  if (/\b(?:derh|dedh)\s+sau\b/i.test(normalized)) return 150;

  const hazarWordMatch = normalized.match(
    /\b(ek|one|do|two|teen|three|chaar|char|four|paanch|panch|five|che|chay|six|saat|seven|aath|eight|nau|nine|das|ten|bees|twenty|pachaas|pachas|fifty)?\s*(?:hazar|hazaar|thousand)\b/i,
  );
  if (hazarWordMatch) {
    const mult = hazarWordMatch[1]
      ? (WORD_NUMBERS[hazarWordMatch[1].toLowerCase()] ?? 1)
      : 1;
    return mult * 1000;
  }

  const sauWordMatch = normalized.match(
    /\b(ek|one|do|two|teen|three|chaar|char|four|paanch|panch|five|che|chay|six|saat|seven|aath|eight|nau|nine)?\s*(?:sau|hundred)\b/i,
  );
  if (sauWordMatch) {
    const mult = sauWordMatch[1]
      ? (WORD_NUMBERS[sauWordMatch[1].toLowerCase()] ?? 1)
      : 1;
    return mult * 100;
  }

  const singleWordMatch = normalized.match(
    /\b(pachaas|pachas|fifty|bees|twenty|das|ten)\b/i,
  );
  if (singleWordMatch) {
    return WORD_NUMBERS[singleWordMatch[1].toLowerCase()] ?? 0;
  }

  return 0;
}

function detectCategory(
  clause: string,
  type: TransactionType,
): TransactionCategory {
  if (type === "income") return "Freelance/Income";
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.pattern.test(clause)) {
      return rule.category;
    }
  }
  return "Other";
}

function buildDescription(
  clause: string,
  category: TransactionCategory,
  type: TransactionType,
): string {
  const words = normalizeUrduNumerals(clause)
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((token) => {
      if (!token) return false;
      if (/^\d+(?:\.\d+)?k?$/i.test(token)) return false;
      return !DESCRIPTION_STOP_WORDS.has(token.toLowerCase());
    })
    .slice(0, 4);

  if (words.length === 0) {
    return type === "income" ? "Income received" : `${category} expense`;
  }

  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function parseExpensesLocally(rawInput: string): ParseExpenseResult | null {
  const rawSegments = rawInput
    .split(/\s*(?:,|;|\+|&|\baur\b|\band\b|اور)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const clauses: string[] = [];
  for (const segment of rawSegments) {
    const amt = extractAmountFromClause(segment);
    if (amt > 0 || clauses.length === 0) {
      clauses.push(segment);
    } else {
      clauses[clauses.length - 1] = `${clauses[clauses.length - 1]} ${segment}`;
    }
  }

  const transactions: ParsedTransactionItem[] = [];
  for (const clause of clauses) {
    const amount = extractAmountFromClause(clause);
    if (amount <= 0) continue;

    const type: TransactionType = INCOME_PATTERN.test(clause)
      ? "income"
      : "expense";
    const category = detectCategory(clause, type);
    const description = buildDescription(clause, category, type);

    transactions.push({
      type,
      amount,
      category,
      description,
    });
  }

  if (transactions.length === 0) {
    return null;
  }

  const reply =
    transactions.length === 1
      ? `Rs. ${transactions[0].amount.toLocaleString("en-PK")} ${transactions[0].category} mein add ho gaye!`
      : `${transactions.length} entries add ho gayin: ${transactions
          .map(
            (tx) =>
              `Rs. ${tx.amount.toLocaleString("en-PK")} ${tx.category}`,
          )
          .join(", ")}!`;

  return { transactions, reply };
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

  const rawText = (body as { text?: unknown }).text;
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return NextResponse.json(
      { error: 'Field "text" is required and must be a non-empty string.' },
      { status: 400 },
    );
  }

  const text = rawText.trim();
  if (text.length > 1000) {
    return NextResponse.json(
      { error: 'Field "text" must be 1000 characters or fewer.' },
      { status: 400 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey && apiKey !== "YOUR_KEY_HERE") {
    const client = new GoogleGenAI({ apiKey });

    for (const model of GEMINI_MODELS) {
      try {
        const interaction = await client.interactions.create(
          {
            model,
            system_instruction: SYSTEM_INSTRUCTION,
            input: text,
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: EXPENSE_RESPONSE_SCHEMA,
            },
          },
          {
            timeout_ms: MODEL_TIMEOUT_MS,
            retries: { strategy: "none" },
          },
        );

        if (interaction.errors && interaction.errors.length > 0) {
          console.warn(
            `Gemini interaction errors on ${model}:`,
            interaction.errors,
          );
          continue;
        }

        const outputText = interaction.output_text?.trim();
        if (!outputText) {
          console.warn(`Empty output from ${model} in /api/parse-expense`);
          continue;
        }

        const parsed: unknown = JSON.parse(outputText);
        if (!isValidParseExpenseResult(parsed)) {
          console.warn(
            `Invalid schema from ${model} in /api/parse-expense:`,
            parsed,
          );
          continue;
        }

        const validTransactions = parsed.transactions
          .filter((tx) => tx.amount > 0)
          .map((tx) => ({
            type: tx.type,
            amount: tx.amount,
            category: tx.category,
            description: tx.description.trim(),
          }));

        if (validTransactions.length > 0) {
          const result: ParseExpenseResult = {
            transactions: validTransactions,
            reply: parsed.reply.trim(),
          };
          return NextResponse.json(result, { status: 200 });
        }
      } catch (error) {
        console.warn(
          `Model ${model} failed in /api/parse-expense (${extractErrorMessage(error)}); trying next fallback.`,
        );
      }
    }
  } else {
    console.warn(
      "GEMINI_API_KEY is missing in /api/parse-expense; using local fallback parser.",
    );
  }

  const localFallback = parseExpensesLocally(text);
  if (localFallback) {
    return NextResponse.json(localFallback, { status: 200 });
  }

  return NextResponse.json(
    {
      error:
        "Could not detect a valid PKR amount in your command. Please include an amount.",
    },
    { status: 422 },
  );
}

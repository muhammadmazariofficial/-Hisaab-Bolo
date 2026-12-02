"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
  type TouchEvent,
} from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Moon,
  PieChart as PieChartIcon,
  Plus,
  Send,
  Sun,
  Table,
  Target,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildAnalyticsSummary,
  buildLast7DaysSummary,
  buildThisMonthSnapshot,
  buildTodaySummary,
  computeSpendingLimitSummary,
  createDemoTransactions,
  downloadCsvReport,
  downloadExcelReport,
  EMPTY_TRANSACTIONS,
  FINANCIAL_GOALS,
  formatCompactPKR,
  formatDateLabel,
  formatPKR,
  GOAL_PRESETS,
  LIMIT_PRESETS,
  profileStore,
  SAMPLE_COMMANDS,
  savingsGoalStore,
  spendingLimitStore,
  themeStore,
  transactionsStore,
  tutorialStore,
  USER_ROLES,
  type ActiveTab,
  type AnalyticsTimeframe,
  type CategorySlice,
  type ExportFormat,
  type FinancialGoal,
  type Transaction,
  type TransactionCategory,
  type TransactionType,
  type UserRole,
} from "@/lib/hisaab-utils";
import {
  CategoryBadge,
  HisaabBoloLogo,
} from "@/components/BrandIcons";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { PrintableReport } from "@/components/PrintableReport";
import { TutorialOverlay } from "@/components/TutorialOverlay";

interface ParsedTransactionItem {
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  description: string;
}

interface ParseExpenseResponse {
  transcript?: string;
  transactions: ParsedTransactionItem[];
  reply: string;
  error?: string;
}

type ParseCommandPayload =
  | { text: string }
  | { audioBase64: string; mimeType: string };

interface CoachAdvice {
  summary: string;
  tips: string[];
  error?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const REQUEST_TIMEOUT_MS = 45_000;

function AppLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#0C0D10]">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#111215] text-[#F4F5F7] sm:border-x sm:border-[#272930]">
        <header className="flex items-center justify-between border-b border-[#272930]/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 animate-pulse rounded-[10px] bg-[#1B1C20]" />
            <div className="space-y-1.5">
              <div className="h-2.5 w-16 animate-pulse rounded bg-[#1B1C20]" />
              <div className="h-4 w-28 animate-pulse rounded bg-[#272930]" />
            </div>
          </div>
          <div className="h-9 w-9 animate-pulse rounded-full bg-[#1B1C20]" />
        </header>

        <main className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-28">
          <div className="h-[158px] animate-pulse rounded-[24px] border border-[#272930] bg-[#1B1C20] p-5">
            <div className="h-3 w-20 rounded bg-[#272930]" />
            <div className="mt-3 h-8 w-44 rounded-lg bg-[#272930]" />
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#272930] pt-3.5">
              <div className="h-8 rounded bg-[#272930]/70" />
              <div className="h-8 rounded bg-[#272930]/70" />
            </div>
          </div>

          <div className="h-[116px] animate-pulse rounded-[20px] border border-[#272930] bg-[#1B1C20] p-4">
            <div className="flex justify-between">
              <div className="h-3 w-32 rounded bg-[#272930]" />
              <div className="h-4 w-16 rounded-full bg-[#272930]" />
            </div>
            <div className="mt-4 h-5 w-40 rounded bg-[#272930]" />
            <div className="mt-3 h-2.5 w-full rounded-full bg-[#272930]" />
          </div>

          <div className="rounded-[20px] border border-[#272930] bg-[#1B1C20] p-4">
            <div className="space-y-3.5">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-full bg-[#272930]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 animate-pulse rounded bg-[#272930]" />
                      <div className="h-2.5 w-24 animate-pulse rounded bg-[#272930]/70" />
                    </div>
                  </div>
                  <div className="h-4 w-16 animate-pulse rounded bg-[#272930]" />
                </div>
              ))}
            </div>
          </div>
        </main>

        <div className="sticky bottom-0 border-t border-[#272930]/90 bg-[#111215]/90 px-4 py-3">
          <div className="grid grid-cols-5 items-center gap-2">
            <div className="mx-auto h-6 w-10 animate-pulse rounded bg-[#1B1C20]" />
            <div className="mx-auto h-6 w-10 animate-pulse rounded bg-[#1B1C20]" />
            <div className="mx-auto h-12 w-12 animate-pulse rounded-full bg-[#272930]" />
            <div className="mx-auto h-6 w-10 animate-pulse rounded bg-[#1B1C20]" />
            <div className="mx-auto h-6 w-10 animate-pulse rounded bg-[#1B1C20]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithSpeechRecognition;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function isIOSDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isClassicIOS = /iPad|iPhone|iPod/i.test(ua);
  const isIPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

function isAudioRecordingSupported(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  return Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function" &&
      typeof MediaRecorder !== "undefined",
  );
}

function pickSupportedAudioMimeType(): string {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return isIOSDevice() ? "audio/mp4" : "audio/webm";
  }
  const candidates = isIOSDevice()
    ? ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"]
    : [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read recorded audio."));
        return;
      }
      const commaIdx = reader.result.indexOf(",");
      resolve(
        commaIdx !== -1 ? reader.result.slice(commaIdx + 1) : reader.result,
      );
    };
    reader.onerror = () => {
      reject(new Error("Failed to encode recorded audio."));
    };
    reader.readAsDataURL(blob);
  });
}

function AnimatedPKR({ value }: { value: number }) {
  const motionVal = useMotionValue(value);
  const formatted = useTransform(motionVal, (latest) => formatPKR(latest));

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 0.55,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [motionVal, value]);

  return <motion.span>{formatted}</motion.span>;
}

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  ariaLabel: string;
  closeAriaLabel: string;
  isDark: boolean;
  children: ReactNode;
}

function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  ariaLabel,
  closeAriaLabel,
  isDark,
  children,
}: BottomSheetProps) {
  const primaryText = isDark ? "text-[#F4F5F7]" : "text-[#1D1D1F]";
  const secondaryText = isDark ? "text-[#8E929B]" : "text-[#86868B]";

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] items-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className={`relative z-10 max-h-[86vh] w-full overflow-y-auto rounded-t-[28px] border-t px-5 pt-3 pb-7 ${
              isDark
                ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7]"
                : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
            }`}
          >
            <div
              className={`mx-auto mb-3 h-1 w-10 rounded-full ${
                isDark ? "bg-[#272930]" : "bg-[#E5E5EA]"
              }`}
            />

            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className={`font-display text-[17px] font-bold ${primaryText}`}>
                  {title}
                </h2>
                {subtitle && (
                  <p className={`text-[12px] tabular-nums ${secondaryText}`}>
                    {subtitle}
                  </p>
                )}
              </div>

              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label={closeAriaLabel}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${
                  isDark
                    ? "bg-[#272930] text-[#8E929B]"
                    : "bg-[#F5F5F7] text-[#86868B]"
                }`}
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </motion.button>
            </div>

            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ---------- Segmented Category Bar ----------

function SegmentedCategoryBar({
  slices,
  isDark,
}: {
  slices: CategorySlice[];
  isDark: boolean;
}) {
  if (slices.length === 0) {
    return (
      <div
        className={`h-2.5 w-full rounded-full ${
          isDark ? "bg-[#272930]" : "bg-[#E5E5EA]"
        }`}
      />
    );
  }

  return (
    <div
      className={`flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full ${
        isDark ? "bg-[#272930]" : "bg-[#E5E5EA]"
      }`}
    >
      {slices.map((slice) => (
        <div
          key={slice.name}
          title={`${slice.name}: ${formatPKR(slice.value)} (${slice.percent}%)`}
          style={{
            width: `${Math.max(slice.percent, 3)}%`,
            backgroundColor: slice.fill,
          }}
          className="h-full first:rounded-l-full last:rounded-r-full"
        />
      ))}
    </div>
  );
}

// ---------- Swipeable Transaction Row ----------

interface TransactionRowProps {
  tx: Transaction;
  isDark: boolean;
  index?: number;
  onDelete: (id: string) => void;
}

function TransactionRow({
  tx,
  isDark,
  index = 0,
  onDelete,
}: TransactionRowProps) {
  const [offsetX, setOffsetX] = useState(0);
  const startXRef = useRef<number | null>(null);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    startXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (startXRef.current === null) return;
    const currentX = e.touches[0]?.clientX ?? startXRef.current;
    const delta = currentX - startXRef.current;
    if (delta < 0) {
      setOffsetX(Math.max(-76, delta));
    } else {
      setOffsetX(0);
    }
  };

  const handleTouchEnd = () => {
    if (offsetX <= -48) {
      setOffsetX(-72);
    } else {
      setOffsetX(0);
    }
    startXRef.current = null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.22,
        delay: Math.min(index * 0.035, 0.24),
        ease: "easeOut",
      }}
      className="relative overflow-hidden"
    >
      <div className="absolute inset-y-0 right-0 flex w-[72px] items-center justify-center bg-[#EF4444]">
        <button
          type="button"
          onClick={() => onDelete(tx.id)}
          aria-label={`Confirm delete ${tx.description}`}
          className="flex h-full w-full items-center justify-center text-xs font-medium text-white"
        >
          Delete
        </button>
      </div>

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ transform: `translateX(${offsetX}px)` }}
        className={`relative flex items-center justify-between gap-3 px-4 py-3.5 transition-transform duration-150 ${
          isDark ? "bg-[#1B1C20]" : "bg-[#FFFFFF]"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <CategoryBadge category={tx.category} />

          <div className="min-w-0 flex-1">
            <p
              className={`truncate text-[14px] font-medium leading-snug ${
                isDark ? "text-[#F4F5F7]" : "text-[#1D1D1F]"
              }`}
            >
              {tx.description}
            </p>
            <p
              className={`mt-0.5 truncate text-[12px] ${
                isDark ? "text-[#8E929B]" : "text-[#86868B]"
              }`}
            >
              {tx.category} · {formatDateLabel(tx.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`font-display text-[14px] font-bold tabular-nums ${
              tx.type === "income"
                ? isDark
                  ? "text-[#10B981]"
                  : "text-[#059669]"
                : isDark
                  ? "text-[#F4F5F7]"
                  : "text-[#1D1D1F]"
            }`}
          >
            {tx.type === "income" ? "+" : "-"}
            {formatPKR(tx.amount)}
          </span>

          <motion.button
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={() => onDelete(tx.id)}
            aria-label={`Delete ${tx.description}`}
            className={`rounded-full p-1.5 transition-colors ${
              isDark
                ? "text-[#8E929B] hover:bg-[#272930] hover:text-[#F43F5E]"
                : "text-[#86868B] hover:bg-[#F5F5F7] hover:text-[#DC2626]"
            }`}
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

// ---------- Main Page Component ----------

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      setCurrentDate(new Date());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const isClient = mounted;

  const transactions = useSyncExternalStore(
    transactionsStore.subscribe,
    transactionsStore.getSnapshot,
    () => EMPTY_TRANSACTIONS,
  );

  const theme = useSyncExternalStore(
    themeStore.subscribe,
    themeStore.getSnapshot,
    () => "dark",
  );

  const savingsGoal = useSyncExternalStore(
    savingsGoalStore.subscribe,
    savingsGoalStore.getSnapshot,
    () => 0,
  );

  const spendingLimit = useSyncExternalStore(
    spendingLimitStore.subscribe,
    spendingLimitStore.getSnapshot,
    () => 50_000,
  );

  const profile = useSyncExternalStore(
    profileStore.subscribe,
    profileStore.getSnapshot,
    () => null,
  );

  const tutorialCompleted = useSyncExternalStore(
    tutorialStore.subscribe,
    tutorialStore.getSnapshot,
    () => true,
  );

  const isDark = theme === "dark";

  const [activeTab, setActiveTab] = useState<ActiveTab>("wallet");
  const [analyticsTimeframe, setAnalyticsTimeframe] =
    useState<AnalyticsTimeframe>("month");
  const [speechLang, setSpeechLang] = useState<"ur-PK" | "en-PK">("ur-PK");
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");

  // Profile & Settings Bottom Sheet State
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileAge, setProfileAge] = useState("");
  const [profileRole, setProfileRole] = useState<UserRole>("Freelancer");
  const [profileGoal, setProfileGoal] = useState<FinancialGoal>(
    "Track Daily Expenses",
  );
  const [profileLimitInput, setProfileLimitInput] = useState("");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Analytics Donut interactive active slice
  const [activeSliceIndex, setActiveSliceIndex] = useState<number | null>(null);

  // Monthly Spending Limit edit state
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState("");

  // Voice / Text Bottom Sheet State
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [recordingMode, setRecordingMode] = useState<
    "none" | "speech" | "audio"
  >("none");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingSource, setSubmittingSource] = useState<
    "none" | "text" | "audio"
  >("none");
  const [sheetError, setSheetError] = useState<string | null>(null);

  // Export Report Modal State
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("pdf");

  // Analytics Drill-Down Modal State
  const [drillDownKind, setDrillDownKind] = useState<
    "biggestDay" | "totalIncome" | "last7Days" | "today" | null
  >(null);

  // Global Toast Banner
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    message: string;
    detail?: string;
  } | null>(null);

  // Coach & Savings Goal State
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("");
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const [coachAdvice, setCoachAdvice] = useState<CoachAdvice | null>(null);
  const [coachError, setCoachError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptRef = useRef("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCancelledRef = useRef(false);

  const speechSupported = isClient && getSpeechRecognitionConstructor() !== null;
  const audioSupported = isClient && isAudioRecordingSupported();
  const voiceSupported = speechSupported || audioSupported;

  const stopMediaTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!toast || toast.kind !== "success") return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      audioCancelledRef.current = true;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      stopMediaTracks();
    };
  }, [stopMediaTracks]);

  const toggleTheme = () => {
    themeStore.write(isDark ? "light" : "dark");
  };

  const submitParseRequest = useCallback(
    async (payload: ParseCommandPayload) => {
      if ("text" in payload && !payload.text.trim()) return;
      if ("audioBase64" in payload && !payload.audioBase64.trim()) return;

      setIsSubmitting(true);
      setSubmittingSource("audioBase64" in payload ? "audio" : "text");
      setSheetError(null);
      setToast(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => {
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        const response = await fetch("/api/parse-expense", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            "text" in payload ? { text: payload.text.trim() } : payload,
          ),
          signal: controller.signal,
        });

        let data: Partial<ParseExpenseResponse> | null = null;
        try {
          data = (await response.json()) as Partial<ParseExpenseResponse>;
        } catch {
          data = null;
        }

        const serverTranscript =
          typeof data?.transcript === "string" && data.transcript.trim()
            ? data.transcript.trim()
            : undefined;

        if (serverTranscript) {
          setLiveTranscript(serverTranscript);
          setInputText(serverTranscript);
        }

        if (!response.ok) {
          setSheetError(
            data?.reply ||
              data?.error ||
              `Request failed (HTTP ${response.status}). Dobara koshish karein.`,
          );
          return;
        }

        const items = data?.transactions;
        const reply = data?.reply;

        const isValidItem = (item: unknown): item is ParsedTransactionItem =>
          typeof item === "object" &&
          item !== null &&
          ((item as ParsedTransactionItem).type === "expense" ||
            (item as ParsedTransactionItem).type === "income") &&
          typeof (item as ParsedTransactionItem).amount === "number" &&
          Number.isFinite((item as ParsedTransactionItem).amount) &&
          typeof (item as ParsedTransactionItem).category === "string" &&
          typeof (item as ParsedTransactionItem).description === "string";

        if (
          !Array.isArray(items) ||
          items.length === 0 ||
          !items.every(isValidItem) ||
          typeof reply !== "string"
        ) {
          setSheetError("Server se ghalat format mila. Dobara try karein.");
          return;
        }

        const nowIso = new Date().toISOString();
        const newTransactions: Transaction[] = items.map((item, index) => ({
          id:
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
              ? crypto.randomUUID()
              : `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
          type: item.type,
          amount: item.amount,
          category: item.category,
          description: item.description,
          reply,
          createdAt: nowIso,
        }));

        const updated = [...newTransactions, ...transactionsStore.getSnapshot()];
        transactionsStore.write(updated);

        const summaryDetail =
          newTransactions.length === 1
            ? `${newTransactions[0].description} · ${formatPKR(newTransactions[0].amount)}`
            : `${newTransactions.length} entries added · ${newTransactions
                .map((tx) => `${tx.description} (${formatPKR(tx.amount)})`)
                .join(", ")}`;

        setInputText("");
        setLiveTranscript("");
        setSheetError(null);
        setIsSheetOpen(false);
        setToast({
          kind: "success",
          message: reply,
          detail: serverTranscript
            ? `"${serverTranscript}" · ${summaryDetail}`
            : summaryDetail,
        });
      } catch (error) {
        const isTimeout =
          (error instanceof DOMException && error.name === "AbortError") ||
          (error instanceof Error && error.name === "AbortError");

        setSheetError(
          isTimeout
            ? "Request timed out after 45 seconds. Please check your connection or GEMINI_API_KEY and try again."
            : error instanceof Error && error.message
              ? `Network error: ${error.message}`
              : "Network error — server se rabta nahi ho saka.",
        );
      } finally {
        window.clearTimeout(timeoutId);
        setIsSubmitting(false);
        setSubmittingSource("none");
      }
    },
    [],
  );

  const submitCommand = useCallback(
    async (rawCommand: string) => {
      const text = rawCommand.trim();
      if (!text) return;
      await submitParseRequest({ text });
    },
    [submitParseRequest],
  );

  const startAudioRecording = useCallback(async () => {
    if (isSubmitting) return;
    if (!isAudioRecordingSupported()) {
      setSheetError(
        "Audio recording browser mein support nahi hai. Neeche type karein.",
      );
      return;
    }

    setSheetError(null);
    setLiveTranscript("");
    audioCancelledRef.current = false;
    audioChunksRef.current = [];
    stopMediaTracks();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const selectedMime = pickSupportedAudioMimeType();
      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stopMediaTracks();
        mediaRecorderRef.current = null;
        setIsListening(false);
        setRecordingMode("none");
        setSheetError("Audio recording fail ho gayi. Dobara koshish karein.");
      };

      recorder.onstop = () => {
        stopMediaTracks();
        mediaRecorderRef.current = null;
        setIsListening(false);
        setRecordingMode("none");

        if (audioCancelledRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        if (chunks.length === 0) {
          setSheetError("Koi audio record nahi hui. Dubara tap kar ke bolein.");
          return;
        }

        const rawMime =
          recorder.mimeType ||
          selectedMime ||
          (isIOSDevice() ? "audio/mp4" : "audio/webm");
        const cleanMime =
          rawMime.split(";")[0]?.trim() ||
          (isIOSDevice() ? "audio/mp4" : "audio/webm");

        const audioBlob = new Blob(chunks, { type: cleanMime });
        if (audioBlob.size === 0) {
          setSheetError(
            "Audio capture khali rahi (0 bytes). Mic permission check kar ke dubara tap karein.",
          );
          return;
        }

        void blobToBase64(audioBlob)
          .then((audioBase64) =>
            submitParseRequest({ audioBase64, mimeType: cleanMime }),
          )
          .catch(() => {
            setSheetError(
              "Audio process karne mein masla aaya. Dubara try karein.",
            );
          });
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecordingMode("audio");
      setIsListening(true);
    } catch (error) {
      stopMediaTracks();
      setIsListening(false);
      setRecordingMode("none");

      const denied =
        error instanceof DOMException &&
        (error.name === "NotAllowedError" ||
          error.name === "PermissionDeniedError");
      setSheetError(
        denied
          ? "Microphone permission allow karein (Settings > Safari/Chrome > Microphone) ya neeche type karein."
          : "Microphone start nahi ho saka. Dubara koshish karein ya type karein.",
      );
    }
  }, [isSubmitting, stopMediaTracks, submitParseRequest]);

  const stopListening = useCallback(() => {
    if (
      recordingMode === "audio" &&
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      if (typeof mediaRecorderRef.current.requestData === "function") {
        try {
          mediaRecorderRef.current.requestData();
        } catch {
          // Ignore if recorder does not support requestData before stop
        }
      }
      mediaRecorderRef.current.stop();
      return;
    }
    recognitionRef.current?.stop();
  }, [recordingMode]);

  const startListening = useCallback(() => {
    if (isSubmitting) return;

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      void startAudioRecording();
      return;
    }

    recognitionRef.current?.abort();
    transcriptRef.current = "";
    setLiveTranscript("");
    setSheetError(null);

    const recognition = new RecognitionCtor();
    recognition.lang = speechLang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setRecordingMode("speech");
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const segments: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript?.trim();
        if (piece) segments.push(piece);
      }
      const combined = segments.join(" ").trim();
      transcriptRef.current = combined;
      setLiveTranscript(combined);
      setInputText(combined);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      setIsListening(false);
      setRecordingMode("none");
      if (event.error === "aborted") return;

      if (
        !transcriptRef.current.trim() &&
        (event.error === "not-allowed" ||
          event.error === "service-not-allowed" ||
          event.error === "audio-capture") &&
        isAudioRecordingSupported()
      ) {
        void startAudioRecording();
        return;
      }

      const msg =
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission band hai. Browser settings se allow karein ya neeche type karein."
          : event.error === "no-speech"
            ? "Koi awaaz sunai nahi di. Dubara mic daba kar bolein."
            : "Voice capture mein masla aaya. Dobara try karein ya type karein.";
      setSheetError(msg);
    };

    recognition.onend = () => {
      setIsListening(false);
      setRecordingMode("none");
      recognitionRef.current = null;
      const captured = transcriptRef.current.trim();
      transcriptRef.current = "";
      if (captured) {
        void submitCommand(captured);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setRecordingMode("none");
      if (isAudioRecordingSupported()) {
        void startAudioRecording();
      } else {
        setSheetError("Microphone start nahi ho saka. Dubara koshish karein.");
      }
    }
  }, [isSubmitting, speechLang, startAudioRecording, submitCommand]);

  const handleOpenSheet = () => {
    setSheetError(null);
    setIsSheetOpen(true);
  };

  const handleCloseSheet = () => {
    audioCancelledRef.current = true;
    transcriptRef.current = "";
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    stopMediaTracks();
    if (isListening) {
      recognitionRef.current?.abort();
    }
    setIsListening(false);
    setRecordingMode("none");
    setIsSheetOpen(false);
  };

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || !inputText.trim()) return;
    if (isListening) {
      transcriptRef.current = "";
      recognitionRef.current?.abort();
      setIsListening(false);
      setRecordingMode("none");
    }
    void submitCommand(inputText);
  };

  const handleDeleteTransaction = (id: string) => {
    const next = transactions.filter((tx) => tx.id !== id);
    transactionsStore.write(next);
  };

  const handleClearAll = () => {
    transactionsStore.write([]);
    setToast({
      kind: "success",
      message: "Saaray transactions clear ho gaye.",
    });
  };

  const handleSaveLimit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numeric = Number(limitInput.replace(/,/g, "").trim());
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    spendingLimitStore.write(numeric);
    setIsEditingLimit(false);
  };

  const handleSaveGoal = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numeric = Number(goalInput.replace(/,/g, "").trim());
    if (!Number.isFinite(numeric) || numeric < 0) return;
    savingsGoalStore.write(numeric);
    setIsEditingGoal(false);
  };

  const handleFetchCoachAdvice = async () => {
    if (isCoachLoading) return;
    setIsCoachLoading(true);
    setCoachError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactions: transactions.map((tx) => ({
            type: tx.type,
            amount: tx.amount,
            category: tx.category,
            description: tx.description,
            createdAt: tx.createdAt,
          })),
          savingsGoal,
          name: profile?.name,
          age: profile?.age,
          role: profile?.role,
          goal: profile?.goal,
        }),
        signal: controller.signal,
      });

      let data: Partial<CoachAdvice> | null = null;
      try {
        data = (await response.json()) as Partial<CoachAdvice>;
      } catch {
        data = null;
      }

      if (!response.ok) {
        setCoachError(
          data?.error ||
            `Coach request failed (HTTP ${response.status}). Dobara try karein.`,
        );
        return;
      }

      if (
        typeof data?.summary !== "string" ||
        !Array.isArray(data?.tips) ||
        data.tips.length === 0
      ) {
        setCoachError("Coach se ghalat format mila. Dobara try karein.");
        return;
      }

      setCoachAdvice({
        summary: data.summary,
        tips: data.tips,
      });
    } catch (error) {
      const isTimeout =
        (error instanceof DOMException && error.name === "AbortError") ||
        (error instanceof Error && error.name === "AbortError");
      setCoachError(
        isTimeout
          ? "Request timed out after 45 seconds. Please try again."
          : error instanceof Error && error.message
            ? `Network error: ${error.message}`
            : "Network error — Coach se rabta nahi ho saka.",
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsCoachLoading(false);
    }
  };

  // Derived financial data
  const { totalIncome, totalExpenses, totalBalance } = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const tx of transactions) {
      if (tx.type === "income") {
        income += tx.amount;
      } else {
        expenses += tx.amount;
      }
    }
    return {
      totalIncome: income,
      totalExpenses: expenses,
      totalBalance: income - expenses,
    };
  }, [transactions]);

  const limitSummary = useMemo(
    () =>
      currentDate
        ? computeSpendingLimitSummary(transactions, spendingLimit, currentDate)
        : {
            limit: Math.max(1, spendingLimit),
            spent: 0,
            remaining: Math.max(1, spendingLimit),
            usedPercent: 0,
            barWidthPercent: 0,
            monthElapsedPercent: 2,
            daysLeft: 0,
            dailyAllowance: 0,
            isOnPace: true,
            tone: "emerald" as const,
            note: "",
          },
    [transactions, spendingLimit, currentDate],
  );

  const filteredTransactions = useMemo(() => {
    if (filterType === "all") return transactions;
    return transactions.filter((tx) => tx.type === filterType);
  }, [transactions, filterType]);

  const analyticsSummary = useMemo(
    () =>
      currentDate
        ? buildAnalyticsSummary(transactions, analyticsTimeframe, currentDate)
        : {
            filteredTransactions: EMPTY_TRANSACTIONS,
            series: [],
            categoryBreakdown: [],
            totalIncome: 0,
            totalExpenses: 0,
            expenseCount: 0,
            categoryCount: 0,
            avgDailySpend: 0,
            biggestDay: null,
          },
    [transactions, analyticsTimeframe, currentDate],
  );

  const last7DaysSummary = useMemo(
    () =>
      currentDate
        ? buildLast7DaysSummary(transactions, currentDate)
        : {
            totalSpent: 0,
            bars: [],
            transactions: EMPTY_TRANSACTIONS,
          },
    [transactions, currentDate],
  );

  const todaySummary = useMemo(
    () =>
      currentDate
        ? buildTodaySummary(transactions, currentDate)
        : {
            totalSpent: 0,
            expenseCount: 0,
            topItems: EMPTY_TRANSACTIONS,
            allItems: EMPTY_TRANSACTIONS,
          },
    [transactions, currentDate],
  );

  const thisMonthSnapshot = useMemo(
    () =>
      currentDate
        ? buildThisMonthSnapshot(transactions, currentDate)
        : {
            dateRangeLabel: "",
            totalSpent: 0,
            expenseCount: 0,
            categoryBreakdown: [],
          },
    [transactions, currentDate],
  );

  const exportTransactions = useMemo(() => {
    if (activeTab === "analytics") {
      return analyticsSummary.filteredTransactions;
    }
    return filteredTransactions;
  }, [activeTab, analyticsSummary.filteredTransactions, filteredTransactions]);

  const exportPeriodLabel = useMemo(() => {
    if (activeTab === "analytics") {
      if (analyticsTimeframe === "week") return "Last 7 Days";
      if (analyticsTimeframe === "month") return thisMonthSnapshot.dateRangeLabel;
      if (analyticsTimeframe === "year") {
        return currentDate ? `Year ${currentDate.getFullYear()}` : "This Year";
      }
      return "All Time";
    }
    return filterType === "all"
      ? thisMonthSnapshot.dateRangeLabel
      : `${filterType === "income" ? "Income" : "Expenses"} · ${thisMonthSnapshot.dateRangeLabel}`;
  }, [
    activeTab,
    analyticsTimeframe,
    currentDate,
    filterType,
    thisMonthSnapshot.dateRangeLabel,
  ]);

  const handleRunExport = () => {
    if (exportFormat === "csv") {
      downloadCsvReport({
        transactions: exportTransactions,
        profile,
        reportPeriod: exportPeriodLabel,
        now: currentDate ?? undefined,
      });
      setIsExportOpen(false);
      setToast({
        kind: "success",
        message: `CSV report downloaded (${exportTransactions.length} entries).`,
      });
    } else if (exportFormat === "excel") {
      downloadExcelReport({
        transactions: exportTransactions,
        profile,
        reportPeriod: exportPeriodLabel,
        now: currentDate ?? undefined,
      });
      setIsExportOpen(false);
      setToast({
        kind: "success",
        message: `Excel report downloaded (${exportTransactions.length} entries).`,
      });
    } else {
      setIsExportOpen(false);
      window.setTimeout(() => {
        window.print();
      }, 120);
    }
  };

  // Savings goal progress
  const currentSavings = Math.max(0, totalBalance);
  const goalProgressPercent =
    savingsGoal > 0
      ? Math.min(100, Math.round((currentSavings / savingsGoal) * 100))
      : 0;
  const remainingToGoal = Math.max(0, savingsGoal - currentSavings);

  // Charcoal Dark & Crisp Light surface tokens
  const cardClass = isDark
    ? "bg-[#1B1C20] border border-[#272930]"
    : "bg-[#FFFFFF] border border-[#E5E5EA]";
  const primaryText = isDark ? "text-[#F4F5F7]" : "text-[#1D1D1F]";
  const secondaryText = isDark ? "text-[#8E929B]" : "text-[#86868B]";
  const dividerClass = isDark ? "divide-[#272930]" : "divide-[#E5E5EA]";

  const limitBarFill =
    limitSummary.tone === "emerald"
      ? "#10B981"
      : limitSummary.tone === "amber"
        ? "#F59E0B"
        : "#F43F5E";

  const max7DayAmount = Math.max(
    1,
    ...last7DaysSummary.bars.map((b) => b.amount),
  );

  const handleOpenProfile = () => {
    setProfileName(profile?.name ?? "");
    setProfileAge(profile?.age ? String(profile.age) : "");
    setProfileRole(profile?.role ?? "Freelancer");
    setProfileGoal(profile?.goal ?? "Track Daily Expenses");
    setProfileLimitInput(String(spendingLimit));
    setConfirmResetOpen(false);
    setIsProfileOpen(true);
  };

  const handleSaveProfile = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = profileName.trim();
    if (!trimmedName) return;
    const numericAge = Number(profileAge.trim());
    const validAge =
      profileAge.trim() &&
      Number.isFinite(numericAge) &&
      numericAge >= 10 &&
      numericAge <= 100
        ? Math.round(numericAge)
        : null;

    const numericLimit = Number(profileLimitInput.replace(/,/g, "").trim());
    if (Number.isFinite(numericLimit) && numericLimit >= 500) {
      spendingLimitStore.write(numericLimit);
    }

    profileStore.write({
      name: trimmedName,
      age: validAge,
      role: profileRole,
      goal: profileGoal,
      onboardingCompleted: true,
    });
    setIsProfileOpen(false);
    setToast({
      kind: "success",
      message: `Profile updated — Salam, ${trimmedName}!`,
    });
  };

  const handleResetApp = () => {
    setConfirmResetOpen(false);
    setIsProfileOpen(false);
    transactionsStore.write([]);
    savingsGoalStore.write(0);
    spendingLimitStore.write(50_000);
    tutorialStore.write(false);
    profileStore.write(null);
    setCoachAdvice(null);
    setCoachError(null);
    setActiveTab("wallet");
  };

  const handleReplayTutorial = () => {
    setIsProfileOpen(false);
    setActiveTab("wallet");
    tutorialStore.write(false);
  };

  const handleLoadDemoData = () => {
    const demoEntries = createDemoTransactions(currentDate ?? new Date());
    const existing = transactionsStore.getSnapshot();
    transactionsStore.write(
      existing.length === 0 ? demoEntries : [...demoEntries, ...existing],
    );
    if (savingsGoalStore.getSnapshot() === 0) {
      savingsGoalStore.write(25_000);
    }
    setCoachAdvice(null);
    setCoachError(null);
    setFilterType("all");
    setIsProfileOpen(false);
    setActiveTab("wallet");
    setToast({
      kind: "success",
      message: `Loaded ${demoEntries.length} sample Pakistani PKR entries across the last 7 days.`,
    });
  };

  const drillDownContent = useMemo(() => {
    if (!drillDownKind) return null;
    if (drillDownKind === "biggestDay") {
      const day = analyticsSummary.biggestDay;
      return {
        title: day ? `Biggest Day · ${day.label}` : "Biggest Day",
        subtitle: day
          ? `${formatPKR(day.amount)} across ${day.transactions.length} ${
              day.transactions.length === 1 ? "expense" : "expenses"
            }`
          : "No expenses in this timeframe",
        items: day?.transactions ?? [],
      };
    }
    if (drillDownKind === "totalIncome") {
      const incomeItems = analyticsSummary.filteredTransactions.filter(
        (tx) => tx.type === "income",
      );
      return {
        title: "Total Income",
        subtitle: `${formatPKR(analyticsSummary.totalIncome)} · ${incomeItems.length} ${
          incomeItems.length === 1 ? "entry" : "entries"
        }`,
        items: incomeItems,
      };
    }
    if (drillDownKind === "last7Days") {
      return {
        title: "Last 7 Days",
        subtitle: `${formatPKR(last7DaysSummary.totalSpent)} · ${
          last7DaysSummary.transactions.length
        } ${last7DaysSummary.transactions.length === 1 ? "expense" : "expenses"}`,
        items: last7DaysSummary.transactions,
      };
    }
    return {
      title: "Today's Spending",
      subtitle: `${formatPKR(todaySummary.totalSpent)} · ${
        todaySummary.expenseCount
      } ${todaySummary.expenseCount === 1 ? "expense" : "expenses"}`,
      items: todaySummary.allItems,
    };
  }, [
    drillDownKind,
    analyticsSummary.biggestDay,
    analyticsSummary.filteredTransactions,
    analyticsSummary.totalIncome,
    last7DaysSummary.totalSpent,
    last7DaysSummary.transactions,
    todaySummary.totalSpent,
    todaySummary.expenseCount,
    todaySummary.allItems,
  ]);

  // Client-only render gate so Date and localStorage are strictly client-side
  if (!mounted || !currentDate) {
    return <AppLoadingSkeleton />;
  }

  // First-visit Onboarding Gate (client-side after hydration)
  if (isClient && (!profile || !profile.onboardingCompleted)) {
    return (
      <OnboardingFlow
        isDark={isDark}
        initialProfile={profile}
        initialLimit={spendingLimit}
        onComplete={(completedProfile, limit) => {
          if (limit !== undefined) {
            spendingLimitStore.write(limit);
          }
          profileStore.write(completedProfile);
          setActiveTab("wallet");
        }}
        onSkip={() => {
          profileStore.write({
            name: profile?.name?.trim() || "Friend",
            age: profile?.age ?? null,
            role: profile?.role ?? "Freelancer",
            goal: profile?.goal ?? "Track Daily Expenses",
            onboardingCompleted: true,
          });
          setActiveTab("wallet");
        }}
      />
    );
  }

  const showTutorial =
    isClient &&
    Boolean(profile?.onboardingCompleted) &&
    !tutorialCompleted &&
    activeTab === "wallet" &&
    !isSheetOpen &&
    !isExportOpen &&
    !isProfileOpen &&
    !drillDownKind;

  return (
    <>
      {/* Interactive Mobile App Shell (Hidden when printing PDF) */}
      <div
        className={`min-h-screen transition-colors duration-200 print:hidden ${
          isDark ? "bg-[#0C0D10]" : "bg-[#E9E9EE]"
        }`}
      >
        <div
          className={`relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col transition-colors duration-200 ${
            isDark
              ? "bg-[#111215] text-[#F4F5F7] sm:border-x sm:border-[#272930]"
              : "bg-[#F5F5F7] text-[#1D1D1F] sm:border-x sm:border-[#E5E5EA]"
          }`}
        >
          {/* Decluttered Top Header */}
          <header
            className={`sticky top-0 z-20 flex items-center justify-between px-5 py-3.5 backdrop-blur-xl ${
              isDark
                ? "border-b border-[#272930]/90 bg-[#111215]/85"
                : "border-b border-[#E5E5EA]/90 bg-[#F5F5F7]/85"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <HisaabBoloLogo
                size={32}
                variant={isDark ? "dark" : "light"}
                className="shrink-0"
              />
              <div className="min-w-0">
                <p className={`text-[10.5px] font-medium leading-none ${secondaryText}`}>
                  HisaabBolo
                </p>
                <h1
                  className={`font-display mt-0.5 truncate text-[18px] font-bold tracking-tight ${primaryText}`}
                >
                  {profile?.name ? `Salam, ${profile.name}` : "Salam"}
                </h1>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={handleOpenProfile}
              aria-label="Open profile and settings"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isDark
                  ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7] hover:bg-[#272930]"
                  : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] hover:bg-[#F5F5F7]"
              }`}
            >
              {profile?.name ? (
                <span className="font-display text-[13px] font-bold uppercase">
                  {profile.name.slice(0, 1)}
                </span>
              ) : (
                <User className="h-4 w-4" strokeWidth={1.75} />
              )}
            </motion.button>
          </header>

          {/* Main Content */}
          <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-28">
            {/* Global Toast */}
            {toast && (
              <div
                role={toast.kind === "error" ? "alert" : "status"}
                className={`flex items-start justify-between gap-2.5 rounded-2xl border px-3.5 py-3 ${
                  toast.kind === "success"
                    ? isDark
                      ? "border-[#10B981]/30 bg-[#1B1C20] text-[#F4F5F7]"
                      : "border-[#059669]/25 bg-[#FFFFFF] text-[#1D1D1F]"
                    : isDark
                      ? "border-[#F43F5E]/40 bg-[#1B1C20] text-[#F43F5E]"
                      : "border-[#DC2626]/30 bg-[#FFFFFF] text-[#DC2626]"
                }`}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  {toast.kind === "success" ? (
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isDark ? "text-[#10B981]" : "text-[#059669]"
                      }`}
                      strokeWidth={1.75}
                    />
                  ) : (
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="break-words text-[13px] font-medium leading-snug">
                      {toast.message}
                    </p>
                    {toast.detail && (
                      <p className={`mt-0.5 break-words text-[12px] ${secondaryText}`}>
                        {toast.detail}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  aria-label="Dismiss message"
                  className={`rounded-full p-1 ${secondaryText}`}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}

            <AnimatePresence mode="wait">
              {/* ==================== WALLET TAB ==================== */}
              {activeTab === "wallet" && (
                <motion.div
                  key="tab-wallet"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="flex flex-col gap-4"
                >
                  {/* Primary Balance Card */}
                  <section
                    aria-label="Primary balance"
                    className={`rounded-[22px] p-5 ${
                      isDark
                        ? "border border-[#272930] bg-[#1B1C20] text-[#F4F5F7]"
                        : "bg-[#1B1C20] text-[#FFFFFF]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-[#8E929B]">
                        Total Balance
                      </span>
                      <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#F4F5F7]">
                        PKR
                      </span>
                    </div>

                    <p
                      className={`font-display mt-2 text-[32px] font-extrabold tracking-tight tabular-nums leading-tight ${
                        totalBalance < 0 ? "text-[#F43F5E]" : "text-[#FFFFFF]"
                      }`}
                    >
                      <AnimatedPKR value={totalBalance} />
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-white/[0.06] px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] text-[#8E929B]">
                          <ArrowDownLeft
                            className="h-3.5 w-3.5 text-[#10B981]"
                            strokeWidth={2}
                          />
                          <span>Income</span>
                        </div>
                        <p className="font-display mt-1 text-[15px] font-bold tabular-nums text-[#FFFFFF]">
                          +{formatPKR(totalIncome)}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white/[0.06] px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] text-[#8E929B]">
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-[#F43F5E]"
                            strokeWidth={2}
                          />
                          <span>Expense</span>
                        </div>
                        <p className="font-display mt-1 text-[15px] font-bold tabular-nums text-[#FFFFFF]">
                          -{formatPKR(totalExpenses)}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Monthly Spending Limit & Pace Card */}
                  <section
                    data-tour="limit-card"
                    aria-label="Monthly spending limit"
                    className={`rounded-[22px] p-4.5 ${cardClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-display text-[13px] font-bold ${primaryText}`}
                        >
                          Monthly Spending Limit
                        </span>
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => {
                            setLimitInput(String(spendingLimit));
                            setIsEditingLimit((prev) => !prev);
                          }}
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            isDark
                              ? "bg-[#272930] text-[#8E929B] hover:text-[#F4F5F7]"
                              : "bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]"
                          }`}
                        >
                          {isEditingLimit ? "Cancel" : "Edit"}
                        </motion.button>
                      </div>

                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          limitSummary.isOnPace
                            ? isDark
                              ? "bg-[#10B981]/15 text-[#10B981]"
                              : "bg-[#10B981]/12 text-[#059669]"
                            : limitSummary.tone === "amber"
                              ? isDark
                                ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                                : "bg-[#F59E0B]/15 text-[#B45309]"
                              : isDark
                                ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                                : "bg-[#F43F5E]/12 text-[#DC2626]"
                        }`}
                      >
                        {limitSummary.isOnPace ? "On pace" : "Above pace"}
                      </span>
                    </div>

                    {isEditingLimit ? (
                      <form
                        onSubmit={handleSaveLimit}
                        className="mt-3 flex flex-col gap-2.5"
                      >
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={500}
                            step={500}
                            value={limitInput}
                            onChange={(e) => setLimitInput(e.target.value)}
                            placeholder="e.g. 50000"
                            className={`font-display w-full flex-1 rounded-xl border px-3 py-2 text-[14px] font-semibold tabular-nums focus:outline-none ${
                              isDark
                                ? "border-[#272930] bg-[#111215] text-[#F4F5F7] placeholder-[#8E929B]"
                                : "border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F] placeholder-[#86868B]"
                            }`}
                          />
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            type="submit"
                            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-[13px] font-semibold ${
                              isDark
                                ? "bg-[#F4F5F7] text-[#111215]"
                                : "bg-[#1D1D1F] text-[#FFFFFF]"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            Save
                          </motion.button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {LIMIT_PRESETS.map((preset) => (
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              key={preset}
                              type="button"
                              onClick={() => {
                                spendingLimitStore.write(preset);
                                setIsEditingLimit(false);
                              }}
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium tabular-nums ${
                                isDark
                                  ? "border-[#272930] bg-[#111215] text-[#8E929B] hover:text-[#F4F5F7]"
                                  : "border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]"
                              }`}
                            >
                              {formatPKR(preset)}
                            </motion.button>
                          ))}
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-1">
                          <p className={`font-display text-[18px] font-bold tracking-tight tabular-nums ${primaryText}`}>
                            {limitSummary.remaining >= 0
                              ? `${formatPKR(limitSummary.remaining)} left`
                              : `${formatPKR(Math.abs(limitSummary.remaining))} over`}{" "}
                            <span className={`font-sans text-[13px] font-medium ${secondaryText}`}>
                              of {formatPKR(limitSummary.limit)}
                            </span>
                          </p>
                          <p className={`text-[11px] font-medium tabular-nums ${secondaryText}`}>
                            {formatPKR(limitSummary.dailyAllowance)} / day •{" "}
                            {limitSummary.daysLeft}d left
                          </p>
                        </div>

                        {/* Animated Rounded Progress Bar + Current Day Tick Marker */}
                        <div className="relative mt-3">
                          <div
                            className={`h-2.5 w-full overflow-hidden rounded-full ${
                              isDark ? "bg-[#272930]" : "bg-[#E5E5EA]"
                            }`}
                          >
                            <motion.div
                              className="h-full rounded-full"
                              initial={{ width: 0 }}
                              animate={{ width: `${limitSummary.barWidthPercent}%` }}
                              transition={{ duration: 0.65, ease: "easeOut" }}
                              style={{ backgroundColor: limitBarFill }}
                            />
                          </div>
                          <span
                            title="Current day pace in month"
                            style={{ left: `${limitSummary.monthElapsedPercent}%` }}
                            className={`pointer-events-none absolute -top-0.5 h-3.5 w-0.5 -translate-x-1/2 rounded-full ${
                              isDark ? "bg-[#F4F5F7]/70" : "bg-[#1D1D1F]/65"
                            }`}
                          />
                        </div>

                        <div
                          className={`mt-2 flex items-center justify-between text-[12px] tabular-nums ${secondaryText}`}
                        >
                          <span>
                            {formatPKR(limitSummary.spent)} spent (
                            {limitSummary.usedPercent}%)
                          </span>
                          <span>
                            {limitSummary.remaining >= 0
                              ? `${formatPKR(limitSummary.remaining)} left`
                              : `${formatPKR(Math.abs(limitSummary.remaining))} over`}
                          </span>
                        </div>

                        <p className={`mt-2 text-[12px] leading-snug ${secondaryText}`}>
                          {limitSummary.note}
                        </p>
                      </>
                    )}
                  </section>

                  {/* Recent Activity */}
                  <section aria-label="Recent activity" className="flex flex-col gap-3">
                    <div className="flex items-center justify-between px-1">
                      <h2 className={`font-display text-[16px] font-bold tracking-tight ${primaryText}`}>
                        Recent Activity
                      </h2>

                      <div className="flex items-center gap-2">
                        <div
                          className={`inline-flex rounded-full p-0.5 text-[11px] font-medium ${
                            isDark
                              ? "border border-[#272930] bg-[#1B1C20]"
                              : "border border-[#E5E5EA] bg-[#FFFFFF]"
                          }`}
                        >
                          {(["all", "expense", "income"] as const).map((tab) => (
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              key={tab}
                              type="button"
                              onClick={() => setFilterType(tab)}
                              className={`rounded-full px-2.5 py-1 capitalize transition-colors ${
                                filterType === tab
                                  ? isDark
                                    ? "bg-[#272930] text-[#F4F5F7]"
                                    : "bg-[#1D1D1F] text-[#FFFFFF]"
                                  : secondaryText
                              }`}
                            >
                              {tab === "all"
                                ? "All"
                                : tab === "expense"
                                  ? "Expense"
                                  : "Income"}
                            </motion.button>
                          ))}
                        </div>

                        {transactions.length > 0 && (
                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={handleClearAll}
                            className={`text-[12px] font-medium transition-colors ${
                              isDark
                                ? "text-[#8E929B] hover:text-[#F43F5E]"
                                : "text-[#86868B] hover:text-[#DC2626]"
                            }`}
                          >
                            Clear
                          </motion.button>
                        )}
                      </div>
                    </div>

                    <div className={`overflow-hidden rounded-[20px] ${cardClass}`}>
                      {filteredTransactions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-11 text-center">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-full ${
                              isDark ? "bg-[#272930]" : "bg-[#F5F5F7]"
                            } ${secondaryText}`}
                          >
                            <Wallet className="h-5 w-5" strokeWidth={1.75} />
                          </div>
                          <p className={`font-display mt-3 text-[15px] font-semibold ${primaryText}`}>
                            {transactions.length === 0
                              ? "Abhi koi hisaab nahi"
                              : "Is filter mein koi entry nahi"}
                          </p>
                          <p className={`mt-1 text-[13px] ${secondaryText}`}>
                            Neeche mic button dabaa kar bolein ya type karein.
                          </p>
                          {transactions.length === 0 && (
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              type="button"
                              onClick={handleLoadDemoData}
                              className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                                isDark
                                  ? "border-[#272930] bg-[#111215] text-[#8E929B] hover:border-[#3E424D] hover:text-[#F4F5F7]"
                                  : "border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B] hover:border-[#C7C7CC] hover:text-[#1D1D1F]"
                              }`}
                            >
                              <Plus className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.9} />
                              Try with Demo Data
                            </motion.button>
                          )}
                        </div>
                      ) : (
                        <div className={`divide-y ${dividerClass}`}>
                          {filteredTransactions.map((tx, idx) => (
                            <TransactionRow
                              key={tx.id}
                              tx={tx}
                              index={idx}
                              isDark={isDark}
                              onDelete={handleDeleteTransaction}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                </motion.div>
              )}

              {/* ==================== ANALYTICS TAB ==================== */}
              {activeTab === "analytics" && (
                <motion.div
                  key="tab-analytics"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="flex flex-col gap-4"
                >
                  {/* Segmented Time Filter: Week, Month, Year, All Time */}
                  <div
                    role="tablist"
                    aria-label="Analytics timeframe"
                    className={`grid grid-cols-4 rounded-2xl p-1 ${
                      isDark
                        ? "border border-[#272930] bg-[#1B1C20]"
                        : "border border-[#E5E5EA] bg-[#FFFFFF]"
                    }`}
                  >
                    {(
                      [
                        { id: "week", label: "Week" },
                        { id: "month", label: "Month" },
                        { id: "year", label: "Year" },
                        { id: "all", label: "All Time" },
                      ] as const
                    ).map((item) => {
                      const active = analyticsTimeframe === item.id;
                      return (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setActiveSliceIndex(null);
                            setAnalyticsTimeframe(item.id);
                          }}
                          className={`rounded-xl py-1.5 text-[12px] font-semibold transition-colors ${
                            active
                              ? isDark
                                ? "bg-[#272930] text-[#F4F5F7]"
                                : "bg-[#1D1D1F] text-[#FFFFFF]"
                              : secondaryText
                          }`}
                        >
                          {item.label}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Main Chart Card ("What did I spend it on?") */}
                  <section
                    aria-label="What did I spend it on"
                    className={`rounded-[22px] p-5 ${cardClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className={`font-display min-w-0 truncate text-[16px] font-bold tracking-tight ${primaryText}`}>
                        What did I spend it on?
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isDark
                            ? "bg-[#272930] text-[#8E929B]"
                            : "bg-[#F5F5F7] text-[#86868B]"
                        }`}
                      >
                        {analyticsTimeframe === "week"
                          ? "Last 7 days"
                          : analyticsTimeframe === "month"
                            ? "This month"
                            : analyticsTimeframe === "year"
                              ? "This year"
                              : "All time"}
                      </span>
                    </div>

                    {!isClient || analyticsSummary.categoryBreakdown.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 text-center">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-full ${
                            isDark ? "bg-[#272930]" : "bg-[#F5F5F7]"
                          } ${secondaryText}`}
                        >
                          <PieChartIcon className="h-5 w-5" strokeWidth={1.75} />
                        </div>
                        <p className={`font-display mt-3 text-[14px] font-semibold ${primaryText}`}>
                          Is range mein koi kharcha nahi
                        </p>
                        <p className={`mt-1 text-[12px] ${secondaryText}`}>
                          Expense add karein ya time filter change karein.
                        </p>
                      </div>
                    ) : (
                      <>
                        {(() => {
                          const activeSlice =
                            activeSliceIndex !== null
                              ? analyticsSummary.categoryBreakdown[
                                  activeSliceIndex
                                ] ?? null
                              : null;

                          return (
                            <>
                              <div className="relative mt-3 h-56 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                  <PieChart key={`pie-${analyticsTimeframe}`}>
                                    <Pie
                                      data={analyticsSummary.categoryBreakdown}
                                      dataKey="value"
                                      nameKey="name"
                                      cx="50%"
                                      cy="50%"
                                      startAngle={90}
                                      endAngle={-270}
                                      innerRadius={64}
                                      outerRadius={92}
                                      paddingAngle={2}
                                      stroke="none"
                                      isAnimationActive={true}
                                      animationDuration={800}
                                      animationEasing="ease-out"
                                      onMouseEnter={(_, index) =>
                                        setActiveSliceIndex(index)
                                      }
                                      onMouseLeave={() =>
                                        setActiveSliceIndex(null)
                                      }
                                      onClick={(_, index) =>
                                        setActiveSliceIndex((prev) =>
                                          prev === index ? null : index,
                                        )
                                      }
                                    />
                                  </PieChart>
                                </ResponsiveContainer>

                                {/* Interactive Center Readout */}
                                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                                  <span
                                    className="text-[11px] font-semibold"
                                    style={{
                                      color: activeSlice
                                        ? activeSlice.fill
                                        : isDark
                                          ? "#8E929B"
                                          : "#86868B",
                                    }}
                                  >
                                    {activeSlice ? activeSlice.name : "Total Spent"}
                                  </span>
                                  <span
                                    className={`font-display mt-0.5 text-[20px] font-extrabold tracking-tight tabular-nums ${primaryText}`}
                                  >
                                    {formatPKR(
                                      activeSlice
                                        ? activeSlice.value
                                        : analyticsSummary.totalExpenses,
                                    )}
                                  </span>
                                  <span className={`mt-0.5 text-[11px] tabular-nums ${secondaryText}`}>
                                    {activeSlice
                                      ? `${activeSlice.percent}% of spend`
                                      : `${analyticsSummary.expenseCount} ${
                                          analyticsSummary.expenseCount === 1
                                            ? "expense"
                                            : "expenses"
                                        }`}
                                  </span>
                                </div>
                              </div>

                              {/* Multi-color Segmented Category Bar + Color-coded Breakdown List */}
                              <div className="mt-3 flex flex-col gap-3.5">
                                <SegmentedCategoryBar
                                  slices={analyticsSummary.categoryBreakdown}
                                  isDark={isDark}
                                />

                                <div className={`divide-y ${dividerClass}`}>
                                  {analyticsSummary.categoryBreakdown.map(
                                    (slice, index) => {
                                      const isHighlighted =
                                        activeSliceIndex === index;
                                      return (
                                        <button
                                          key={slice.name}
                                          type="button"
                                          onMouseEnter={() =>
                                            setActiveSliceIndex(index)
                                          }
                                          onMouseLeave={() =>
                                            setActiveSliceIndex(null)
                                          }
                                          onClick={() =>
                                            setActiveSliceIndex((prev) =>
                                              prev === index ? null : index,
                                            )
                                          }
                                          className={`flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors first:pt-1 last:pb-1 ${
                                            isHighlighted
                                              ? isDark
                                                ? "bg-[#272930]/40"
                                                : "bg-[#F5F5F7]"
                                              : ""
                                          }`}
                                        >
                                          <div className="flex min-w-0 items-center gap-2.5">
                                            <CategoryBadge
                                              category={slice.name}
                                              size="sm"
                                            />
                                            <span
                                              className={`truncate text-[13px] font-medium ${primaryText}`}
                                            >
                                              {slice.name}
                                            </span>
                                          </div>

                                          <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
                                            <span
                                              className={`text-[12px] font-medium ${secondaryText}`}
                                            >
                                              {slice.percent}%
                                            </span>
                                            <span
                                              className={`font-display text-[13px] font-bold ${primaryText}`}
                                            >
                                              {formatPKR(slice.value)}
                                            </span>
                                          </div>
                                        </button>
                                      );
                                    },
                                  )}
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </>
                    )}
                  </section>

                  {/* 3 Compact Stat Tiles: Per day, Biggest day, Total Income */}
                  <section
                    aria-label="Key spending stats"
                    className="grid grid-cols-3 gap-2.5"
                  >
                    <div className={`rounded-2xl p-3.5 ${cardClass}`}>
                      <p className={`text-[11px] font-medium ${secondaryText}`}>
                        Per day
                      </p>
                      <p
                        className={`font-display mt-1.5 truncate text-[15px] font-bold tracking-tight tabular-nums ${primaryText}`}
                      >
                        {formatPKR(analyticsSummary.avgDailySpend)}
                      </p>
                      <p className={`mt-0.5 text-[10px] ${secondaryText}`}>
                        Avg daily
                      </p>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setDrillDownKind("biggestDay")}
                      className={`cursor-pointer rounded-2xl p-3.5 text-left transition-colors ${cardClass} ${
                        isDark
                          ? "hover:border-[#3E424D]"
                          : "hover:border-[#C7C7CC]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className={`text-[11px] font-medium ${secondaryText}`}>
                          Biggest day
                        </p>
                        <ChevronRight
                          className={`h-3.5 w-3.5 shrink-0 ${secondaryText}`}
                          strokeWidth={1.75}
                        />
                      </div>
                      <p
                        className={`font-display mt-1.5 truncate text-[15px] font-bold tracking-tight tabular-nums ${primaryText}`}
                      >
                        {analyticsSummary.biggestDay
                          ? formatPKR(analyticsSummary.biggestDay.amount)
                          : "—"}
                      </p>
                      <p className={`mt-0.5 truncate text-[10px] ${secondaryText}`}>
                        {analyticsSummary.biggestDay
                          ? analyticsSummary.biggestDay.label
                          : "No spend"}
                      </p>
                    </motion.button>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setDrillDownKind("totalIncome")}
                      className={`cursor-pointer rounded-2xl p-3.5 text-left transition-colors ${cardClass} ${
                        isDark
                          ? "hover:border-[#3E424D]"
                          : "hover:border-[#C7C7CC]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className={`text-[11px] font-medium ${secondaryText}`}>
                          Total Income
                        </p>
                        <ChevronRight
                          className={`h-3.5 w-3.5 shrink-0 ${secondaryText}`}
                          strokeWidth={1.75}
                        />
                      </div>
                      <p
                        className={`font-display mt-1.5 truncate text-[15px] font-bold tracking-tight tabular-nums ${
                          isDark ? "text-[#10B981]" : "text-[#059669]"
                        }`}
                      >
                        {formatPKR(analyticsSummary.totalIncome)}
                      </p>
                      <p className={`mt-0.5 text-[10px] ${secondaryText}`}>
                        In range
                      </p>
                    </motion.button>
                  </section>

                  {/* 2-Column Mini Widgets Grid: Last 7 Days + Today */}
                  <section
                    aria-label="Recent pulse widgets"
                    className="grid grid-cols-2 gap-3"
                  >
                    {/* Left Card: Last 7 days */}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setDrillDownKind("last7Days")}
                      className={`flex cursor-pointer flex-col justify-between rounded-[20px] p-4 text-left transition-colors ${cardClass} ${
                        isDark
                          ? "hover:border-[#3E424D]"
                          : "hover:border-[#C7C7CC]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <p className={`text-[12px] font-medium ${secondaryText}`}>
                            Last 7 days
                          </p>
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 ${secondaryText}`}
                            strokeWidth={1.75}
                          />
                        </div>
                        <p
                          className={`font-display mt-1 text-[18px] font-bold tracking-tight tabular-nums ${primaryText}`}
                        >
                          {formatPKR(last7DaysSummary.totalSpent)}
                        </p>
                      </div>

                      <div className="mt-4 flex h-16 w-full items-end justify-between gap-1.5">
                        {last7DaysSummary.bars.map((bar, idx) => {
                          const heightPct =
                            bar.amount > 0
                              ? Math.max(
                                  14,
                                  Math.round((bar.amount / max7DayAmount) * 100),
                                )
                              : 8;
                          return (
                            <div
                              key={bar.key}
                              title={`${bar.fullDate}: ${formatPKR(bar.amount)}`}
                              className="flex flex-1 flex-col items-center gap-1.5"
                            >
                              <div className="flex h-11 w-full items-end">
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: `${heightPct}%` }}
                                  transition={{
                                    duration: 0.55,
                                    delay: idx * 0.04,
                                    ease: "easeOut",
                                  }}
                                  className="w-full rounded-t-sm"
                                  style={{
                                    backgroundColor:
                                      bar.amount > 0
                                        ? isDark
                                          ? "#10B981"
                                          : "#059669"
                                        : isDark
                                          ? "#272930"
                                          : "#E5E5EA",
                                  }}
                                />
                              </div>
                              <span className={`text-[10px] font-semibold ${secondaryText}`}>
                                {bar.letter}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </motion.button>

                    {/* Right Card: Today */}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setDrillDownKind("today")}
                      className={`flex cursor-pointer flex-col justify-between rounded-[20px] p-4 text-left transition-colors ${cardClass} ${
                        isDark
                          ? "hover:border-[#3E424D]"
                          : "hover:border-[#C7C7CC]"
                      }`}
                    >
                      <div className="w-full">
                        <div className="flex items-center justify-between gap-1">
                          <p className={`text-[12px] font-medium ${secondaryText}`}>
                            Today
                          </p>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[11px] tabular-nums ${secondaryText}`}
                          >
                            {todaySummary.expenseCount}{" "}
                            {todaySummary.expenseCount === 1 ? "item" : "items"}
                            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </span>
                        </div>
                        <p
                          className={`font-display mt-1 text-[18px] font-bold tracking-tight tabular-nums ${primaryText}`}
                        >
                          {formatPKR(todaySummary.totalSpent)}
                        </p>
                      </div>

                      <div className="mt-3 flex w-full flex-col gap-1.5">
                        {todaySummary.topItems.length === 0 ? (
                          <p className={`text-[11px] ${secondaryText}`}>
                            No expenses today
                          </p>
                        ) : (
                          todaySummary.topItems.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-1.5 text-[11px]"
                            >
                              <span className={`truncate ${primaryText}`}>
                                {item.description}
                              </span>
                              <span
                                className={`shrink-0 font-semibold tabular-nums ${secondaryText}`}
                              >
                                {formatPKR(item.amount)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.button>
                  </section>

                  {/* Income vs. Spending Bar Chart Card */}
                  <section
                    aria-label="Income versus spending bar chart"
                    className={`rounded-[22px] p-5 ${cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className={`font-display text-[16px] font-bold tracking-tight ${primaryText}`}>
                          Income vs. Spending
                        </h2>
                        <p className={`text-[12px] ${secondaryText}`}>
                          Cash flow comparison
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-medium">
                        <span className={`inline-flex items-center gap-1.5 ${secondaryText}`}>
                          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                          Income
                        </span>
                        <span className={`inline-flex items-center gap-1.5 ${secondaryText}`}>
                          <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                          Spending
                        </span>
                      </div>
                    </div>

                    {!isClient || analyticsSummary.filteredTransactions.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 text-center">
                        <p className={`text-[13px] ${secondaryText}`}>
                          Is range mein income ya expense data maujood nahi.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 h-52 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            key={`bar-${analyticsTimeframe}`}
                            data={analyticsSummary.series}
                            margin={{ top: 6, right: 4, left: -14, bottom: 0 }}
                            barGap={3}
                          >
                            <CartesianGrid
                              vertical={false}
                              strokeDasharray="3 3"
                              stroke={isDark ? "#272930" : "#E5E5EA"}
                            />
                            <XAxis
                              dataKey="label"
                              axisLine={false}
                              tickLine={false}
                              minTickGap={18}
                              tick={{
                                fontSize: 11,
                                fill: isDark ? "#8E929B" : "#86868B",
                              }}
                            />
                            <YAxis
                              axisLine={false}
                              tickLine={false}
                              width={48}
                              tickFormatter={formatCompactPKR}
                              tick={{
                                fontSize: 11,
                                fill: isDark ? "#8E929B" : "#86868B",
                              }}
                            />
                            <Tooltip
                              cursor={{
                                fill: isDark
                                  ? "rgba(255,255,255,0.04)"
                                  : "rgba(0,0,0,0.03)",
                              }}
                              formatter={(value, name) => [
                                formatPKR(Number(value ?? 0)),
                                name === "income" ? "Income" : "Spending",
                              ]}
                              contentStyle={{
                                backgroundColor: isDark ? "#1B1C20" : "#FFFFFF",
                                borderColor: isDark ? "#272930" : "#E5E5EA",
                                borderRadius: "14px",
                                color: isDark ? "#F4F5F7" : "#1D1D1F",
                                fontSize: "12px",
                                boxShadow: "none",
                              }}
                              labelStyle={{
                                color: isDark ? "#8E929B" : "#86868B",
                                marginBottom: "4px",
                              }}
                            />
                            <Bar
                              dataKey="income"
                              name="income"
                              fill="#10B981"
                              radius={[5, 5, 0, 0]}
                              maxBarSize={18}
                              isAnimationActive={true}
                              animationDuration={800}
                              animationEasing="ease-out"
                            />
                            <Bar
                              dataKey="expense"
                              name="expense"
                              fill="#F43F5E"
                              radius={[5, 5, 0, 0]}
                              maxBarSize={18}
                              isAnimationActive={true}
                              animationDuration={800}
                              animationEasing="ease-out"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </section>
                </motion.div>
              )}

              {/* ==================== COACH TAB ==================== */}
              {activeTab === "coach" && (
                <motion.div
                  key="tab-coach"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="flex flex-col gap-4"
                >
                  {/* Monthly Savings Goal Card */}
                  <section
                    aria-label="Monthly savings goal"
                    className={`rounded-[22px] p-5 ${cardClass}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            isDark
                              ? "bg-[#272930] text-[#F4F5F7]"
                              : "bg-[#F5F5F7] text-[#1D1D1F]"
                          }`}
                        >
                          <Target className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div>
                          <h2 className={`font-display text-[16px] font-bold tracking-tight ${primaryText}`}>
                            Monthly Savings Goal
                          </h2>
                          <p className={`text-[12px] ${secondaryText}`}>
                            Track your net savings target
                          </p>
                        </div>
                      </div>

                      {savingsGoal > 0 && !isEditingGoal && (
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => {
                            setGoalInput(String(savingsGoal));
                            setIsEditingGoal(true);
                          }}
                          className={`text-[13px] font-medium ${
                            isDark ? "text-[#10B981]" : "text-[#059669]"
                          }`}
                        >
                          Edit
                        </motion.button>
                      )}
                    </div>

                    {savingsGoal > 0 && !isEditingGoal ? (
                      <div className="mt-5">
                        <div className="flex items-baseline justify-between">
                          <span
                            className={`font-display text-[26px] font-bold tracking-tight tabular-nums ${primaryText}`}
                          >
                            {formatPKR(currentSavings)}
                          </span>
                          <span
                            className={`text-[13px] font-medium tabular-nums ${secondaryText}`}
                          >
                            of {formatPKR(savingsGoal)}
                          </span>
                        </div>

                        <div
                          className={`mt-3 h-2.5 w-full overflow-hidden rounded-full ${
                            isDark ? "bg-[#272930]" : "bg-[#E5E5EA]"
                          }`}
                        >
                          <motion.div
                            className="h-full rounded-full bg-[#10B981]"
                            initial={{ width: 0 }}
                            animate={{ width: `${goalProgressPercent}%` }}
                            transition={{ duration: 0.65, ease: "easeOut" }}
                          />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[12px]">
                          <span
                            className={`font-medium tabular-nums ${
                              goalProgressPercent >= 100
                                ? "text-[#10B981]"
                                : secondaryText
                            }`}
                          >
                            {goalProgressPercent}% achieved
                          </span>
                          <span className={`tabular-nums ${secondaryText}`}>
                            {remainingToGoal === 0
                              ? "Goal complete!"
                              : `${formatPKR(remainingToGoal)} baqi hain`}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSaveGoal} className="mt-4 flex flex-col gap-3">
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={goalInput}
                            onChange={(e) => setGoalInput(e.target.value)}
                            placeholder="e.g. 25000"
                            className={`font-display w-full flex-1 rounded-xl border px-3.5 py-2.5 text-[14px] font-semibold tabular-nums focus:outline-none ${
                              isDark
                                ? "border-[#272930] bg-[#111215] text-[#F4F5F7] placeholder-[#8E929B]"
                                : "border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F] placeholder-[#86868B]"
                            }`}
                          />
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            type="submit"
                            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[14px] font-semibold transition-opacity hover:opacity-90 ${
                              isDark
                                ? "bg-[#F4F5F7] text-[#111215]"
                                : "bg-[#1D1D1F] text-[#FFFFFF]"
                            }`}
                          >
                            <Check className="h-4 w-4" strokeWidth={1.75} />
                            Save
                          </motion.button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {GOAL_PRESETS.map((preset) => (
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              key={preset}
                              type="button"
                              onClick={() => {
                                setGoalInput(String(preset));
                                savingsGoalStore.write(preset);
                                setIsEditingGoal(false);
                              }}
                              className={`rounded-full border px-3 py-1 text-[12px] font-medium tabular-nums transition-colors ${
                                isDark
                                  ? "border-[#272930] bg-[#111215] text-[#8E929B] hover:text-[#F4F5F7]"
                                  : "border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]"
                              }`}
                            >
                              {formatPKR(preset)}
                            </motion.button>
                          ))}
                        </div>
                      </form>
                    )}
                  </section>

                  {/* Finance Coach Card */}
                  <section
                    aria-label="Finance coach advice"
                    className={`rounded-[22px] p-5 ${cardClass}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          isDark
                            ? "bg-[#272930] text-[#F4F5F7]"
                            : "bg-[#F5F5F7] text-[#1D1D1F]"
                        }`}
                      >
                        <Lightbulb className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <div>
                        <h2 className={`font-display text-[16px] font-bold tracking-tight ${primaryText}`}>
                          HisaabBolo Coach
                        </h2>
                        <p className={`text-[12px] ${secondaryText}`}>
                          Roman Urdu tips based on your spending
                        </p>
                      </div>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={handleFetchCoachAdvice}
                      disabled={isCoachLoading}
                      className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 ${
                        isDark
                          ? "bg-[#F4F5F7] text-[#111215]"
                          : "bg-[#1D1D1F] text-[#FFFFFF]"
                      }`}
                    >
                      {isCoachLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                          Soch raha hoon...
                        </>
                      ) : (
                        "Get AI Advice"
                      )}
                    </motion.button>

                    {coachError && (
                      <div
                        role="alert"
                        className={`mt-4 flex items-start gap-2 rounded-2xl border px-3.5 py-3 text-[13px] ${
                          isDark
                            ? "border-[#F43F5E]/40 bg-[#111215] text-[#F43F5E]"
                            : "border-[#DC2626]/30 bg-[#F5F5F7] text-[#DC2626]"
                        }`}
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                        <p className="break-words">{coachError}</p>
                      </div>
                    )}

                    {coachAdvice && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25 }}
                        className="mt-5 flex flex-col gap-3"
                      >
                        <p
                          className={`rounded-2xl p-3.5 text-[14px] leading-relaxed ${
                            isDark
                              ? "bg-[#111215] text-[#F4F5F7]"
                              : "bg-[#F5F5F7] text-[#1D1D1F]"
                          }`}
                        >
                          {coachAdvice.summary}
                        </p>

                        <ol className="flex flex-col gap-2.5">
                          {coachAdvice.tips.map((tip, index) => (
                            <motion.li
                              key={index}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.08, duration: 0.2 }}
                              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-[13px] leading-relaxed ${
                                isDark
                                  ? "border-[#272930] bg-[#111215] text-[#F4F5F7]"
                                  : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                                  isDark
                                    ? "bg-[#272930] text-[#F4F5F7]"
                                    : "bg-[#F5F5F7] text-[#1D1D1F]"
                                }`}
                              >
                                {index + 1}
                              </span>
                              <span>{tip}</span>
                            </motion.li>
                          ))}
                        </ol>
                      </motion.div>
                    )}
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Symmetrical 5-Slot Frosted Glass Bottom Navigation with Centered Mic */}
          <nav
            aria-label="Primary navigation"
            className={`fixed bottom-0 left-1/2 z-30 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-5 items-center px-2 pt-2 pb-3 backdrop-blur-xl ${
              isDark
                ? "border-t border-[#272930]/90 bg-[#1B1C20]/85"
                : "border-t border-[#E5E5EA]/90 bg-[#FFFFFF]/85"
            }`}
          >
            {/* Slot 1: Wallet */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => setActiveTab("wallet")}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1 text-[11px] font-medium transition-colors ${
                activeTab === "wallet" && !isProfileOpen
                  ? primaryText
                  : secondaryText
              }`}
            >
              <Wallet
                className="h-5 w-5"
                strokeWidth={activeTab === "wallet" && !isProfileOpen ? 2.1 : 1.65}
              />
              <span>Wallet</span>
            </motion.button>

            {/* Slot 2: Analytics */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              data-tour="analytics-tab"
              onClick={() => setActiveTab("analytics")}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1 text-[11px] font-medium transition-colors ${
                activeTab === "analytics" && !isProfileOpen
                  ? primaryText
                  : secondaryText
              }`}
            >
              <PieChartIcon
                className="h-5 w-5"
                strokeWidth={
                  activeTab === "analytics" && !isProfileOpen ? 2.1 : 1.65
                }
              />
              <span>Analytics</span>
            </motion.button>

            {/* Slot 3 (Dead-Center): Elevated Circular Mic Button */}
            <div className="flex items-center justify-center">
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                data-tour="mic-btn"
                onClick={handleOpenSheet}
                aria-label="Open voice and text entry"
                className={`-mt-6 flex h-14 w-14 items-center justify-center rounded-full border-4 shadow-md transition-colors ${
                  isDark
                    ? "border-[#111215] bg-[#10B981] text-[#FFFFFF]"
                    : "border-[#F5F5F7] bg-[#1B1C20] text-[#FFFFFF]"
                }`}
              >
                <Mic className="h-5 w-5" strokeWidth={2} />
              </motion.button>
            </div>

            {/* Slot 4: Coach */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              data-tour="coach-tab"
              onClick={() => setActiveTab("coach")}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1 text-[11px] font-medium transition-colors ${
                activeTab === "coach" && !isProfileOpen
                  ? primaryText
                  : secondaryText
              }`}
            >
              <Lightbulb
                className="h-5 w-5"
                strokeWidth={activeTab === "coach" && !isProfileOpen ? 2.1 : 1.65}
              />
              <span>Coach</span>
            </motion.button>

            {/* Slot 5: Profile */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleOpenProfile}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1 text-[11px] font-medium transition-colors ${
                isProfileOpen ? primaryText : secondaryText
              }`}
            >
              <User
                className="h-5 w-5"
                strokeWidth={isProfileOpen ? 2.1 : 1.65}
              />
              <span>Profile</span>
            </motion.button>
          </nav>

          {/* Voice / Text Entry Bottom Sheet */}
          <BottomSheet
            isOpen={isSheetOpen}
            onClose={handleCloseSheet}
            title="Add Hisaab"
            subtitle={
              speechLang === "ur-PK"
                ? "Roman Urdu / Urdu voice ya text"
                : "English (Pakistan) voice ya text"
            }
            ariaLabel="Add transaction by voice or text"
            closeAriaLabel="Close entry sheet"
            isDark={isDark}
          >
            {sheetError && (
              <div
                role="alert"
                className={`mt-4 flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-[13px] ${
                  isDark
                    ? "border-[#F43F5E]/40 bg-[#111215] text-[#F43F5E]"
                    : "border-[#DC2626]/30 bg-[#F5F5F7] text-[#DC2626]"
                }`}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <p className="break-words">{sheetError}</p>
              </div>
            )}

            <div className="mt-5 flex flex-col items-center gap-3">
              {(isListening || liveTranscript || (isSubmitting && submittingSource === "audio")) && (
                <div
                  aria-live="polite"
                  className={`w-full rounded-2xl border px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    isDark
                      ? "border-[#272930] bg-[#111215] text-[#F4F5F7]"
                      : "border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F]"
                  }`}
                >
                  {liveTranscript ||
                    (submittingSource === "audio" && isSubmitting
                      ? "Audio samajh raha hoon..."
                      : recordingMode === "audio"
                        ? "Sun raha hoon... Bolne ke baad dubara Mic dabayein"
                        : "Bolna shuru karein...")}
                </div>
              )}

              <div className="relative flex items-center justify-center">
                {isListening && (
                  <>
                    <motion.span
                      initial={{ scale: 0.95, opacity: 0.55 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                      className="pointer-events-none absolute inset-0 rounded-full border border-[#F43F5E]"
                    />
                    <motion.span
                      initial={{ scale: 0.95, opacity: 0.4 }}
                      animate={{ scale: 1.35, opacity: 0 }}
                      transition={{
                        duration: 1.4,
                        delay: 0.45,
                        repeat: Infinity,
                        ease: "easeOut",
                      }}
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#F43F5E]/20"
                    />
                  </>
                )}

                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={isListening ? stopListening : startListening}
                  disabled={isSubmitting || (!voiceSupported && !isListening)}
                  aria-label={isListening ? "Stop recording" : "Start voice recording"}
                  className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${
                    isListening
                      ? "bg-[#F43F5E] text-white"
                      : isDark
                        ? "bg-[#F4F5F7] text-[#111215]"
                        : "bg-[#1D1D1F] text-[#FFFFFF]"
                  }`}
                >
                  {isSubmitting ? (
                    <Loader2 className="h-6 w-6 animate-spin" strokeWidth={1.75} />
                  ) : isListening ? (
                    <MicOff className="h-6 w-6" strokeWidth={1.75} />
                  ) : (
                    <Mic className="h-6 w-6" strokeWidth={1.75} />
                  )}
                </motion.button>
              </div>

              <p className={`flex items-center justify-center gap-2 text-center text-[13px] font-medium ${secondaryText}`}>
                {isListening && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#F43F5E]"
                  />
                )}
                <span>
                  {isListening
                    ? "Sun raha hoon... Bolne ke baad dubara Mic dabayein"
                    : isSubmitting
                      ? submittingSource === "audio"
                        ? "Audio samajh raha hoon..."
                        : "Hisaab samajh raha hoon..."
                      : voiceSupported
                        ? "Mic dabaa kar bolein"
                        : "Voice unavailable — neeche type karein"}
                </span>
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isSubmitting}
                placeholder='e.g. "Aaj 450 ki biryani khai"'
                className={`w-full flex-1 rounded-2xl border px-3.5 py-2.5 text-[14px] focus:outline-none disabled:opacity-60 ${
                  isDark
                    ? "border-[#272930] bg-[#111215] text-[#F4F5F7] placeholder-[#8E929B]"
                    : "border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F] placeholder-[#86868B]"
                }`}
              />
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="submit"
                disabled={isSubmitting || !inputText.trim()}
                aria-label="Submit command"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-opacity disabled:opacity-40 ${
                  isDark
                    ? "bg-[#F4F5F7] text-[#111215]"
                    : "bg-[#1D1D1F] text-[#FFFFFF]"
                }`}
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                )}
              </motion.button>
            </form>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {SAMPLE_COMMANDS.map((sample) => (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  key={sample}
                  type="button"
                  disabled={isSubmitting || isListening}
                  onClick={() => {
                    setInputText(sample);
                    void submitCommand(sample);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors disabled:opacity-50 ${
                    isDark
                      ? "border-[#272930] bg-[#111215] text-[#8E929B] hover:text-[#F4F5F7]"
                      : "border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]"
                  }`}
                >
                  {sample}
                </motion.button>
              ))}
            </div>
          </BottomSheet>

          {/* Export Report Bottom Sheet */}
          <BottomSheet
            isOpen={isExportOpen}
            onClose={() => setIsExportOpen(false)}
            title="Export Report"
            subtitle={`${exportTransactions.length} filtered ${
              exportTransactions.length === 1 ? "entry" : "entries"
            } ready`}
            ariaLabel="Export financial report"
            closeAriaLabel="Close export modal"
            isDark={isDark}
          >
            {/* Compact Preview Card of This Month */}
            <div
              className={`mt-4 rounded-2xl border p-4 ${
                isDark
                  ? "border-[#272930] bg-[#111215]"
                  : "border-[#E5E5EA] bg-[#F5F5F7]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[12px] font-semibold ${primaryText}`}>
                  This Month
                </span>
                <span className={`text-[11px] ${secondaryText}`}>
                  {thisMonthSnapshot.dateRangeLabel}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <div>
                  <span className={`text-[11px] ${secondaryText}`}>
                    Total Spent
                  </span>
                  <p
                    className={`font-display text-[20px] font-bold tracking-tight tabular-nums ${primaryText}`}
                  >
                    {formatPKR(thisMonthSnapshot.totalSpent)}
                  </p>
                </div>
                <span className={`text-[12px] tabular-nums ${secondaryText}`}>
                  {thisMonthSnapshot.expenseCount}{" "}
                  {thisMonthSnapshot.expenseCount === 1
                    ? "expense"
                    : "expenses"}
                </span>
              </div>

              <div className="mt-3">
                <SegmentedCategoryBar
                  slices={thisMonthSnapshot.categoryBreakdown}
                  isDark={isDark}
                />
              </div>
            </div>

            {/* 3 Selectable Format Cards */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: "pdf",
                    title: "PDF",
                    subtitle: "Print report",
                    Icon: FileText,
                  },
                  {
                    id: "excel",
                    title: "Excel",
                    subtitle: "UTF-8 sheet",
                    Icon: FileSpreadsheet,
                  },
                  {
                    id: "csv",
                    title: "CSV",
                    subtitle: "Raw data",
                    Icon: Table,
                  },
                ] as const
              ).map(({ id, title, subtitle, Icon }) => {
                const selected = exportFormat === id;
                return (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    key={id}
                    type="button"
                    onClick={() => setExportFormat(id)}
                    className={`flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition-colors ${
                      selected
                        ? isDark
                          ? "border-[#10B981] bg-[#10B981]/10 text-[#F4F5F7]"
                          : "border-[#059669] bg-[#10B981]/10 text-[#1D1D1F]"
                        : isDark
                          ? "border-[#272930] bg-[#111215] text-[#8E929B] hover:text-[#F4F5F7]"
                          : "border-[#E5E5EA] bg-[#FFFFFF] text-[#86868B] hover:text-[#1D1D1F]"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        selected ? "text-[#10B981]" : secondaryText
                      }`}
                      strokeWidth={1.75}
                    />
                    <div>
                      <p
                        className={`text-[13px] font-semibold ${
                          selected ? primaryText : ""
                        }`}
                      >
                        {title}
                      </p>
                      <p className={`text-[10px] ${secondaryText}`}>
                        {subtitle}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleRunExport}
              disabled={exportTransactions.length === 0}
              className={`mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-40 ${
                isDark
                  ? "bg-[#F4F5F7] text-[#111215]"
                  : "bg-[#1D1D1F] text-[#FFFFFF]"
              }`}
            >
              <Download className="h-4 w-4" strokeWidth={1.8} />
              {exportFormat === "pdf"
                ? "Open Printable PDF"
                : exportFormat === "excel"
                  ? "Download Excel File"
                  : "Download CSV File"}
            </motion.button>
          </BottomSheet>

          {/* Unified Profile & Settings Sheet */}
          <BottomSheet
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            title="Profile & Settings"
            subtitle="Account, preferences, exports & reset"
            ariaLabel="Profile and settings"
            closeAriaLabel="Close profile and settings"
            isDark={isDark}
          >
            <div className="mt-4 flex flex-col gap-4">
              {/* Group 1: Personalize Profile */}
              <form
                onSubmit={handleSaveProfile}
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? "border-[#272930] bg-[#111215]"
                    : "border-[#E5E5EA] bg-[#F5F5F7]"
                }`}
              >
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                  Personalize Profile
                </p>

                <div className="mt-3 flex flex-col gap-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className={`block text-[11px] font-medium ${secondaryText}`}>
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className={`mt-1 w-full rounded-xl border px-3 py-2 text-[13px] focus:outline-none ${
                          isDark
                            ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7]"
                            : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-[11px] font-medium ${secondaryText}`}>
                        Age
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={100}
                        value={profileAge}
                        onChange={(e) => setProfileAge(e.target.value)}
                        placeholder="—"
                        className={`mt-1 w-full rounded-xl border px-3 py-2 text-[13px] tabular-nums focus:outline-none ${
                          isDark
                            ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7]"
                            : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-medium ${secondaryText}`}>
                      Role
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {USER_ROLES.map((r) => (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={r}
                          type="button"
                          onClick={() => setProfileRole(r)}
                          className={`rounded-xl border px-2.5 py-2 text-[12px] font-semibold transition-colors ${
                            profileRole === r
                              ? "border-[#10B981] bg-[#10B981]/12 text-[#10B981]"
                              : isDark
                                ? "border-[#272930] bg-[#1B1C20] text-[#8E929B]"
                                : "border-[#E5E5EA] bg-[#FFFFFF] text-[#86868B]"
                          }`}
                        >
                          {r}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-medium ${secondaryText}`}>
                      Financial Goal
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {FINANCIAL_GOALS.map((g) => (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={g}
                          type="button"
                          onClick={() => setProfileGoal(g)}
                          className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                            profileGoal === g
                              ? "border-[#10B981] bg-[#10B981]/12 text-[#10B981]"
                              : isDark
                                ? "border-[#272930] bg-[#1B1C20] text-[#8E929B]"
                                : "border-[#E5E5EA] bg-[#FFFFFF] text-[#86868B]"
                          }`}
                        >
                          {g}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-medium ${secondaryText}`}>
                      Monthly Spending Limit (PKR)
                    </label>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={profileLimitInput}
                      onChange={(e) => setProfileLimitInput(e.target.value)}
                      className={`font-display mt-1 w-full rounded-xl border px-3 py-2 text-[14px] font-semibold tabular-nums focus:outline-none ${
                        isDark
                          ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7]"
                          : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      }`}
                    />
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className={`mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-semibold ${
                      isDark
                        ? "bg-[#F4F5F7] text-[#111215]"
                        : "bg-[#1D1D1F] text-[#FFFFFF]"
                    }`}
                  >
                    <Check className="h-4 w-4" strokeWidth={1.9} />
                    Save Profile
                  </motion.button>
                </div>
              </form>

              {/* Group 2: Preferences */}
              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? "border-[#272930] bg-[#111215]"
                    : "border-[#E5E5EA] bg-[#F5F5F7]"
                }`}
              >
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                  Preferences
                </p>

                <div className="mt-3 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`text-[13px] font-medium ${primaryText}`}>
                      Theme
                    </span>
                    <div
                      className={`inline-flex rounded-full p-0.5 text-[11px] font-semibold ${
                        isDark
                          ? "border border-[#272930] bg-[#1B1C20]"
                          : "border border-[#E5E5EA] bg-[#FFFFFF]"
                      }`}
                    >
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => {
                          if (!isDark) toggleTheme();
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                          isDark
                            ? "bg-[#F4F5F7] text-[#111215]"
                            : secondaryText
                        }`}
                      >
                        <Moon className="h-3 w-3" strokeWidth={1.75} />
                        Dark
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => {
                          if (isDark) toggleTheme();
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                          !isDark
                            ? "bg-[#1D1D1F] text-[#FFFFFF]"
                            : secondaryText
                        }`}
                      >
                        <Sun className="h-3 w-3" strokeWidth={1.75} />
                        Light
                      </motion.button>
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between gap-3 border-t pt-3 ${
                      isDark ? "border-[#272930]" : "border-[#E5E5EA]"
                    }`}
                  >
                    <span className={`text-[13px] font-medium ${primaryText}`}>
                      Voice Language
                    </span>
                    <div
                      className={`inline-flex rounded-full p-0.5 text-[11px] font-semibold ${
                        isDark
                          ? "border border-[#272930] bg-[#1B1C20]"
                          : "border border-[#E5E5EA] bg-[#FFFFFF]"
                      }`}
                    >
                      {(
                        [
                          { id: "ur-PK", label: "Urdu" },
                          { id: "en-PK", label: "English" },
                        ] as const
                      ).map((lang) => {
                        const active = speechLang === lang.id;
                        return (
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            key={lang.id}
                            type="button"
                            onClick={() => setSpeechLang(lang.id)}
                            className={`rounded-full px-3 py-1 transition-colors ${
                              active
                                ? isDark
                                  ? "bg-[#F4F5F7] text-[#111215]"
                                  : "bg-[#1D1D1F] text-[#FFFFFF]"
                                : secondaryText
                            }`}
                          >
                            {lang.label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 3: Export & Reports */}
              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? "border-[#272930] bg-[#111215]"
                    : "border-[#E5E5EA] bg-[#F5F5F7]"
                }`}
              >
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                  Export &amp; Reports
                </p>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setIsExportOpen(true);
                  }}
                  className={`mt-2.5 flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    isDark
                      ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7] hover:border-[#3E424D]"
                      : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] hover:border-[#C7C7CC]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Download className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
                    <div>
                      <p className="text-[13px] font-semibold">
                        Export Financial Report
                      </p>
                      <p className={`text-[11px] ${secondaryText}`}>
                        Download PDF, Excel, or CSV
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={`h-4 w-4 ${secondaryText}`} strokeWidth={1.75} />
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handleLoadDemoData}
                  className={`mt-2 flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    isDark
                      ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7] hover:border-[#3E424D]"
                      : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] hover:border-[#C7C7CC]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Plus className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
                    <div>
                      <p className="text-[13px] font-semibold">
                        Try with Demo Data
                      </p>
                      <p className={`text-[11px] ${secondaryText}`}>
                        Populate 10 sample PKR entries across 7 days
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={`h-4 w-4 ${secondaryText}`} strokeWidth={1.75} />
                </motion.button>
              </div>

              {/* Group 4: Danger Zone */}
              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? "border-[#272930] bg-[#111215]"
                    : "border-[#E5E5EA] bg-[#F5F5F7]"
                }`}
              >
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                  Danger Zone
                </p>

                <div className="mt-2.5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleReplayTutorial}
                    className={`w-full rounded-xl border px-3.5 py-2 text-left text-[12px] font-medium transition-colors ${
                      isDark
                        ? "border-[#272930] bg-[#1B1C20] text-[#8E929B] hover:text-[#F4F5F7]"
                        : "border-[#E5E5EA] bg-[#FFFFFF] text-[#86868B] hover:text-[#1D1D1F]"
                    }`}
                  >
                    Replay Interactive Tutorial
                  </button>

                  {!confirmResetOpen ? (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setConfirmResetOpen(true)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#F43F5E] transition-colors ${
                        isDark
                          ? "border-[#F43F5E]/30 bg-[#F43F5E]/10"
                          : "border-[#F43F5E]/30 bg-[#FFFFFF]"
                      }`}
                    >
                      Reset App
                    </motion.button>
                  ) : (
                    <div
                      className={`rounded-xl border border-[#F43F5E]/40 p-3 ${
                        isDark ? "bg-[#1B1C20]" : "bg-[#FFFFFF]"
                      }`}
                    >
                      <p className={`text-[12px] leading-snug ${primaryText}`}>
                        Clear all transactions, budget limit, and profile data and restart onboarding?
                      </p>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmResetOpen(false)}
                          className={`flex-1 rounded-lg border py-1.5 text-[12px] font-medium ${
                            isDark
                              ? "border-[#272930] text-[#8E929B]"
                              : "border-[#E5E5EA] text-[#86868B]"
                          }`}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleResetApp}
                          className="flex-1 rounded-lg bg-[#F43F5E] py-1.5 text-[12px] font-semibold text-white"
                        >
                          Confirm Reset
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </BottomSheet>

          {/* Analytics Drill-Down Bottom Sheet */}
          <BottomSheet
            isOpen={drillDownContent !== null}
            onClose={() => setDrillDownKind(null)}
            title={drillDownContent?.title ?? ""}
            subtitle={drillDownContent?.subtitle}
            ariaLabel={drillDownContent?.title ?? "Transaction details"}
            closeAriaLabel="Close drill-down sheet"
            isDark={isDark}
          >
            <div
              className={`mt-4 max-h-[55vh] overflow-y-auto rounded-2xl border ${
                isDark ? "border-[#272930]" : "border-[#E5E5EA]"
              }`}
            >
              {!drillDownContent || drillDownContent.items.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className={`text-[13px] ${secondaryText}`}>
                    No matching transactions found.
                  </p>
                </div>
              ) : (
                <div className={`divide-y ${dividerClass}`}>
                  {drillDownContent.items.map((tx, idx) => (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      index={idx}
                      isDark={isDark}
                      onDelete={handleDeleteTransaction}
                    />
                  ))}
                </div>
              )}
            </div>
          </BottomSheet>

          {/* 4-Step Interactive Tutorial Overlay */}
          <AnimatePresence>
            {showTutorial && (
              <TutorialOverlay
                isDark={isDark}
                onFinish={() => tutorialStore.write(true)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Executive Print-Ready PDF Report (Visible only during window.print()) */}
      <PrintableReport
        isClient={isClient}
        currentDate={currentDate}
        profile={profile}
        reportPeriod={exportPeriodLabel}
        transactions={exportTransactions}
        spendingLimit={spendingLimit}
        monthSpent={limitSummary.spent}
      />
    </>
  );
}

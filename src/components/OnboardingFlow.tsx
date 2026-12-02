"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  GraduationCap,
  Laptop,
  PiggyBank,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { HisaabBoloLogo } from "@/components/BrandIcons";
import {
  DEFAULT_SPENDING_LIMIT,
  formatPKR,
  LIMIT_PRESETS,
  type FinancialGoal,
  type UserProfile,
  type UserRole,
} from "@/lib/hisaab-utils";

interface OnboardingFlowProps {
  isDark: boolean;
  initialProfile: UserProfile | null;
  initialLimit: number;
  onComplete: (profile: UserProfile, limit?: number) => void;
  onSkip: () => void;
}

const ROLE_META: Record<
  UserRole,
  { subtitle: string; Icon: typeof GraduationCap }
> = {
  Student: {
    subtitle: "Pocket money, hostel & campus expenses",
    Icon: GraduationCap,
  },
  Freelancer: {
    subtitle: "Irregular payouts, client income & gear",
    Icon: Laptop,
  },
  "Job Holder": {
    subtitle: "Monthly salary, bills & steady savings",
    Icon: Briefcase,
  },
  Businessman: {
    subtitle: "Daily cash flow, operations & reserves",
    Icon: Building2,
  },
};

const GOAL_META: Record<
  FinancialGoal,
  { subtitle: string; Icon: typeof PiggyBank }
> = {
  "Save More Money": {
    subtitle: "Grow your monthly net savings steadily",
    Icon: PiggyBank,
  },
  "Track Daily Expenses": {
    subtitle: "Log chai, food & rides in seconds",
    Icon: Receipt,
  },
  "Control Overspending": {
    subtitle: "Stay within a clear monthly limit",
    Icon: SlidersHorizontal,
  },
  "Build Emergency Fund": {
    subtitle: "Create a reliable financial cushion",
    Icon: ShieldCheck,
  },
};

function getOrderedRoles(age: number | null): {
  ordered: UserRole[];
  suggested: UserRole;
} {
  if (age !== null && age < 24) {
    return {
      ordered: ["Student", "Freelancer", "Job Holder", "Businessman"],
      suggested: "Student",
    };
  }
  if (age !== null && age <= 32) {
    return {
      ordered: ["Freelancer", "Job Holder", "Businessman", "Student"],
      suggested: "Freelancer",
    };
  }
  if (age !== null && age > 32) {
    return {
      ordered: ["Job Holder", "Businessman", "Freelancer", "Student"],
      suggested: "Job Holder",
    };
  }
  return {
    ordered: ["Student", "Freelancer", "Job Holder", "Businessman"],
    suggested: "Freelancer",
  };
}

export function OnboardingFlow({
  isDark,
  initialProfile,
  initialLimit,
  onComplete,
  onSkip,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [name, setName] = useState(initialProfile?.name ?? "");
  const [ageInput, setAgeInput] = useState(
    initialProfile?.age ? String(initialProfile.age) : "",
  );
  const [role, setRole] = useState<UserRole>(
    initialProfile?.role ?? "Freelancer",
  );
  const [hasPickedRole, setHasPickedRole] = useState(Boolean(initialProfile));
  const [goal, setGoal] = useState<FinancialGoal>(
    initialProfile?.goal ?? "Track Daily Expenses",
  );
  const [limitInput, setLimitInput] = useState(
    String(initialLimit > 0 ? initialLimit : DEFAULT_SPENDING_LIMIT),
  );
  const [selectedLimit, setSelectedLimit] = useState<number | undefined>(
    undefined,
  );

  const parsedAge = useMemo(() => {
    const trimmed = ageInput.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 10 && n <= 100 ? Math.round(n) : null;
  }, [ageInput]);

  const { ordered: orderedRoles, suggested: suggestedRole } = useMemo(
    () => getOrderedRoles(parsedAge),
    [parsedAge],
  );

  const primaryText = isDark ? "text-[#F4F5F7]" : "text-[#1D1D1F]";
  const secondaryText = isDark ? "text-[#8E929B]" : "text-[#86868B]";
  const cardSurface = isDark
    ? "bg-[#1B1C20] border border-[#272930]"
    : "bg-[#FFFFFF] border border-[#E5E5EA]";
  const inputSurface = isDark
    ? "bg-[#1B1C20] border-[#272930] text-[#F4F5F7] placeholder-[#8E929B]"
    : "bg-[#FFFFFF] border-[#E5E5EA] text-[#1D1D1F] placeholder-[#86868B]";
  const primaryButton = isDark
    ? "bg-[#F4F5F7] text-[#111215]"
    : "bg-[#1D1D1F] text-[#FFFFFF]";

  const displayName = name.trim() || "Friend";

  const goToStep = (next: 1 | 2 | 3 | 4 | 5) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  const handleStep1Submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!hasPickedRole) {
      setRole(suggestedRole);
    }
    goToStep(2);
  };

  const handleSaveLimitStep = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numeric = Number(limitInput.replace(/,/g, "").trim());
    if (Number.isFinite(numeric) && numeric >= 500) {
      setSelectedLimit(Math.round(numeric));
    } else {
      setSelectedLimit(undefined);
    }
    goToStep(5);
  };

  const handleFinish = () => {
    onComplete(
      {
        name: displayName,
        age: parsedAge,
        role,
        goal,
        onboardingCompleted: true,
      },
      selectedLimit,
    );
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        isDark ? "bg-[#0C0D10]" : "bg-[#E9E9EE]"
      }`}
    >
      <div
        className={`mx-auto flex min-h-screen w-full max-w-[430px] flex-col overflow-x-hidden px-5 py-6 ${
          isDark
            ? "bg-[#111215] text-[#F4F5F7] sm:border-x sm:border-[#272930]"
            : "bg-[#F5F5F7] text-[#1D1D1F] sm:border-x sm:border-[#E5E5EA]"
        }`}
      >
        {/* Top Progress Bar & Controls */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            {step > 1 ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() =>
                  goToStep(
                    step > 1 ? ((step - 1) as 1 | 2 | 3 | 4 | 5) : step,
                  )
                }
                aria-label="Go back"
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${secondaryText}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Back
              </motion.button>
            ) : (
              <div className="flex items-center gap-2">
                <HisaabBoloLogo
                  size={26}
                  variant={isDark ? "dark" : "light"}
                />
                <span className={`font-display text-[14px] font-bold tracking-tight ${primaryText}`}>
                  HisaabBolo
                </span>
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onSkip}
              className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${secondaryText}`}
            >
              Skip
            </motion.button>
          </div>

          <div
            className={`h-1 w-full overflow-hidden rounded-full ${
              isDark ? "bg-[#272930]" : "bg-[#E5E5EA]"
            }`}
          >
            <motion.div
              className="h-full rounded-full bg-[#10B981]"
              initial={false}
              animate={{ width: `${(step / 5) * 100}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Step Content with AnimatePresence */}
        <div className="flex flex-1 flex-col pt-8 pb-4">
          <AnimatePresence mode="wait" initial={false}>
            {step === 1 && (
              <motion.form
                key="step-1"
                initial={{ opacity: 0, x: direction * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onSubmit={handleStep1Submit}
                className="flex flex-1 flex-col justify-between gap-6"
              >
                <div>
                  <p className={`text-[12px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                    Step 1 of 5
                  </p>
                  <h1 className={`font-display mt-2 text-[26px] font-bold tracking-tight ${primaryText}`}>
                    Let&apos;s personalize your wallet
                  </h1>
                  <p className={`mt-1.5 text-[14px] leading-relaxed ${secondaryText}`}>
                    Tell us your name and age so HisaabBolo can tailor your workspace and advice.
                  </p>

                  <div className="mt-7 flex flex-col gap-4">
                    <div>
                      <label
                        htmlFor="onboard-name"
                        className={`block text-[12px] font-semibold ${secondaryText}`}
                      >
                        Your Name
                      </label>
                      <input
                        id="onboard-name"
                        type="text"
                        required
                        autoFocus
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Hamza"
                        className={`mt-1.5 w-full rounded-2xl border px-4 py-3 text-[15px] focus:outline-none ${inputSurface}`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="onboard-age"
                        className={`block text-[12px] font-semibold ${secondaryText}`}
                      >
                        Age
                      </label>
                      <input
                        id="onboard-age"
                        type="number"
                        min={10}
                        max={100}
                        value={ageInput}
                        onChange={(e) => setAgeInput(e.target.value)}
                        placeholder="e.g. 22"
                        className={`mt-1.5 w-full rounded-2xl border px-4 py-3 text-[15px] tabular-nums focus:outline-none ${inputSurface}`}
                      />
                    </div>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={!name.trim()}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold transition-opacity disabled:opacity-40 ${primaryButton}`}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </motion.button>
              </motion.form>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: direction * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="flex flex-1 flex-col justify-between gap-6"
              >
                <div>
                  <p className={`text-[12px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                    Step 2 of 5
                  </p>
                  <h1 className={`font-display mt-2 text-[26px] font-bold tracking-tight ${primaryText}`}>
                    What describes you best?
                  </h1>
                  <p className={`mt-1.5 text-[14px] ${secondaryText}`}>
                    Your AI Finance Coach adapts tips to your income style.
                  </p>

                  <div className="mt-6 flex flex-col gap-2.5">
                    {orderedRoles.map((item) => {
                      const { subtitle, Icon } = ROLE_META[item];
                      const selected = role === item;
                      const isSuggested = item === suggestedRole && parsedAge !== null;
                      return (
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          key={item}
                          type="button"
                          onClick={() => {
                            setRole(item);
                            setHasPickedRole(true);
                          }}
                          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                            selected
                              ? isDark
                                ? "border-[#10B981] bg-[#10B981]/10"
                                : "border-[#059669] bg-[#10B981]/10"
                              : cardSurface
                          }`}
                        >
                          <div className="flex items-center gap-3.5">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                selected
                                  ? "bg-[#10B981]/20 text-[#10B981]"
                                  : isDark
                                    ? "bg-[#272930] text-[#8E929B]"
                                    : "bg-[#F5F5F7] text-[#86868B]"
                              }`}
                            >
                              <Icon className="h-5 w-5" strokeWidth={1.75} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`font-display text-[15px] font-semibold ${primaryText}`}>
                                  {item}
                                </span>
                                {isSuggested && (
                                  <span className="rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                                    Suggested
                                  </span>
                                )}
                              </div>
                              <p className={`mt-0.5 text-[12px] ${secondaryText}`}>
                                {subtitle}
                              </p>
                            </div>
                          </div>

                          {selected && (
                            <Check className="h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={2.2} />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => goToStep(3)}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold ${primaryButton}`}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </motion.button>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: direction * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="flex flex-1 flex-col justify-between gap-6"
              >
                <div>
                  <p className={`text-[12px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                    Step 3 of 5
                  </p>
                  <h1 className={`font-display mt-2 text-[26px] font-bold tracking-tight ${primaryText}`}>
                    What&apos;s your main goal?
                  </h1>
                  <p className={`mt-1.5 text-[14px] ${secondaryText}`}>
                    Pick what matters most right now.
                  </p>

                  <div className="mt-6 flex flex-col gap-2.5">
                    {(Object.keys(GOAL_META) as FinancialGoal[]).map((item) => {
                      const { subtitle, Icon } = GOAL_META[item];
                      const selected = goal === item;
                      return (
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          key={item}
                          type="button"
                          onClick={() => setGoal(item)}
                          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                            selected
                              ? isDark
                                ? "border-[#10B981] bg-[#10B981]/10"
                                : "border-[#059669] bg-[#10B981]/10"
                              : cardSurface
                          }`}
                        >
                          <div className="flex items-center gap-3.5">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                selected
                                  ? "bg-[#10B981]/20 text-[#10B981]"
                                  : isDark
                                    ? "bg-[#272930] text-[#8E929B]"
                                    : "bg-[#F5F5F7] text-[#86868B]"
                              }`}
                            >
                              <Icon className="h-5 w-5" strokeWidth={1.75} />
                            </div>
                            <div>
                              <p className={`font-display text-[15px] font-semibold ${primaryText}`}>
                                {item}
                              </p>
                              <p className={`mt-0.5 text-[12px] ${secondaryText}`}>
                                {subtitle}
                              </p>
                            </div>
                          </div>

                          {selected && (
                            <Check className="h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={2.2} />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => goToStep(4)}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold ${primaryButton}`}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </motion.button>
              </motion.div>
            )}

            {step === 4 && (
              <motion.form
                key="step-4"
                initial={{ opacity: 0, x: direction * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onSubmit={handleSaveLimitStep}
                className="flex flex-1 flex-col justify-between gap-6"
              >
                <div>
                  <p className={`text-[12px] font-semibold uppercase tracking-wider ${secondaryText}`}>
                    Step 4 of 5 · Optional
                  </p>
                  <h1 className={`font-display mt-2 text-[26px] font-bold tracking-tight ${primaryText}`}>
                    Want to set a monthly spending limit?
                  </h1>
                  <p className={`mt-1.5 text-[14px] leading-relaxed ${secondaryText}`}>
                    We&apos;ll track your daily pace on the Wallet tab. You can change this anytime.
                  </p>

                  <div className="mt-7">
                    <label
                      htmlFor="onboard-limit"
                      className={`block text-[12px] font-semibold ${secondaryText}`}
                    >
                      Monthly Limit (PKR)
                    </label>
                    <input
                      id="onboard-limit"
                      type="number"
                      min={500}
                      step={500}
                      value={limitInput}
                      onChange={(e) => setLimitInput(e.target.value)}
                      placeholder="e.g. 50000"
                      className={`font-display mt-1.5 w-full rounded-2xl border px-4 py-3 text-[16px] font-bold tabular-nums focus:outline-none ${inputSurface}`}
                    />

                    <div className="mt-3 flex flex-wrap gap-2">
                      {LIMIT_PRESETS.map((preset) => (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={preset}
                          type="button"
                          onClick={() => setLimitInput(String(preset))}
                          className={`rounded-full border px-3 py-1.5 text-[12px] font-medium tabular-nums transition-colors ${
                            Number(limitInput) === preset
                              ? "border-[#10B981] bg-[#10B981]/12 text-[#10B981]"
                              : isDark
                                ? "border-[#272930] bg-[#1B1C20] text-[#8E929B]"
                                : "border-[#E5E5EA] bg-[#FFFFFF] text-[#86868B]"
                          }`}
                        >
                          {formatPKR(preset)}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold ${primaryButton}`}
                  >
                    Save &amp; Continue
                    <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => {
                      setSelectedLimit(undefined);
                      goToStep(5);
                    }}
                    className={`w-full rounded-2xl py-2.5 text-[13px] font-medium ${secondaryText}`}
                  >
                    Skip for now
                  </motion.button>
                </div>
              </motion.form>
            )}

            {step === 5 && (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, x: direction * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="flex flex-1 flex-col justify-between gap-6"
              >
                <div className="my-auto flex flex-col items-center text-center">
                  <motion.div
                    initial={{ scale: 0.72, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", damping: 18, stiffness: 260 }}
                    className="relative"
                  >
                    <HisaabBoloLogo
                      size={64}
                      variant={isDark ? "dark" : "light"}
                    />
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.18, type: "spring", stiffness: 320, damping: 16 }}
                      className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-white"
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </motion.span>
                  </motion.div>

                  <h1 className={`font-display mt-6 text-[28px] font-bold tracking-tight ${primaryText}`}>
                    Salam {displayName}!
                  </h1>
                  <p className={`mt-2 max-w-[300px] text-[15px] leading-relaxed ${secondaryText}`}>
                    Your <span className={`font-semibold ${primaryText}`}>{role}</span>{" "}
                    workspace is ready.
                  </p>

                  <div
                    className={`mt-6 w-full rounded-2xl border p-4 text-left ${cardSurface}`}
                  >
                    <div className="flex items-center justify-between text-[13px]">
                      <span className={secondaryText}>Primary Goal</span>
                      <span className={`font-semibold ${primaryText}`}>{goal}</span>
                    </div>
                    <div
                      className={`mt-2.5 flex items-center justify-between border-t pt-2.5 text-[13px] ${
                        isDark ? "border-[#272930]" : "border-[#E5E5EA]"
                      }`}
                    >
                      <span className={secondaryText}>Monthly Limit</span>
                      <span className={`font-display font-bold tabular-nums ${primaryText}`}>
                        {formatPKR(selectedLimit ?? initialLimit)}
                      </span>
                    </div>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleFinish}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold ${primaryButton}`}
                >
                  Start Tracking
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

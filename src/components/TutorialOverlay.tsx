"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

interface TutorialStep {
  selector: string;
  title: string;
  description: string;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    selector: '[data-tour="mic-btn"]',
    title: "Voice Mic Button",
    description:
      "Tap the mic and speak in Urdu or English — even multiple expenses at once.",
  },
  {
    selector: '[data-tour="limit-card"]',
    title: "Monthly Limit Bar",
    description: "Track your spending pace and daily allowance here.",
  },
  {
    selector: '[data-tour="analytics-tab"]',
    title: "Analytics & Export",
    description:
      "View spending breakdowns and export PDF, Excel, or CSV reports.",
  },
  {
    selector: '[data-tour="coach-tab"]',
    title: "AI Finance Coach",
    description:
      "Get personalized Roman Urdu saving tips based on your profile.",
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TutorialOverlayProps {
  isDark: boolean;
  onFinish: () => void;
}

export function TutorialOverlay({ isDark, onFinish }: TutorialOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);

  const currentStep = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];

  useEffect(() => {
    const measure = () => {
      const el = document.querySelector(currentStep.selector);
      if (!el) {
        setRect(null);
        return;
      }
      const box = el.getBoundingClientRect();
      setRect({
        top: Math.max(8, box.top - 6),
        left: Math.max(8, box.left - 6),
        width: box.width + 12,
        height: box.height + 12,
      });
    };

    const frame = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [currentStep.selector]);

  const handleNext = () => {
    if (stepIndex >= TUTORIAL_STEPS.length - 1) {
      onFinish();
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  const placeAbove =
    rect !== null &&
    typeof window !== "undefined" &&
    rect.top > window.innerHeight * 0.48;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-label="Interactive feature tour"
      className="fixed inset-0 z-50 mx-auto max-w-[430px]"
    >
      {/* Dimmed Backdrop / Spotlight Cutout */}
      {rect ? (
        <div
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.68)",
          }}
          className="pointer-events-none fixed rounded-2xl border border-white/35 transition-all duration-200"
        />
      ) : (
        <div className="fixed inset-0 bg-black/68" />
      )}

      {/* Compact Floating Tooltip Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          style={
            rect
              ? placeAbove
                ? { bottom: `${Math.max(16, window.innerHeight - rect.top + 14)}px` }
                : { top: `${Math.min(window.innerHeight - 200, rect.top + rect.height + 14)}px` }
              : { top: "50%", transform: "translateY(-50%)" }
          }
          className={`fixed left-1/2 z-10 w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2 rounded-2xl border p-4 shadow-xl ${
            isDark
              ? "border-[#272930] bg-[#1B1C20] text-[#F4F5F7]"
              : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                isDark
                  ? "bg-[#272930] text-[#8E929B]"
                  : "bg-[#F5F5F7] text-[#86868B]"
              }`}
            >
              Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
            </span>

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onFinish}
              className={`text-[12px] font-medium transition-colors ${
                isDark
                  ? "text-[#8E929B] hover:text-[#F4F5F7]"
                  : "text-[#86868B] hover:text-[#1D1D1F]"
              }`}
            >
              Skip
            </motion.button>
          </div>

          <h3 className="font-display mt-2.5 text-[16px] font-semibold tracking-tight">
            {currentStep.title}
          </h3>
          <p
            className={`mt-1 text-[13px] leading-relaxed ${
              isDark ? "text-[#8E929B]" : "text-[#86868B]"
            }`}
          >
            {currentStep.description}
          </p>

          <div className="mt-4 flex items-center justify-between">
            <div className="flex gap-1.5">
              {TUTORIAL_STEPS.map((s, idx) => (
                <span
                  key={s.title}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === stepIndex
                      ? "w-4 bg-[#10B981]"
                      : isDark
                        ? "w-1.5 bg-[#272930]"
                        : "w-1.5 bg-[#E5E5EA]"
                  }`}
                />
              ))}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleNext}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold ${
                isDark
                  ? "bg-[#F4F5F7] text-[#111215]"
                  : "bg-[#1D1D1F] text-[#FFFFFF]"
              }`}
            >
              {stepIndex >= TUTORIAL_STEPS.length - 1 ? "Done" : "Next"}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </motion.button>
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

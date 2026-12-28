"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "../Icon";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  durationMs?: number;
  action?: ToastAction;
  variant?: "info" | "success" | "error";
}

interface ToastItem {
  id: number;
  message: string;
  options: ToastOptions;
}

interface ToastContextValue {
  showToast: (message: string, options?: ToastOptions) => void;
  dismissToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const idRef = useRef(0);
  const remainingRef = useRef(3500);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [paused, setPaused] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const schedule = useCallback(
    (ms: number) => {
      clearTimer();
      remainingRef.current = ms;
      startedAtRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, ms);
    },
    [clearTimer],
  );

  const showToast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      idRef.current += 1;
      const duration = options.durationMs ?? (options.action ? 6500 : 3500);
      setToast({ id: idRef.current, message, options });
      setPaused(false);
      schedule(duration);
    },
    [schedule],
  );

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const handlePause = () => {
    if (paused || !toast) return;
    clearTimer();
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(500, remainingRef.current - elapsed);
    setPaused(true);
  };

  const handleResume = () => {
    if (!paused || !toast) return;
    setPaused(false);
    schedule(remainingRef.current);
  };

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  const iconName: IconName | null =
    toast?.options.variant === "success"
      ? "check"
      : toast?.options.variant === "error"
        ? "alert"
        : toast?.options.variant === "info"
          ? "sparkles"
          : null;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && typeof document !== "undefined"
        ? createPortal(
            <div className="pointer-events-none fixed inset-x-0 top-[68px] z-[80] flex justify-center px-4">
              <div
                key={toast.id}
                role={toast.options.variant === "error" ? "alert" : "status"}
                aria-live={toast.options.variant === "error" ? "assertive" : "polite"}
                onMouseEnter={handlePause}
                onMouseLeave={handleResume}
                onFocus={handlePause}
                onBlur={handleResume}
                className="anim-toast pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-surface shadow-pop"
              >
                {iconName ? (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#FFB4AA]">
                    <Icon name={iconName} size={16} />
                  </span>
                ) : null}
                <p className="min-w-0 flex-1 text-sm font-medium leading-snug">{toast.message}</p>
                {toast.options.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      toast.options.action?.onClick();
                      dismissToast();
                    }}
                    className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#FFB4AA] hover:bg-white/10"
                  >
                    {toast.options.action.label}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={dismissToast}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded-lg p-1 text-surface/70 hover:bg-white/10 hover:text-surface"
                >
                  <Icon name="x" size={16} />
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

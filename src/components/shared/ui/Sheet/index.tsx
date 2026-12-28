"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import { Icon } from "../../Icon";
import { IconButton } from "../IconButton";
import { lockBodyScroll, registerSheet, restoreFocusAfterClose } from "./manager";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

const DISMISS_DRAG_PX = 90;

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  initialFocusRef,
  className,
}: SheetProps) {
  const rawId = useId();
  const baseId = `sheet-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const titleId = `${baseId}-title`;
  const descId = `${baseId}-desc`;

  const panelRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const onCloseRef = useRef(onClose);
  const initialFocusRefProp = useRef(initialFocusRef);

  useEffect(() => {
    onCloseRef.current = onClose;
    initialFocusRefProp.current = initialFocusRef;
  });

  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const lastDragYRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const unregister = registerSheet({
      id: baseId,
      onClose: () => onCloseRef.current(),
      panelRef,
    });
    const unlock = lockBodyScroll();

    const initialTarget = initialFocusRefProp.current?.current ?? headingRef.current ?? panelRef.current;
    initialTarget?.focus({ preventScroll: true });

    return () => {
      unregister();
      unlock();
      restoreFocusAfterClose(previousFocus);
    };
  }, [open, baseId]);

  useEffect(() => {
    if (!open) {
      draggingRef.current = false;
      setDragY(0);
      setDragging(false);
    }
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const handleDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    dragStartYRef.current = e.clientY;
    lastDragYRef.current = 0;
    draggingRef.current = true;
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // jsdom / synthetic pointer events may not have an active pointer to capture
    }
  };

  const handleDragMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dy = Math.max(0, e.clientY - dragStartYRef.current);
    lastDragYRef.current = dy;
    setDragY(dy);
  };

  const resetDrag = (el: HTMLDivElement, pointerId: number) => {
    draggingRef.current = false;
    setDragging(false);
    setDragY(0);
    try {
      el.releasePointerCapture(pointerId);
    } catch {
      // ignore
    }
  };

  const handleDragEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    // Use the furthest tracked drag distance so coalesced pointermove events on fast flicks never undercount.
    const dy = Math.max(lastDragYRef.current, Math.max(0, e.clientY - dragStartYRef.current));
    resetDrag(e.currentTarget, e.pointerId);
    if (dy >= DISMISS_DRAG_PX) {
      onCloseRef.current();
    }
  };

  const handleDragCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    resetDrag(e.currentTarget, e.pointerId);
  };

  return createPortal(
    <div
      className="anim-fade-in fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? descId : undefined}
        tabIndex={-1}
        style={{
          touchAction: "pan-y",
          ...(dragY > 0
            ? {
                transform: `translateY(${dragY}px)`,
                transition: dragging ? "none" : "transform 160ms ease-out",
              }
            : {}),
        }}
        className={cn(
          "anim-sheet-responsive flex max-h-[88dvh] w-full flex-col rounded-t-3xl border border-line bg-surface text-ink shadow-sheet outline-none sm:max-h-[88dvh] sm:rounded-3xl",
          size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg",
          className,
        )}
      >
        {/* Mobile grab handle — the ONLY element with touch-none drag behavior */}
        <div
          className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center select-none active:cursor-grabbing sm:hidden"
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragCancel}
          aria-hidden="true"
        >
          <div className="h-1.5 w-11 rounded-full bg-line-strong" />
        </div>

        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 pt-3 pb-4 sm:pt-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-xl font-semibold leading-tight text-ink outline-none sm:text-2xl"
            >
              {title}
            </h2>
            {subtitle ? (
              <p id={descId} className="mt-1 text-sm leading-snug text-ink-muted">
                {subtitle}
              </p>
            ) : null}
          </div>
          <IconButton label={`Close ${title}`} onClick={onClose} variant="ghost" size="sm">
            <Icon name="x" size={20} />
          </IconButton>
        </div>

        {/* Single vertical scroll container — never nested */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
          style={{ touchAction: "pan-y", overscrollBehavior: "contain" }}
        >
          {children}
        </div>

        {footer ? (
          <div className="shrink-0 border-t border-line bg-surface px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

import { useState } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sheet } from "./index";

function SimpleSheet({
  open,
  onClose,
  title = "Manage HP",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <button type="button">
          Footer button
        </button>
      }
    >
      <p>Sheet body content</p>
      <button type="button">First inner</button>
      <button type="button">Second inner</button>
    </Sheet>
  );
}

function StackedHarness({
  onOuterClose,
  onInnerClose,
}: {
  onOuterClose: () => void;
  onInnerClose: () => void;
}) {
  const [outerOpen, setOuterOpen] = useState(true);
  const [innerOpen, setInnerOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOuterOpen(true)}>
        Open outer
      </button>
      <Sheet
        open={outerOpen}
        onClose={() => {
          onOuterClose();
          setOuterOpen(false);
        }}
        title="Outer sheet"
      >
        <button type="button">Outer action</button>
      </Sheet>
      <Sheet
        open={innerOpen}
        onClose={() => {
          onInnerClose();
          setInnerOpen(false);
        }}
        title="Inner sheet"
      >
        <button type="button">Inner action</button>
      </Sheet>
    </>
  );
}

function FocusHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open sheet
      </button>
      <SimpleSheet open={open} onClose={() => setOpen(false)} title="Focus trap" />
    </>
  );
}

function TwoSheetHarness() {
  const [aOpen, setAOpen] = useState(true);
  const [bOpen, setBOpen] = useState(true);
  return (
    <>
      <Sheet open={aOpen} onClose={() => setAOpen(false)} title="Sheet A">
        <p>Body A</p>
      </Sheet>
      <Sheet open={bOpen} onClose={() => setBOpen(false)} title="Sheet B">
        <p>Body B</p>
      </Sheet>
    </>
  );
}

describe("Sheet", () => {
  it("renders a labeled dialog when open and nothing when closed", () => {
    const { rerender } = render(<SimpleSheet open={false} onClose={jest.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(<SimpleSheet open onClose={jest.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "Manage HP" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("Sheet body content")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close Manage HP" })).toBeInTheDocument();
  });

  it("calls onClose once for the close button", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<SimpleSheet open onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Close Manage HP" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose once when Escape is pressed on the document", () => {
    const onClose = jest.fn();
    render(<SimpleSheet open onClose={onClose} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on backdrop click but not on clicks inside the dialog", () => {
    const onClose = jest.fn();
    render(<SimpleSheet open onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { name: "Manage HP" });

    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(dialog.parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("sends Escape to only the top sheet in a stack, then to the one beneath it", () => {
    const onOuterClose = jest.fn();
    const onInnerClose = jest.fn();
    render(<StackedHarness onOuterClose={onOuterClose} onInnerClose={onInnerClose} />);

    expect(screen.getByRole("dialog", { name: "Outer sheet" })).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Inner sheet" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onInnerClose).toHaveBeenCalledTimes(1);
    expect(onOuterClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "Inner sheet" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Outer sheet" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOuterClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("moves focus into the dialog on open and restores it to the trigger on close", async () => {
    const user = userEvent.setup();
    render(<FocusHarness />);
    const trigger = screen.getByRole("button", { name: "Open sheet" });

    await user.click(trigger);
    expect(screen.getByRole("heading", { name: "Focus trap" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Close Focus trap" }));
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("traps Tab focus inside the dialog, wrapping in both directions", () => {
    render(<FocusHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Open sheet" }));

    const dialog = screen.getByRole("dialog", { name: "Focus trap" });
    const closeBtn = screen.getByRole("button", { name: "Close Focus trap" });
    const firstInner = within(dialog).getByRole("button", { name: "First inner" });
    const footerBtn = within(dialog).getByRole("button", { name: "Footer button" });

    // Initial focus lands on the heading, which is not a tabbable stop.
    expect(screen.getByRole("heading", { name: "Focus trap" })).toHaveFocus();

    // Tab from outside the tabbable set focuses the first focusable in the panel.
    fireEvent.keyDown(document, { key: "Tab" });
    expect(closeBtn).toHaveFocus();

    // Tab from the last focusable wraps back to the first.
    footerBtn.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(closeBtn).toHaveFocus();

    // Shift+Tab from the first focusable wraps to the last.
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(footerBtn).toHaveFocus();

    // Sanity: a normal Tab in the middle of the list does not steal focus.
    firstInner.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(firstInner).toHaveFocus();
  });

  it("locks body scroll while open, ref-counts stacked sheets, and restores on close", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SimpleSheet open={false} onClose={jest.fn()} />);
    expect(document.body.style.overflow).not.toBe("hidden");

    rerender(<SimpleSheet open onClose={jest.fn()} />);
    expect(document.body.style.overflow).toBe("hidden");

    rerender(<SimpleSheet open={false} onClose={jest.fn()} />);
    expect(document.body.style.overflow).toBe("");

    // Two open sheets: closing one keeps the lock, closing both restores it.
    render(<TwoSheetHarness />);
    expect(document.body.style.overflow).toBe("hidden");
    await user.click(screen.getByRole("button", { name: "Close Sheet A" }));
    expect(document.body.style.overflow).toBe("hidden");
    await user.click(screen.getByRole("button", { name: "Close Sheet B" }));
    expect(document.body.style.overflow).toBe("");
  });

  it("never unlocks scroll for a sheet that mounts with open={false}", () => {
    render(
      <>
        <SimpleSheet open onClose={jest.fn()} title="Already open" />
        <SimpleSheet open={false} onClose={jest.fn()} title="Still closed" />
      </>,
    );
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.queryByRole("dialog", { name: "Still closed" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Already open" })).toBeInTheDocument();
  });

  // jsdom lacks window.PointerEvent (falls back to Event without clientY); MouseEvent carries clientY.
  function touchPointer(type: string, clientY: number): Event {
    const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
    Object.defineProperties(ev, {
      pointerId: { value: 1 },
      pointerType: { value: "touch" },
    });
    return ev;
  }

  it("dismisses via handle when tracked drag distance passes 90px even if pointerup Y regresses", () => {
    const onClose = jest.fn();
    render(<SimpleSheet open onClose={onClose} title="Drag test" />);
    const handle = document.querySelector(".cursor-grab") as HTMLDivElement;
    expect(handle).not.toBeNull();

    fireEvent(handle, touchPointer("pointerdown", 100));
    fireEvent(handle, touchPointer("pointermove", 250));
    // pointerup arrives at a lower Y (coalesced pointermove regression) — furthest tracked dy (150) wins
    fireEvent(handle, touchPointer("pointerup", 110));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("resets drag on pointercancel without dismissing", () => {
    const onClose = jest.fn();
    render(<SimpleSheet open onClose={onClose} title="Cancel drag" />);
    const handle = document.querySelector(".cursor-grab") as HTMLDivElement;

    fireEvent(handle, touchPointer("pointerdown", 100));
    fireEvent(handle, touchPointer("pointermove", 240));
    fireEvent(handle, touchPointer("pointercancel", 240));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Cancel drag" })).toBeInTheDocument();
  });
});

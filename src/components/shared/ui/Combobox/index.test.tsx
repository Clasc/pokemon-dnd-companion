import { useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Combobox } from "./index";
import type { NamedResource } from "@/lib/pokeapi";

const OPTIONS: NamedResource[] = [
  { id: 25, slug: "pikachu", label: "Pikachu" },
  { id: 122, slug: "mr-mime", label: "Mr Mime" },
];

function Harness({
  initialValue = "",
  options = OPTIONS,
  onChange,
  onSelectOption,
  onKeyDown,
}: {
  initialValue?: string;
  options?: NamedResource[];
  onChange?: (value: string) => void;
  onSelectOption?: (option: NamedResource) => void;
  onKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div onKeyDown={onKeyDown}>
      <Combobox
        id="test-combobox"
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange?.(next);
        }}
        options={options}
        onSelectOption={onSelectOption}
        aria-label="Search species"
      />
      <button type="button">Outside button</button>
    </div>
  );
}

describe("Combobox", () => {
  it("filters options while typing with space/hyphen-insensitive matching", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const input = screen.getByRole("combobox", { name: "Search species" });
    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Pikachu" })).toBeInTheDocument();

    // "mr m" matches the hyphenated slug "mr-mime" / label "Mr Mime" — spaces and
    // hyphens normalize to the same lookup key.
    await user.type(input, "mr m");
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Mr Mime" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Pikachu" })).toBeNull();
  });

  it("shows the matching option for an already-selected free-text value", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="mr mime" options={[OPTIONS[1]]} />);

    const input = screen.getByRole("combobox", { name: "Search species" });
    await user.click(input);

    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Mr Mime" })).toBeInTheDocument();
  });

  it("highlights with ArrowDown (aria-activedescendant + aria-selected) and selects with Enter", () => {
    const onChange = jest.fn();
    const onSelectOption = jest.fn();
    render(<Harness onChange={onChange} onSelectOption={onSelectOption} />);

    const input = screen.getByRole("combobox", { name: "Search species" });
    act(() => {
      input.focus();
    });
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).not.toHaveAttribute("aria-activedescendant");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant", "test-combobox-listbox-opt-0");
    expect(screen.getByRole("option", { name: "Pikachu" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("option", { name: "Mr Mime" })).toHaveAttribute(
      "aria-selected",
      "false",
    );

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false); // default prevented
    expect(onChange).toHaveBeenLastCalledWith("Pikachu");
    expect(onSelectOption).toHaveBeenCalledWith(OPTIONS[0]);
    expect(input).toHaveValue("Pikachu");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input).toHaveFocus();
  });

  it("does not swallow Enter when no option is highlighted", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox", { name: "Search species" });
    act(() => {
      input.focus();
    });
    expect(input).toHaveAttribute("aria-expanded", "true");

    // true = event.defaultPrevented stayed false, so a surrounding form can still submit.
    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(true);
  });

  it("consumes Escape only while the list is open so an enclosing Sheet stays put", () => {
    const parentSpy = jest.fn();
    render(<Harness onKeyDown={parentSpy} />);
    const input = screen.getByRole("combobox", { name: "Search species" });

    act(() => {
      input.focus();
    });
    expect(input).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(input, { key: "Escape", bubbles: true });
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(parentSpy).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Escape", bubbles: true });
    expect(parentSpy).toHaveBeenCalledTimes(1);
  });

  it("selects an option on click, refocusing the input", () => {
    const onChange = jest.fn();
    const onSelectOption = jest.fn();
    render(<Harness onChange={onChange} onSelectOption={onSelectOption} />);
    const input = screen.getByRole("combobox", { name: "Search species" });
    act(() => {
      input.focus();
    });

    fireEvent.click(screen.getByRole("option", { name: "Mr Mime" }));
    expect(onSelectOption).toHaveBeenCalledWith({ id: 122, slug: "mr-mime", label: "Mr Mime" });
    expect(onChange).toHaveBeenLastCalledWith("Mr Mime");
    expect(input).toHaveValue("Mr Mime");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input).toHaveFocus();
  });

  it("passes typed free text straight through to onChange", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);

    const input = screen.getByRole("combobox", { name: "Search species" });
    await user.click(input);
    await user.type(input, "custom mon");

    expect(onChange).toHaveBeenLastCalledWith("custom mon");
    expect(input).toHaveValue("custom mon");
    // Free-text helper row offers the custom value instead of only canned suggestions.
    expect(screen.getByText(/custom mon/)).toBeInTheDocument();
  });
});

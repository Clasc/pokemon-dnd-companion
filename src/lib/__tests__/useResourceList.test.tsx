import { useState } from "react";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useResourceList } from "@/lib/useResourceList";
import { clearPokeapiCache } from "@/lib/pokeapi";
import { Combobox } from "@/components/shared/ui/Combobox";

const originalFetch = global.fetch;

function jsonResponse(data: unknown): Response {
  return { ok: true, status: 200, json: () => Promise.resolve(data) } as unknown as Response;
}

function Harness() {
  const { options, loading, loadError } = useResourceList("species", true);
  const [value, setValue] = useState("");
  return (
    <Combobox
      id="species"
      value={value}
      onChange={setValue}
      options={options}
      loading={loading}
      loadError={loadError}
      aria-label="Species"
    />
  );
}

beforeEach(() => {
  clearPokeapiCache();
  window.localStorage.clear();
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe("useResourceList loading state", () => {
  it("reports loading and shows spinner/'Loading suggestions…' during an uncached fetch, not empty results", async () => {
    let resolveFetch!: (res: Response) => void;
    global.fetch = jest.fn(
      () => new Promise<Response>((resolve) => { resolveFetch = resolve; }),
    ) as unknown as typeof fetch;

    render(<Harness />);
    const user = userEvent.setup();
    const input = screen.getByRole("combobox", { name: "Species" });
    await user.click(input);

    expect(screen.getByText("Loading suggestions…")).toBeInTheDocument();
    expect(screen.queryByText("No suggestions available.")).toBeNull();
    expect(screen.getByTestId("combobox-spinner")).toBeInTheDocument();

    await act(async () => {
      resolveFetch(
        jsonResponse({
          results: [{ name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" }],
        }),
      );
    });

    expect(await screen.findByRole("option", { name: "Pikachu" })).toBeInTheDocument();
    expect(screen.queryByTestId("combobox-spinner")).toBeNull();
  });

  it("clears loading and surfaces the offline hint when fetch fails without cache", async () => {
    global.fetch = jest.fn(() => Promise.reject(new Error("network down"))) as unknown as typeof fetch;

    render(<Harness />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: "Species" }));

    expect(await screen.findByText(/Offline — you can still type a name manually\./)).toBeInTheDocument();
    expect(screen.queryByTestId("combobox-spinner")).toBeNull();
  });
});

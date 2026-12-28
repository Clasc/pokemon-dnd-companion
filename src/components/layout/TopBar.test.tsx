import { render, screen, within } from "@testing-library/react";
import { TopBar } from "./TopBar";
import { ToastProvider } from "@/components/shared/Toast";

let mockPathname: string | null = "/";

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

function renderTopBar(pathname: string | null) {
  mockPathname = pathname;
  return render(
    <ToastProvider>
      <TopBar />
    </ToastProvider>,
  );
}

afterEach(() => {
  mockPathname = "/";
});

describe("TopBar — navigation", () => {
  it("renders one Primary nav with Session, Reference, and Rules links", () => {
    renderTopBar("/rules");

    const navs = screen.getAllByRole("navigation", { name: "Primary" });
    expect(navs).toHaveLength(1);
    const links = within(navs[0]).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Session", "Reference", "Rules"]);
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/", "/reference", "/rules"]);
  });

  it.each([
    ["/", "Session"],
    ["/reference", "Reference"],
    ["/rules", "Rules"],
  ] as Array<[string, string]>)("sets aria-current='page' only on %s's %s link", (path, activeLabel) => {
    renderTopBar(path);

    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = within(nav).getAllByRole("link");
    for (const link of links) {
      if (link.textContent === activeLabel) {
        expect(link).toHaveAttribute("aria-current", "page");
      } else {
        expect(link).not.toHaveAttribute("aria-current");
      }
    }
  });
});

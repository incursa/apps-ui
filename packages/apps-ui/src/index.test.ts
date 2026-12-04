// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerAppsUi, showAppsToast } from "./index";

describe("apps ui custom elements", () => {
  beforeEach(() => { document.body.innerHTML = ""; registerAppsUi(); });
  it("switches tabs and panels with standard aria state", () => {
    document.body.innerHTML = `<apps-tabs><div role="tablist"><button id="a" role="tab" aria-controls="pa" aria-selected="true">A</button><button id="b" role="tab" aria-controls="pb">B</button></div><section id="pa" role="tabpanel">A</section><section id="pb" role="tabpanel">B</section></apps-tabs>`;
    const second = document.querySelector<HTMLButtonElement>("#b")!; second.click();
    expect(second.getAttribute("aria-selected")).toBe("true"); expect(document.querySelector<HTMLElement>("#pa")!.hidden).toBe(true); expect(document.querySelector<HTMLElement>("#pb")!.hidden).toBe(false);
  });
  it("renders and expires toast events", () => {
    vi.useFakeTimers(); document.body.innerHTML = `<apps-toast-region></apps-toast-region>`; showAppsToast({ message: "Saved", duration: 10 });
    expect(document.querySelector(".apps-toast")?.textContent).toBe("Saved"); vi.advanceTimersByTime(11); expect(document.querySelector(".apps-toast")).toBeNull(); vi.useRealTimers();
  });
  it("sorts a native table without replacing its semantics", () => {
    document.body.innerHTML = `<apps-sortable-table><table><thead><tr><th data-sort="name">Name</th></tr></thead><tbody><tr><td>Zed</td></tr><tr><td>Ada</td></tr></tbody></table></apps-sortable-table>`;
    document.querySelector<HTMLElement>("th")!.click(); expect(document.querySelector("tbody tr td")?.textContent).toBe("Ada");
  });
});

import { App } from "@modelcontextprotocol/ext-apps";
import { showAppsToast } from "@incursa/apps-ui";

declare global { interface Window { showcaseMcpApp?: App } }

const insideFrame = window.parent !== window;
if (insideFrame) {
  const app = new App({ name: "incursa-apps-ui-showcase", version: "0.1.0" });
  app.ontoolresult = (result) => {
    document.dispatchEvent(new CustomEvent("showcase-tool-result", { detail: result }));
    showAppsToast({ message: "Data refreshed from tool result", tone: "success" });
  };
  app.onerror = (error) => showAppsToast({ message: error.message, tone: "danger" });
  app.connect().catch((error: Error) => showAppsToast({ message: `Host bridge unavailable: ${error.message}`, tone: "warning" }));
  window.showcaseMcpApp = app;
}

document.addEventListener("click", async (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("[data-demo-save]");
  if (!button) return;
  button.disabled = true;
  try {
    if (button.dataset.fail === "true") throw new Error("Synthetic save failure");
    await new Promise(resolve => setTimeout(resolve, 250));
    showAppsToast({ message: "Synthetic record saved", tone: "success" });
  } catch (error) {
    showAppsToast({ message: (error as Error).message, tone: "danger" });
  } finally { button.disabled = false; }
});

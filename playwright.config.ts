import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: { baseURL: "http://127.0.0.1:5179", trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: {
    command: "dotnet run --project samples/Incursa.Apps.UI.Showcase/Incursa.Apps.UI.Showcase.csproj -f net10.0 -c Release --no-build --urls http://127.0.0.1:5179",
    url: "http://127.0.0.1:5179/health",
    reuseExistingServer: false,
    timeout: 60_000
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } }
  ]
});

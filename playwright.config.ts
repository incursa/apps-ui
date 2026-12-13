/*
 * Copyright (c) Incursa
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { defineConfig, devices } from "@playwright/test";

const packagePort = process.env.APPS_UI_SHOWCASE_PORT;
if (packagePort !== undefined && (!/^[1-9][0-9]{0,4}$/.test(packagePort) || Number(packagePort) > 65535)) {
  throw new Error("Expected a numeric loopback port for the packaged showcase.");
}

export default defineConfig({
  testDir: "tests/browser",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: { baseURL: "http://127.0.0.1:" + (packagePort ?? "5179"), trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: packagePort ? undefined : {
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

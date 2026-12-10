// Copyright (c) Incursa
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

using Incursa.Apps.UI.AspNetCore;
using Incursa.Apps.UI.Showcase;
using ModelContextProtocol.Extensions.Apps;
using ModelContextProtocol.Protocol;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseStaticWebAssets();
builder.Services.AddControllersWithViews();
builder.Services.AddIncursaAppsUi();
builder.Services.AddSingleton<DemoStore>();

builder.Services.AddMcpServer(options =>
    {
        options.ServerInfo = new Implementation { Name = "incursa-apps-ui-showcase", Version = "0.1.0" };
        options.ServerInstructions = "Synthetic UI showcase data only. No ERP or customer data is present.";
        options.Capabilities = new ServerCapabilities { Tools = new(), Resources = new() };
    })
    .WithHttpTransport(options => options.Stateless = true)
    .WithTools<ShowcaseTools>()
    .WithMcpApps()
    .WithRazorMcpApp(new()
    {
        Uri = "ui://incursa-apps-ui/dashboard",
        Name = "incursa-apps-dashboard-ui",
        ViewName = "/Views/Mcp/Dashboard.cshtml",
        Title = "Incursa UI Showcase Dashboard",
        Description = "Interactive synthetic business dashboard rendered from Razor.",
        InlineScriptPaths = ["/js/showcase.js"],
    })
    .WithRazorMcpApp(new()
    {
        Uri = "ui://incursa-apps-ui/gallery",
        Name = "incursa-apps-gallery-ui",
        ViewName = "/Views/Mcp/Gallery.cshtml",
        Title = "Incursa Apps UI Component Gallery",
        Description = "Component gallery rendered from Razor.",
        InlineScriptPaths = ["/js/showcase.js", "/_content/Incursa.Apps.UI.AspNetCore/apps-ui/apps-markdown.js"],
    });

WebApplication app = builder.Build();
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
}

app.UseStaticFiles();
#if NET9_0_OR_GREATER
app.MapStaticAssets();
#endif
app.UseRouting();
app.MapGet("/health", () => Results.Json(new { status = "ok", server = "incursa-apps-ui-showcase", data = "synthetic" }));
app.MapGet("/api/customers", (DemoStore store, string? q, int page = 1, int pageSize = 10) => Results.Json(store.SearchCustomers(q, page, pageSize)));
app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");
app.MapMcp("/mcp");
app.Run();

public partial class Program;

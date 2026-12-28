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

namespace Incursa.Apps.UI.AspNetCore.Tests;

using System.Net;
using System.Text.Json.Nodes;
using Incursa.Apps.UI.AspNetCore;
using Incursa.Apps.UI.Showcase;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using ModelContextProtocol.Client;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using Shouldly;

public sealed class ShowcaseSmokeTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient client;
    private readonly WebApplicationFactory<Program> factory;

    public ShowcaseSmokeTests(WebApplicationFactory<Program> factory)
    {
        this.factory = factory;
        client = factory.CreateClient();
    }

    [Fact]
    public async Task DashboardAndAssetsRender()
    {
        string html = await client.GetStringAsync("/", TestContext.Current.CancellationToken);
        html.ShouldContain("Business dashboard");
        html.ShouldContain("apps-ui.css?v=");
        html.ShouldContain("src=\"/js/showcase.js?v=");
        html.ShouldNotContain("apps-markdown.js");
        (await client.GetAsync("/_content/Incursa.Apps.UI.AspNetCore/apps-ui/apps-ui.css", TestContext.Current.CancellationToken)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task GalleryRendersRazorPrimitivesAndInteractiveWebComponents()
    {
        string html = await client.GetStringAsync("/Home/Gallery", TestContext.Current.CancellationToken);
        html.ShouldContain("<section class=\"apps-card apps-stack\">");
        html.ShouldContain("aria-label=\"Component help\"");
        html.ShouldContain("apps-icon-btn");
        html.ShouldContain("<apps-combobox>");
        html.ShouldContain("<apps-menu>");
        html.ShouldContain("<apps-date-range");
        html.ShouldContain("apps-markdown.js?v=");
        html.ShouldNotContain("<apps-card");
        (await client.GetAsync("/_content/Incursa.Apps.UI.AspNetCore/apps-ui/apps-markdown.js", TestContext.Current.CancellationToken)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task StaticAssetsRenderInProduction()
    {
        await using WebApplicationFactory<Program> productionFactory = factory.WithWebHostBuilder(builder => builder.UseEnvironment("Production"));
        using HttpClient productionClient = productionFactory.CreateClient();
        HttpResponseMessage response = await productionClient.GetAsync(
            "/_content/Incursa.Apps.UI.AspNetCore/apps-ui/apps-ui.css",
            TestContext.Current.CancellationToken);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.ShouldBe("text/css");
    }

    [Fact]
    public async Task HealthAndSyntheticApiAreAvailable()
    {
        string health = await client.GetStringAsync("/health", TestContext.Current.CancellationToken);
        health.ShouldContain("synthetic");
        string customers = await client.GetStringAsync("/api/customers?q=Aster", TestContext.Current.CancellationToken);
        customers.ShouldContain("Aster Works");
    }

    [Fact]
    public async Task RazorMcpResourceIsSelfContained()
    {
        using IServiceScope scope = factory.Services.CreateScope();
        IRazorMcpAppRenderer renderer = scope.ServiceProvider.GetRequiredService<IRazorMcpAppRenderer>();
        string html = await renderer.RenderAsync("/Views/Mcp/Gallery.cshtml", options: new() { InlineScriptPaths = ["/js/showcase.js"] }, cancellationToken: TestContext.Current.CancellationToken);
        html.ShouldContain("<style>");
        html.ShouldContain("<script type=\"module\">");
        html.ShouldNotContain("src=\"/js/showcase.js");
        html.ShouldContain("Apps UI gallery");
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, true)]
    [InlineData(true, false)]
    [InlineData(false, false)]
    public async Task LinkedAssetsHonorSettings(bool styles, bool script)
    {
        await using var configured = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.PostConfigure<AppsUiOptions>(options =>
            {
                options.AssetBasePath = "/a&b\"c";
                options.Version = "a&b";
                options.IncludeStyles = styles;
                options.IncludeScript = script;
            })));
        using IServiceScope scope = configured.Services.CreateScope();
        IRazorMcpAppRenderer renderer = scope.ServiceProvider.GetRequiredService<IRazorMcpAppRenderer>();
        string html = await renderer.RenderAsync("/Views/Mcp/Gallery.cshtml", options: new() { AssetMode = RazorMcpAppAssetMode.Linked }, cancellationToken: TestContext.Current.CancellationToken);
        string expected = (styles ? "<link rel=\"stylesheet\" href=\"/a&amp;b&quot;c/apps-ui.css?v=a%26b\">" : string.Empty)
            + (script ? "<script type=\"module\" src=\"/a&amp;b&quot;c/apps-ui.js?v=a%26b\"></script>" : string.Empty);
        html.ShouldContain("</title>" + expected + "</head>");
        using HttpClient configuredClient = configured.CreateClient();
        string home = await configuredClient.GetStringAsync("/", TestContext.Current.CancellationToken);
        if (expected.Length > 0)
        {
            home.ShouldContain(expected);
        }

        if (!styles)
        {
            home.ShouldNotContain("apps-ui.css");
        }

        if (!script)
        {
            home.ShouldNotContain("apps-ui.js");
        }
    }

    [Fact]
    public async Task InlineAssetsIgnoreLinkedSwitches()
    {
        await using var configured = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.PostConfigure<AppsUiOptions>(options =>
            {
                options.IncludeStyles = false;
                options.IncludeScript = false;
                options.Version = "linked-only";
            })));
        using IServiceScope scope = configured.Services.CreateScope();
        IRazorMcpAppRenderer renderer = scope.ServiceProvider.GetRequiredService<IRazorMcpAppRenderer>();
        string html = await renderer.RenderAsync("/Views/Mcp/Gallery.cshtml", cancellationToken: TestContext.Current.CancellationToken);
        html.ShouldContain("<style>");
        html.ShouldContain("<script type=\"module\">");
        html.ShouldNotContain("?v=linked-only");
    }

    [Fact]
    public async Task LinkedAssetsUseLocalHashes()
    {
        using IServiceScope scope = factory.Services.CreateScope();
        IRazorMcpAppRenderer renderer = scope.ServiceProvider.GetRequiredService<IRazorMcpAppRenderer>();
        string html = await renderer.RenderAsync("/Views/Mcp/Gallery.cshtml", options: new() { AssetMode = RazorMcpAppAssetMode.Linked }, cancellationToken: TestContext.Current.CancellationToken);
        html.ShouldContain("apps-ui.css?v=");
        html.ShouldContain("apps-ui.js?v=");
    }

    [Fact]
    public void OfficialMcpResourcesAreRegistered()
    {
        McpServerResource[] resources = [.. factory.Services.GetServices<McpServerResource>()];
        resources.Length.ShouldBe(2);
        resources.ShouldAllBe(resource => resource.ProtocolResourceTemplate.MimeType == "text/html;profile=mcp-app");
    }

    [Fact]
    public async Task McpListsToolAssociationsAndReturnsResourceMetadataOnListAndRead()
    {
        const string dashboard = "ui://incursa-apps-ui/dashboard";
        const string gallery = "ui://incursa-apps-ui/gallery";
        const string custom = "ui://incursa-apps-ui/custom";
        CancellationToken cancellationToken = TestContext.Current.CancellationToken;
        await using var configured = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddMcpServer().WithRazorMcpApp(new()
            {
                Uri = custom,
                Name = "custom",
                Title = "A & <B>",
                ViewName = "/Views/Mcp/Gallery.cshtml",
                PrefersBorder = false,
                ConnectDomains = ["https://api.example", "https://events.example"],
                ResourceDomains = ["https://images.example"],
            })));
        using HttpClient http = configured.CreateClient();
        await using McpClient mcp = await McpClient.CreateAsync(
            new HttpClientTransport(new() { Endpoint = new Uri(http.BaseAddress!, "/mcp") }, http),
            cancellationToken: cancellationToken);
        var tools = await mcp.ListToolsAsync(cancellationToken: cancellationToken);
        foreach (string name in new[] { "open_business_dashboard", "list_demo_customers", "save_demo_customer", "open_component_gallery" })
        {
            var tool = tools.Single(tool => tool.Name == name).ProtocolTool;
            (tool.Meta?["ui"]?["resourceUri"]?.GetValue<string>()).ShouldBe(name == "open_component_gallery" ? gallery : dashboard);
        }

        var resources = await mcp.ListResourcesAsync(cancellationToken: cancellationToken);
        foreach (string uri in new[] { dashboard, gallery, custom })
        {
            JsonNode expected = JsonNode.Parse(uri == custom
                ? """{"prefersBorder":false,"csp":{"connectDomains":["https://api.example","https://events.example"],"resourceDomains":["https://images.example"]}}"""
                : """{"prefersBorder":true,"csp":{"connectDomains":[],"resourceDomains":[]}}""")!;
            var listed = resources.Single(resource => resource.Uri == uri).ProtocolResource;
            listed.MimeType.ShouldBe("text/html;profile=mcp-app");
            JsonNode.DeepEquals(expected, listed.Meta?["ui"]).ShouldBeTrue();
            var result = await mcp.ReadResourceAsync(uri, cancellationToken: cancellationToken);
            var content = result.Contents.Single().ShouldBeOfType<TextResourceContents>();
            content.Uri.ShouldBe(uri);
            content.MimeType.ShouldBe(listed.MimeType);
            JsonNode.DeepEquals(expected, content.Meta?["ui"]).ShouldBeTrue();
            if (uri == custom)
            {
                content.Text.ShouldContain("<title>A &amp; &lt;B&gt;</title>");
            }
        }
    }

    [Fact]
    public void CustomerToolReturnsStructuredSyntheticData()
    {
        ShowcaseTools tools = new(new DemoStore());
        var result = tools.ListCustomers("Aster");
        result.StructuredContent.HasValue.ShouldBeTrue();
        result.StructuredContent.Value.GetProperty("Total").GetInt32().ShouldBe(1);
    }

    [Fact]
    public void CustomerToolValidatesEditsAndKeepsExistingBusinessFields()
    {
        DemoStore store = new();
        ShowcaseTools tools = new(store);
        tools.SaveCustomer("Invalid", "not-an-email", id: "C-001").IsError.ShouldBe(true);
        tools.SaveCustomer("Duplicate", "finance@bluepeak.example", id: "C-001").IsError.ShouldBe(true);
        tools.SaveCustomer("Missing", "missing@example.test", id: "C-999").IsError.ShouldBe(true);
        var result = tools.SaveCustomer("Aster Updated", "ops@aster.example", "Review", "C-001");
        result.IsError.ShouldNotBe(true);
        store.FindCustomer("C-001").ShouldBe(new Customer("C-001", "Aster Updated", "ops@aster.example", "Review", "West", 12450m));
    }

    [Fact]
    public async Task StandaloneCustomerMutationRequiresAntiforgeryToken()
    {
        using var form = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["Input.Name"] = "Without a token",
            ["Input.Email"] = "no-token@example.test",
            ["Input.Status"] = "Active",
        });
        using HttpResponseMessage response = await client.PostAsync("/Home/NewCustomer", form, TestContext.Current.CancellationToken);
        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }
}

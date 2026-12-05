using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Hosting;
using Shouldly;
using System.Net;
using Microsoft.Extensions.DependencyInjection;
using Incursa.Apps.UI.AspNetCore;
using Incursa.Apps.UI.Showcase;
using ModelContextProtocol.Server;

namespace Incursa.Apps.UI.AspNetCore.Tests;

public sealed class ShowcaseSmokeTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient client;
    private readonly WebApplicationFactory<Program> factory;
    public ShowcaseSmokeTests(WebApplicationFactory<Program> factory) { this.factory = factory; client = factory.CreateClient(); }

    [Fact]
    public async Task DashboardAndAssetsRender()
    {
        string html = await client.GetStringAsync("/", TestContext.Current.CancellationToken);
        html.ShouldContain("Business dashboard");
        html.ShouldContain("apps-ui.css?v=");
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
        html.ShouldNotContain("<apps-card");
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
        html.ShouldNotContain("src=\"/js/showcase.js\"");
        html.ShouldContain("Apps UI gallery");
    }

    [Fact]
    public void OfficialMcpResourcesAreRegistered()
    {
        McpServerResource[] resources = [.. factory.Services.GetServices<McpServerResource>()];
        resources.Length.ShouldBe(2);
        resources.ShouldAllBe(resource => resource.ProtocolResourceTemplate.MimeType == "text/html;profile=mcp-app");
    }

    [Fact]
    public void CustomerToolReturnsStructuredSyntheticData()
    {
        ShowcaseTools tools = new(new DemoStore());
        var result = tools.ListCustomers("Aster");
        result.StructuredContent.HasValue.ShouldBeTrue();
        result.StructuredContent.Value.GetProperty("Total").GetInt32().ShouldBe(1);
    }
}

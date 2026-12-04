using ModelContextProtocol.Extensions.Apps;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using System.ComponentModel;
using System.Text.Json;

namespace Incursa.Apps.UI.Showcase;

[McpServerToolType]
public sealed class ShowcaseTools(DemoStore store)
{
    [McpServerTool(Name = "open_component_gallery")]
    [McpAppUi(ResourceUri = "ui://incursa-apps-ui/gallery")]
    [Description("Open the Incursa Apps UI component gallery.")]
    public static string OpenGallery() => "Opening the component gallery.";

    [McpServerTool(Name = "open_business_dashboard")]
    [McpAppUi(ResourceUri = "ui://incursa-apps-ui/dashboard")]
    [Description("Open the synthetic business dashboard.")]
    public static string OpenDashboard() => "Opening the synthetic business dashboard.";

    [McpServerTool(Name = "list_demo_customers")]
    [McpAppUi(ResourceUri = "ui://incursa-apps-ui/dashboard")]
    [Description("Search deterministic synthetic customer records.")]
    public CallToolResult ListCustomers([Description("Optional name or email query")] string? query = null, int page = 1, int pageSize = 10)
    {
        PagedResult<Customer> result = store.SearchCustomers(query, page, pageSize);
        return Result($"Found {result.Total} synthetic customers.", result);
    }

    [McpServerTool(Name = "save_demo_customer")]
    [McpAppUi(ResourceUri = "ui://incursa-apps-ui/dashboard")]
    [Description("Create or edit a synthetic customer. This never touches production data.")]
    public CallToolResult SaveCustomer(string? id, string name, string email, string status = "Active") =>
        Result("Synthetic customer saved.", store.UpsertCustomer(id, name, email, status));

    [McpServerTool(Name = "reset_demo_data")]
    [Description("Reset the deterministic synthetic showcase records.")]
    public string Reset() { store.Reset(); return "Synthetic showcase data reset."; }

    private static CallToolResult Result<T>(string message, T value) => new()
    {
        Content = [new TextContentBlock { Text = message }],
        StructuredContent = JsonSerializer.SerializeToElement(value),
    };
}

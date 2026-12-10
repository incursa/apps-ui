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

namespace Incursa.Apps.UI.Showcase;

using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using ModelContextProtocol.Extensions.Apps;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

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
    public CallToolResult SaveCustomer(string name, string email, string status = "Active", string? id = null)
    {
        CustomerInput input = new() { Name = name, Email = email, Status = status };
        List<ValidationResult> errors = [];
        if (!Validator.TryValidateObject(input, new ValidationContext(input), errors, validateAllProperties: true))
        {
            return Error(string.Join(" ", errors.Select(error => error.ErrorMessage)));
        }

        CustomerSaveResult result = store.SaveCustomer(id, input);
        return result.Customer is { } saved ? Result("Synthetic customer saved.", saved) : Error(result.Error!);
    }

    [McpServerTool(Name = "reset_demo_data")]
    [Description("Reset the deterministic synthetic showcase records.")]
    public string Reset()
    {
        store.Reset();
        return "Synthetic showcase data reset.";
    }

    private static CallToolResult Result<T>(string message, T value) => new()
    {
        Content = [new TextContentBlock { Text = message }],
        StructuredContent = JsonSerializer.SerializeToElement(value),
    };

    private static CallToolResult Error(string message) => new()
    {
        IsError = true,
        Content = [new TextContentBlock { Text = message }],
    };
}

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

namespace Incursa.Apps.UI.AspNetCore;

using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.DependencyInjection;
using ModelContextProtocol.Extensions.Apps;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

/// <summary>Registers Razor views as MCP App resources.</summary>
public static class McpServerBuilderExtensions
{
    /// <summary>Adds a resource that renders its view in a new service scope on each read. Call after <c>WithMcpApps()</c>.</summary>
    public static IMcpServerBuilder WithRazorMcpApp(this IMcpServerBuilder builder, RazorMcpAppResourceOptions options)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentNullException.ThrowIfNull(options);
        builder.Services.AddSingleton(serviceProvider =>
        {
            McpUiResourceMeta ui = new()
            {
                PrefersBorder = options.PrefersBorder,
                Csp = new McpUiResourceCsp
                {
                    ConnectDomains = [.. options.ConnectDomains],
                    ResourceDomains = [.. options.ResourceDomains],
                },
            };

            // Fixed resources snapshot the template metadata during creation.
            JsonObject meta = new() { ["ui"] = JsonSerializer.SerializeToNode(ui, McpApps.SerializerOptions) };
            return McpServerResource.Create(
                async (RequestContext<ReadResourceRequestParams> request, CancellationToken cancellationToken) =>
                {
                    await using AsyncServiceScope scope = serviceProvider.CreateAsyncScope();
                    IRazorMcpAppRenderer renderer = scope.ServiceProvider.GetRequiredService<IRazorMcpAppRenderer>();
                    string html = await renderer.RenderAsync(
                        options.ViewName,
                        options.Model,
                        new RazorMcpAppRenderOptions
                        {
                            Title = options.Title,
                            AssetMode = options.AssetMode,
                            InlineScriptPaths = options.InlineScriptPaths,
                        },
                        cancellationToken);
                    return new TextResourceContents
                    {
                        Uri = request.Params!.Uri,
                        MimeType = McpApps.HtmlMimeType,
                        Text = html,
                        Meta = meta.DeepClone().AsObject(),
                    };
                },
                new McpServerResourceCreateOptions
                {
                    UriTemplate = options.Uri,
                    Name = options.Name,
                    Title = options.Title,
                    Description = options.Description,
                    Meta = meta,
                    MimeType = McpApps.HtmlMimeType,
                });
        });
        return builder;
    }
}

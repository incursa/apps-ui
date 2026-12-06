using Microsoft.Extensions.DependencyInjection;
using ModelContextProtocol.Extensions.Apps;
using ModelContextProtocol.Server;

namespace Incursa.Apps.UI.AspNetCore;

public static class McpServerBuilderExtensions
{
    public static IMcpServerBuilder WithRazorMcpApp(this IMcpServerBuilder builder, RazorMcpAppResourceOptions options)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentNullException.ThrowIfNull(options);
        builder.Services.AddSingleton(serviceProvider =>
        {
            McpServerResource resource = McpServerResource.Create(
                async (CancellationToken cancellationToken) =>
                {
                    await using AsyncServiceScope scope = serviceProvider.CreateAsyncScope();
                    IRazorMcpAppRenderer renderer = scope.ServiceProvider.GetRequiredService<IRazorMcpAppRenderer>();
                    return await renderer.RenderAsync(options.ViewName, options.Model, new RazorMcpAppRenderOptions
                    {
                        Title = options.Title,
                        AssetMode = options.AssetMode,
                        InlineScriptPaths = options.InlineScriptPaths,
                    }, cancellationToken);
                },
                new McpServerResourceCreateOptions
                {
                    UriTemplate = options.Uri,
                    Name = options.Name,
                    Title = options.Title,
                    Description = options.Description,
                    MimeType = McpApps.HtmlMimeType,
                });

            return McpApps.SetResourceUi(resource, new McpUiResourceMeta
            {
                PrefersBorder = options.PrefersBorder,
                Csp = new McpUiResourceCsp
                {
                    ConnectDomains = [.. options.ConnectDomains],
                    ResourceDomains = [.. options.ResourceDomains],
                },
            });
        });
        return builder;
    }
}

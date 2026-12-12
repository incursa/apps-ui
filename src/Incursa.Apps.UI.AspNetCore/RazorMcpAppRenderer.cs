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

using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.Razor;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Mvc.ViewEngines;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

/// <summary>Renders an MVC view as an HTML document using a new HTTP context and the current service scope.</summary>
public sealed class RazorMcpAppRenderer(
    IRazorViewEngine viewEngine,
    ITempDataProvider tempDataProvider,
    IServiceProvider services,
    IWebHostEnvironment environment,
    IOptions<AppsUiOptions> assetOptions) : IRazorMcpAppRenderer
{
    /// <inheritdoc/>
    public async Task<string> RenderAsync(string viewName, object? model = null, RazorMcpAppRenderOptions? options = null, CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(viewName);
        options ??= new RazorMcpAppRenderOptions();
        DefaultHttpContext httpContext = new() { RequestServices = services };
        ActionContext actionContext = new(httpContext, new RouteData(), new ActionDescriptor());
        ViewEngineResult result = viewEngine.GetView(null, viewName, isMainPage: true);
        if (!result.Success)
        {
            result = viewEngine.FindView(actionContext, viewName, isMainPage: true);
        }

        if (!result.Success)
        {
            throw new InvalidOperationException($"Razor view '{viewName}' was not found. Searched: {string.Join(", ", result.SearchedLocations ?? [])}");
        }

        await using StringWriter writer = new();
        ViewDataDictionary viewData = new(new EmptyModelMetadataProvider(), new ModelStateDictionary()) { Model = model };
        foreach ((string key, object? value) in options.ViewData)
        {
            viewData[key] = value;
        }

        TempDataDictionary tempData = new(httpContext, tempDataProvider);
        ViewContext viewContext = new(actionContext, result.View, viewData, tempData, writer, new HtmlHelperOptions());
        await result.View.RenderAsync(viewContext);
        cancellationToken.ThrowIfCancellationRequested();

        string body = writer.ToString();
        string title = HtmlEncoder.Default.Encode(options.Title ?? "Incursa App");
        string assets = options.AssetMode switch
        {
            RazorMcpAppAssetMode.Inline => await BuildInlineAssetsAsync(options, cancellationToken),
            RazorMcpAppAssetMode.Linked => AppsUiAssetsTagHelper.RenderLinked(assetOptions.Value, services.GetRequiredService<IFileVersionProvider>()),
            _ => string.Empty,
        };
        return $"<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>{title}</title>{assets}</head><body class=\"apps-scope\">{body}</body></html>";
    }

    private async Task<string> BuildInlineAssetsAsync(RazorMcpAppRenderOptions options, CancellationToken cancellationToken)
    {
        string basePath = assetOptions.Value.AssetBasePath.Trim('/');
        string css = await ReadAssetAsync($"{basePath}/apps-ui.css", cancellationToken);
        StringBuilder assets = new($"<style>{css.Replace("</style", "<\\/style", StringComparison.OrdinalIgnoreCase)}</style>");
        foreach (string path in new[] { $"{basePath}/apps-ui.js" }.Concat(options.InlineScriptPaths))
        {
            string script = await ReadAssetAsync(path.TrimStart('/'), cancellationToken);
            assets.Append("<script type=\"module\">")
                .Append(script.Replace("</script", "<\\/script", StringComparison.OrdinalIgnoreCase))
                .Append("</script>");
        }

        return assets.ToString();
    }

    private async Task<string> ReadAssetAsync(string path, CancellationToken cancellationToken)
    {
        Microsoft.Extensions.FileProviders.IFileInfo file = environment.WebRootFileProvider.GetFileInfo(path);
        if (!file.Exists)
        {
            throw new InvalidOperationException($"Static asset '{path}' was not found. Build browser assets before rendering inline MCP resources.");
        }

        await using Stream stream = file.CreateReadStream();
        using StreamReader reader = new(stream);
        return await reader.ReadToEndAsync(cancellationToken);
    }
}

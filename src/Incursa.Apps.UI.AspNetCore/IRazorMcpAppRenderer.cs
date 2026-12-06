namespace Incursa.Apps.UI.AspNetCore;

/// <summary>Renders an MVC or Razor view to a self-contained MCP App HTML document.</summary>
public interface IRazorMcpAppRenderer
{
    Task<string> RenderAsync(string viewName, object? model = null, RazorMcpAppRenderOptions? options = null, CancellationToken cancellationToken = default);
}

public sealed class RazorMcpAppRenderOptions
{
    public RazorMcpAppAssetMode AssetMode { get; set; } = RazorMcpAppAssetMode.Inline;
    public string? Title { get; set; }
    public IReadOnlyDictionary<string, object?> ViewData { get; set; } = new Dictionary<string, object?>();
    public IReadOnlyList<string> InlineScriptPaths { get; set; } = [];
}

public enum RazorMcpAppAssetMode { Inline, Linked, None }

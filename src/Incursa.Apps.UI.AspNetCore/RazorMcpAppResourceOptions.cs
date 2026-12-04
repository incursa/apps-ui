namespace Incursa.Apps.UI.AspNetCore;

public sealed class RazorMcpAppResourceOptions
{
    public required string Uri { get; init; }
    public required string Name { get; init; }
    public required string ViewName { get; init; }
    public string? Title { get; init; }
    public string? Description { get; init; }
    public object? Model { get; init; }
    public bool PrefersBorder { get; init; } = true;
    public RazorMcpAppAssetMode AssetMode { get; init; } = RazorMcpAppAssetMode.Inline;
    public IReadOnlyList<string> InlineScriptPaths { get; init; } = [];
    public IReadOnlyList<string> ConnectDomains { get; init; } = [];
    public IReadOnlyList<string> ResourceDomains { get; init; } = [];
}

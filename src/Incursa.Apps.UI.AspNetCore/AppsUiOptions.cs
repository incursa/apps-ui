namespace Incursa.Apps.UI.AspNetCore;

/// <summary>Controls asset registration for the Incursa Apps UI static web assets.</summary>
public sealed class AppsUiOptions
{
    public string AssetBasePath { get; set; } = "/_content/Incursa.Apps.UI.AspNetCore/apps-ui";
    public string? Version { get; set; }
    public bool IncludeStyles { get; set; } = true;
    public bool IncludeScript { get; set; } = true;
}

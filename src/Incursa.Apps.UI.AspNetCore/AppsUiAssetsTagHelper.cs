using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.Options;
using System.Text.Encodings.Web;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-ui-assets")]
public sealed class AppsUiAssetsTagHelper(
    IOptions<AppsUiOptions> options,
    IFileVersionProvider fileVersionProvider) : TagHelper
{
    /// <summary>Includes the optional Markdown renderer.</summary>
    public bool Markdown { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        AppsUiOptions value = options.Value;
        string stylesPath = VersionPath($"{value.AssetBasePath}/apps-ui.css", value.Version);
        string scriptPath = VersionPath($"{value.AssetBasePath}/apps-ui.js", value.Version);
        string markdownPath = Markdown ? VersionPath($"{value.AssetBasePath}/apps-markdown.js", value.Version) : string.Empty;
        output.TagName = null;
        output.Content.SetHtmlContent(
            (value.IncludeStyles ? $"<link rel=\"stylesheet\" href=\"{HtmlEncoder.Default.Encode(stylesPath)}\">" : string.Empty) +
            (value.IncludeScript ? $"<script type=\"module\" src=\"{HtmlEncoder.Default.Encode(scriptPath)}\"></script>" : string.Empty) +
            (Markdown ? $"<script type=\"module\" src=\"{HtmlEncoder.Default.Encode(markdownPath)}\"></script>" : string.Empty));
    }

    private string VersionPath(string path, string? version) => string.IsNullOrWhiteSpace(version)
        ? fileVersionProvider.AddFileVersionToPath(PathString.Empty, path)
        : $"{path}?v={UrlEncoder.Default.Encode(version)}";
}

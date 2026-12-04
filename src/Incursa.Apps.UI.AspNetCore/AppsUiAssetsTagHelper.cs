using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.Options;
using System.Text.Encodings.Web;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-ui-assets")]
public sealed class AppsUiAssetsTagHelper(IOptions<AppsUiOptions> options) : TagHelper
{
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        AppsUiOptions value = options.Value;
        string suffix = string.IsNullOrWhiteSpace(value.Version) ? string.Empty : $"?v={UrlEncoder.Default.Encode(value.Version)}";
        output.TagName = null;
        output.Content.SetHtmlContent(
            (value.IncludeStyles ? $"<link rel=\"stylesheet\" href=\"{HtmlEncoder.Default.Encode(value.AssetBasePath)}/apps-ui.css{suffix}\">" : string.Empty) +
            (value.IncludeScript ? $"<script type=\"module\" src=\"{HtmlEncoder.Default.Encode(value.AssetBasePath)}/apps-ui.js{suffix}\"></script>" : string.Empty));
    }
}

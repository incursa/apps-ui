using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-badge")]
public sealed class AppsBadgeTagHelper : TagHelper
{
    public string? Tone { get; set; }
    public string? Size { get; set; }
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "span";
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-badge {existing.Value}" : "apps-badge");
        if (!string.IsNullOrWhiteSpace(Tone)) output.Attributes.SetAttribute("data-tone", Tone);
        if (!string.IsNullOrWhiteSpace(Size)) output.Attributes.SetAttribute("data-size", Size);
    }
}

using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-button")]
public sealed class AppsButtonTagHelper : TagHelper
{
    public string Variant { get; set; } = "primary";
    public string? Tone { get; set; }
    public string? Size { get; set; }
    public string Type { get; set; } = "button";
    public bool Disabled { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "button";
        output.Attributes.SetAttribute("type", Type);
        output.Attributes.SetAttribute("class", MergeClass(output, "apps-btn"));
        output.Attributes.SetAttribute("data-variant", Variant);
        if (!string.IsNullOrWhiteSpace(Tone)) output.Attributes.SetAttribute("data-tone", Tone);
        if (!string.IsNullOrWhiteSpace(Size)) output.Attributes.SetAttribute("data-size", Size);
        if (Disabled) output.Attributes.SetAttribute("disabled", "disabled");
    }

    private static string MergeClass(TagHelperOutput output, string required) =>
        output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"{required} {existing.Value}" : required;
}

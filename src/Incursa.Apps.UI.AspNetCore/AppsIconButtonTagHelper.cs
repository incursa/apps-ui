using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-icon-button")]
public sealed class AppsIconButtonTagHelper : TagHelper
{
    [HtmlAttributeName("label")]
    public string Label { get; set; } = string.Empty;
    public string Variant { get; set; } = "secondary";
    public string? Tone { get; set; }
    public string? Size { get; set; }
    public string Type { get; set; } = "button";
    public bool Disabled { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        if (string.IsNullOrWhiteSpace(Label)) throw new InvalidOperationException("apps-icon-button requires a non-empty label attribute.");
        output.TagName = "button";
        output.Attributes.SetAttribute("type", Type);
        output.Attributes.SetAttribute("aria-label", Label);
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-btn apps-icon-btn {existing.Value}" : "apps-btn apps-icon-btn");
        output.Attributes.SetAttribute("data-variant", Variant);
        if (!string.IsNullOrWhiteSpace(Tone)) output.Attributes.SetAttribute("data-tone", Tone);
        if (!string.IsNullOrWhiteSpace(Size)) output.Attributes.SetAttribute("data-size", Size);
        if (Disabled) output.Attributes.SetAttribute("disabled", "disabled");
    }
}

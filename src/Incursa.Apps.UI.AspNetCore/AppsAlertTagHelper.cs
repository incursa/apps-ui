using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-alert")]
public sealed class AppsAlertTagHelper : TagHelper
{
    public string Tone { get; set; } = "info";
    public string? Role { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.Attributes.SetAttribute("class", MergeClass(output, "apps-alert"));
        output.Attributes.SetAttribute("data-tone", Tone);
        output.Attributes.SetAttribute("role", Role ?? (Tone == "danger" ? "alert" : "status"));
    }

    private static string MergeClass(TagHelperOutput output, string required) =>
        output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"{required} {existing.Value}" : required;
}

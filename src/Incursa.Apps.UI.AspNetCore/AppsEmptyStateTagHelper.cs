using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-empty-state")]
public sealed class AppsEmptyStateTagHelper : TagHelper
{
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-empty {existing.Value}" : "apps-empty");
    }
}

using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-field")]
public sealed class AppsFieldTagHelper : TagHelper
{
    [HtmlAttributeName("as")]
    public string Element { get; set; } = "div";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        string element = Element.ToLowerInvariant();
        if (element is not ("div" or "label" or "fieldset")) throw new InvalidOperationException("apps-field supports as=div, label, or fieldset.");
        output.TagName = element;
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-field {existing.Value}" : "apps-field");
        output.Attributes.RemoveAll("as");
    }
}

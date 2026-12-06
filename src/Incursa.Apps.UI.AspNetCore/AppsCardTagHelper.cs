using Microsoft.AspNetCore.Razor.TagHelpers;

namespace Incursa.Apps.UI.AspNetCore;

[HtmlTargetElement("apps-card")]
public sealed class AppsCardTagHelper : TagHelper
{
    private static readonly HashSet<string> AllowedElements = new(StringComparer.OrdinalIgnoreCase) { "div", "section", "article", "aside" };

    [HtmlAttributeName("as")]
    public string Element { get; set; } = "div";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        if (!AllowedElements.Contains(Element)) throw new InvalidOperationException($"Unsupported apps-card element '{Element}'. Use div, section, article, or aside.");
        output.TagName = Element.ToLowerInvariant();
        output.Attributes.SetAttribute("class", MergeClass(output, "apps-card"));
        output.Attributes.RemoveAll("as");
    }

    private static string MergeClass(TagHelperOutput output, string required) =>
        output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"{required} {existing.Value}" : required;
}

// Copyright (c) Incursa
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

namespace Incursa.Apps.UI.AspNetCore;

using Microsoft.AspNetCore.Razor.TagHelpers;

/// <summary>Groups related content in a styled container.</summary>
[HtmlTargetElement("apps-card")]
public sealed class AppsCardTagHelper : TagHelper
{
    private static readonly HashSet<string> AllowedElements = new(StringComparer.OrdinalIgnoreCase) { "div", "section", "article", "aside" };

    /// <summary>Gets or sets the element selected by the <c>as</c> attribute. Use div (default), article, section or aside.</summary>
    [HtmlAttributeName("as")]
    public string Element { get; set; } = "div";

    /// <inheritdoc/>
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        if (!AllowedElements.Contains(Element))
        {
            throw new InvalidOperationException($"Unsupported apps-card element '{Element}'. Use div, section, article, or aside.");
        }

        output.TagName = Element.ToLowerInvariant();
        output.Attributes.SetAttribute("class", MergeClass(output, "apps-card"));
        output.Attributes.RemoveAll("as");
    }

    private static string MergeClass(TagHelperOutput output, string required) =>
        output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"{required} {existing.Value}" : required;
}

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

/// <summary>Groups a form control with its label, hints or validation messages.</summary>
[HtmlTargetElement("apps-field")]
public sealed class AppsFieldTagHelper : TagHelper
{
    /// <summary>Gets or sets the element selected by the <c>as</c> attribute. Use div (default), label or fieldset.</summary>
    [HtmlAttributeName("as")]
    public string Element { get; set; } = "div";

    /// <inheritdoc/>
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        string element = Element.ToLowerInvariant();
        if (element is not ("div" or "label" or "fieldset"))
        {
            throw new InvalidOperationException("apps-field supports as=div, label, or fieldset.");
        }

        output.TagName = element;
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-field {existing.Value}" : "apps-field");
        output.Attributes.RemoveAll("as");
    }
}

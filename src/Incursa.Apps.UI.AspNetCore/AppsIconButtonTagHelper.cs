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

/// <summary>Renders a native button with an accessible name for its icon.</summary>
[HtmlTargetElement("apps-icon-button")]
public sealed class AppsIconButtonTagHelper : TagHelper
{
    /// <summary>Gets or sets the required, nonempty accessible name for the button.</summary>
    [HtmlAttributeName("label")]
    public string Label { get; set; } = string.Empty;

    /// <summary>Gets or sets the button style. The default is <c>secondary</c>.</summary>
    public string Variant { get; set; } = "secondary";

    /// <summary>Gets or sets the optional color tone.</summary>
    public string? Tone { get; set; }

    /// <summary>Gets or sets the optional size token.</summary>
    public string? Size { get; set; }

    /// <summary>Gets or sets the native button type. Set to <c>submit</c> to submit a form.</summary>
    public string Type { get; set; } = "button";

    /// <summary>Gets or sets a value indicating whether the button is disabled.</summary>
    public bool Disabled { get; set; }

    /// <inheritdoc/>
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        if (string.IsNullOrWhiteSpace(Label))
        {
            throw new InvalidOperationException("apps-icon-button requires a non-empty label attribute.");
        }

        output.TagName = "button";
        output.Attributes.SetAttribute("type", Type);
        output.Attributes.SetAttribute("aria-label", Label);
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-btn apps-icon-btn {existing.Value}" : "apps-btn apps-icon-btn");
        output.Attributes.SetAttribute("data-variant", Variant);
        if (!string.IsNullOrWhiteSpace(Tone))
        {
            output.Attributes.SetAttribute("data-tone", Tone);
        }

        if (!string.IsNullOrWhiteSpace(Size))
        {
            output.Attributes.SetAttribute("data-size", Size);
        }

        if (Disabled)
        {
            output.Attributes.SetAttribute("disabled", "disabled");
        }
    }
}

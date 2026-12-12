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

/// <summary>Renders a short label as a styled span.</summary>
[HtmlTargetElement("apps-badge")]
public sealed class AppsBadgeTagHelper : TagHelper
{
    /// <summary>Gets or sets the optional color tone.</summary>
    public string? Tone { get; set; }

    /// <summary>Gets or sets the optional size token.</summary>
    public string? Size { get; set; }

    /// <inheritdoc/>
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "span";
        output.Attributes.SetAttribute("class", output.Attributes.TryGetAttribute("class", out TagHelperAttribute? existing) ? $"apps-badge {existing.Value}" : "apps-badge");
        if (!string.IsNullOrWhiteSpace(Tone))
        {
            output.Attributes.SetAttribute("data-tone", Tone);
        }

        if (!string.IsNullOrWhiteSpace(Size))
        {
            output.Attributes.SetAttribute("data-size", Size);
        }
    }
}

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

/// <summary>Renders an alert or status message in a native div.</summary>
[HtmlTargetElement("apps-alert")]
public sealed class AppsAlertTagHelper : TagHelper
{
    /// <summary>Gets or sets the message tone. The default is <c>info</c>.</summary>
    public string Tone { get; set; } = "info";

    /// <summary>Gets or sets the ARIA role. By default, danger uses alert and other tones use status.</summary>
    public string? Role { get; set; }

    /// <inheritdoc/>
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

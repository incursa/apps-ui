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

using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.Options;

/// <summary>Adds versioned stylesheet and module links to the layout where <c>&lt;apps-ui-assets /&gt;</c> appears.</summary>
[HtmlTargetElement("apps-ui-assets")]
public sealed class AppsUiAssetsTagHelper(
    IOptions<AppsUiOptions> options,
    IFileVersionProvider fileVersionProvider) : TagHelper
{
    /// <summary>Gets or sets a value indicating whether to include the optional Markdown renderer.</summary>
    public bool Markdown { get; set; }

    /// <inheritdoc/>
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = null;
        output.Content.SetHtmlContent(RenderLinked(options.Value, fileVersionProvider, Markdown));
    }

    internal static string RenderLinked(AppsUiOptions value, IFileVersionProvider provider, bool markdown = false)
    {
        string VersionPath(string path, string? version) => string.IsNullOrWhiteSpace(version)
            ? provider.AddFileVersionToPath(PathString.Empty, path)
            : $"{path}?v={UrlEncoder.Default.Encode(version)}";

        string stylesPath = VersionPath($"{value.AssetBasePath}/apps-ui.css", value.Version);
        string scriptPath = VersionPath($"{value.AssetBasePath}/apps-ui.js", value.Version);
        string markdownPath = markdown ? VersionPath($"{value.AssetBasePath}/apps-markdown.js", value.Version) : string.Empty;
        return
            (value.IncludeStyles ? $"<link rel=\"stylesheet\" href=\"{HtmlEncoder.Default.Encode(stylesPath)}\">" : string.Empty) +
            (value.IncludeScript ? $"<script type=\"module\" src=\"{HtmlEncoder.Default.Encode(scriptPath)}\"></script>" : string.Empty) +
            (markdown ? $"<script type=\"module\" src=\"{HtmlEncoder.Default.Encode(markdownPath)}\"></script>" : string.Empty);
    }
}

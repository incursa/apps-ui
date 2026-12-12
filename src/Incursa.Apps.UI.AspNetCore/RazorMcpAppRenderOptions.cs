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

/// <summary>Configures the HTML document produced by <see cref="IRazorMcpAppRenderer"/>.</summary>
public sealed class RazorMcpAppRenderOptions
{
    /// <summary>Gets or sets the asset delivery mode. The default is inline.</summary>
    public RazorMcpAppAssetMode AssetMode { get; set; } = RazorMcpAppAssetMode.Inline;

    /// <summary>Gets or sets the document title.</summary>
    public string? Title { get; set; }

    /// <summary>Gets or sets additional values copied into the Razor view data.</summary>
    public IReadOnlyDictionary<string, object?> ViewData { get; set; } = new Dictionary<string, object?>();

    /// <summary>Gets or sets web root paths of additional modules to embed, in order, in inline mode.</summary>
    public IReadOnlyList<string> InlineScriptPaths { get; set; } = [];
}

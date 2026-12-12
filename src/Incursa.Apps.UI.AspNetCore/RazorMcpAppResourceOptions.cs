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

/// <summary>Describes a Razor view exposed to MCP clients as an HTML resource.</summary>
public sealed class RazorMcpAppResourceOptions
{
    /// <summary>Gets the resource URI referenced by the associated tool, such as <c>ui://example/dashboard</c>.</summary>
    public required string Uri { get; init; }

    /// <summary>Gets the resource name advertised to MCP clients.</summary>
    public required string Name { get; init; }

    /// <summary>Gets the Razor view name or application-relative path, including the .cshtml extension for explicit paths.</summary>
    public required string ViewName { get; init; }

    /// <summary>Gets the document title.</summary>
    public string? Title { get; init; }

    /// <summary>Gets the resource description advertised to clients.</summary>
    public string? Description { get; init; }

    /// <summary>Gets the model shared across resource reads. Use a thread-safe value without per-user state.</summary>
    public object? Model { get; init; }

    /// <summary>Gets a value indicating whether the host should draw a border around the resource.</summary>
    public bool PrefersBorder { get; init; } = true;

    /// <summary>Gets the asset delivery mode. The default is inline.</summary>
    public RazorMcpAppAssetMode AssetMode { get; init; } = RazorMcpAppAssetMode.Inline;

    /// <summary>Gets web root paths of additional modules to embed, in order, in inline mode.</summary>
    public IReadOnlyList<string> InlineScriptPaths { get; init; } = [];

    /// <summary>Gets the origins the embedded app needs for network connections. The default list is empty.</summary>
    public IReadOnlyList<string> ConnectDomains { get; init; } = [];

    /// <summary>Gets the origins allowed for external resources such as images or fonts. The default list is empty.</summary>
    public IReadOnlyList<string> ResourceDomains { get; init; } = [];
}

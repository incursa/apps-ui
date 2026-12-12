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

/// <summary>Controls asset registration for the Incursa Apps UI static web assets.</summary>
public sealed class AppsUiOptions
{
    /// <summary>Gets or sets the base path for styles and scripts. Inline rendering requires a path under the web root.</summary>
    public string AssetBasePath { get; set; } = "/_content/Incursa.Apps.UI.AspNetCore/apps-ui";

    /// <summary>Gets or sets the linked asset version. Leave unset to use local file hashes when available.</summary>
    public string? Version { get; set; }

    /// <summary>Gets or sets a value indicating whether to link the stylesheet. Defaults to true.</summary>
    public bool IncludeStyles { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether to link the main browser module. Defaults to true.</summary>
    public bool IncludeScript { get; set; } = true;
}

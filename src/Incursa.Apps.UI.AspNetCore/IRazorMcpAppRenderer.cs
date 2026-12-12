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

/// <summary>Renders an MVC or Razor view to a self-contained MCP App HTML document.</summary>
public interface IRazorMcpAppRenderer
{
    /// <summary>Renders the named view with the supplied model and document options. Disable the view layout to avoid nesting HTML documents.</summary>
    Task<string> RenderAsync(string viewName, object? model = null, RazorMcpAppRenderOptions? options = null, CancellationToken cancellationToken = default);
}

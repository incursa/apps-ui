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

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

/// <summary>Registers Incursa Apps UI services for ASP.NET Core.</summary>
public static class ServiceCollectionExtensions
{
    /// <summary>Registers asset options and a scoped <see cref="IRazorMcpAppRenderer"/>. Register MVC views or Razor Pages separately.</summary>
    public static IServiceCollection AddIncursaAppsUi(this IServiceCollection services, Action<AppsUiOptions>? configure = null)
    {
        ArgumentNullException.ThrowIfNull(services);
        services.AddOptions<AppsUiOptions>();
        if (configure is not null)
        {
            services.Configure(configure);
        }

        services.TryAddScoped<IRazorMcpAppRenderer, RazorMcpAppRenderer>();
        return services;
    }
}

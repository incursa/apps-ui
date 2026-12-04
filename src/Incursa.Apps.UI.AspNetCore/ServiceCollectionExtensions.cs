using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.DependencyInjection;

namespace Incursa.Apps.UI.AspNetCore;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddIncursaAppsUi(this IServiceCollection services, Action<AppsUiOptions>? configure = null)
    {
        ArgumentNullException.ThrowIfNull(services);
        services.AddOptions<AppsUiOptions>();
        if (configure is not null) services.Configure(configure);
        services.TryAddScoped<IRazorMcpAppRenderer, RazorMcpAppRenderer>();
        return services;
    }
}

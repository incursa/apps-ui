using System.ComponentModel.DataAnnotations;

namespace Incursa.Apps.UI.Showcase;

public sealed class CustomerInput
{
    [Required, StringLength(100)]
    public string Name { get; set; } = "";

    [Required, StringLength(254), EmailAddress]
    public string Email { get; set; } = "";

    [Required, RegularExpression("Active|Review|Paused", ErrorMessage = "Select a supported status.")]
    public string Status { get; set; } = "Active";

    public static CustomerInput From(Customer customer) =>
        new() { Name = customer.Name, Email = customer.Email, Status = customer.Status };
}

public sealed record CustomerEditor(Customer? Customer, CustomerInput Input);

public sealed record CustomerDashboard(
    PagedResult<Customer> Results,
    string? Query,
    string Sort,
    bool Descending,
    int CustomerCount,
    IReadOnlyList<Project> Projects,
    IReadOnlyList<DemoTask> Tasks,
    IReadOnlyList<Invoice> Invoices)
{
    public int PageCount => Math.Max(1, (Results.Total + Results.PageSize - 1) / Results.PageSize);
}

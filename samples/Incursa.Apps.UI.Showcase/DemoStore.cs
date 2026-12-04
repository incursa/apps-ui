namespace Incursa.Apps.UI.Showcase;

public sealed record Customer(string Id, string Name, string Email, string Status, string Region, decimal Balance);
public sealed record Project(string Id, string CustomerId, string Name, string Status, int CompletedTasks, int TotalTasks);
public sealed record DemoTask(string Id, string ProjectId, string Title, string Status, DateOnly DueDate);
public sealed record Invoice(string Id, string CustomerId, DateOnly Date, DateOnly DueDate, decimal Amount, string Status);
public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total);

public sealed class DemoStore
{
    private readonly object gate = new();
    private List<Customer> customers = [];
    private List<Project> projects = [];
    private List<DemoTask> tasks = [];
    private List<Invoice> invoices = [];

    public DemoStore() => Reset();
    public IReadOnlyList<Customer> Customers { get { lock (gate) return [.. customers]; } }
    public IReadOnlyList<Project> Projects { get { lock (gate) return [.. projects]; } }
    public IReadOnlyList<DemoTask> Tasks { get { lock (gate) return [.. tasks]; } }
    public IReadOnlyList<Invoice> Invoices { get { lock (gate) return [.. invoices]; } }

    public PagedResult<Customer> SearchCustomers(string? query, int page, int pageSize)
    {
        page = Math.Max(1, page); pageSize = Math.Clamp(pageSize, 1, 50);
        lock (gate)
        {
            IEnumerable<Customer> filtered = customers;
            if (!string.IsNullOrWhiteSpace(query)) filtered = filtered.Where(x => x.Name.Contains(query, StringComparison.OrdinalIgnoreCase) || x.Email.Contains(query, StringComparison.OrdinalIgnoreCase));
            Customer[] materialized = [.. filtered.OrderBy(x => x.Name)];
            return new PagedResult<Customer>([.. materialized.Skip((page - 1) * pageSize).Take(pageSize)], page, pageSize, materialized.Length);
        }
    }

    public Customer UpsertCustomer(string? id, string name, string email, string status)
    {
        lock (gate)
        {
            Customer value = new(id ?? $"C-{customers.Count + 1:000}", name, email, status, "North America", 0m);
            int index = customers.FindIndex(x => x.Id == value.Id);
            if (index >= 0) customers[index] = value; else customers.Add(value);
            return value;
        }
    }

    public void Reset()
    {
        lock (gate)
        {
            customers =
            [
                new("C-001", "Aster Works", "ops@aster.example", "Active", "West", 12450m),
                new("C-002", "Blue Peak Labs", "finance@bluepeak.example", "Active", "Central", 8300m),
                new("C-003", "Cedar & Stone", "hello@cedarstone.example", "Review", "East", 2140m),
                new("C-004", "Delta Civic", "ap@deltacivic.example", "Paused", "West", 0m),
                new("C-005", "Evergreen Transit", "team@evergreen.example", "Active", "North", 19750m),
            ];
            projects =
            [
                new("P-101", "C-001", "Field Operations Portal", "On track", 18, 24),
                new("P-102", "C-002", "Invoice Modernization", "At risk", 7, 16),
                new("P-103", "C-005", "Service Analytics", "On track", 11, 12),
            ];
            tasks =
            [
                new("T-1", "P-101", "Validate mobile navigation", "In progress", new DateOnly(2026, 12, 8)),
                new("T-2", "P-102", "Review exception workflow", "Blocked", new DateOnly(2026, 12, 6)),
                new("T-3", "P-103", "Approve dashboard copy", "Ready", new DateOnly(2026, 12, 10)),
            ];
            invoices =
            [
                new("INV-1001", "C-001", new DateOnly(2026, 11, 15), new DateOnly(2026, 12, 15), 12450m, "Open"),
                new("INV-1002", "C-002", new DateOnly(2026, 11, 20), new DateOnly(2026, 12, 20), 8300m, "Open"),
                new("INV-1003", "C-005", new DateOnly(2026, 10, 22), new DateOnly(2026, 11, 22), 19750m, "Overdue"),
            ];
        }
    }
}

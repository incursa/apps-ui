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

namespace Incursa.Apps.UI.Showcase;

public sealed class DemoStore
{
    private readonly object gate = new();
    private List<Customer> customers = [];
    private List<Project> projects = [];
    private List<DemoTask> tasks = [];
    private List<Invoice> invoices = [];
    private int nextCustomerNumber;

    public DemoStore() => Reset();

    public IReadOnlyList<Customer> Customers
    {
        get
        {
            lock (gate)
            {
                return [.. customers];
            }
        }
    }

    public IReadOnlyList<Project> Projects
    {
        get
        {
            lock (gate)
            {
                return [.. projects];
            }
        }
    }

    public IReadOnlyList<DemoTask> Tasks
    {
        get
        {
            lock (gate)
            {
                return [.. tasks];
            }
        }
    }

    public IReadOnlyList<Invoice> Invoices
    {
        get
        {
            lock (gate)
            {
                return [.. invoices];
            }
        }
    }

    public Customer? FindCustomer(string id)
    {
        lock (gate)
        {
            return customers.Find(x => x.Id == id);
        }
    }

    public PagedResult<Customer> SearchCustomers(string? query, int page, int pageSize, string sort = "name", bool descending = false)
    {
        pageSize = Math.Clamp(pageSize, 1, 50);
        query = query?.Trim();
        lock (gate)
        {
            IEnumerable<Customer> filtered = customers;
            if (!string.IsNullOrWhiteSpace(query))
            {
                filtered = filtered.Where(x => x.Name.Contains(query, StringComparison.OrdinalIgnoreCase) || x.Email.Contains(query, StringComparison.OrdinalIgnoreCase));
            }

            IOrderedEnumerable<Customer> ordered = sort switch
            {
                "status" => Order(filtered, x => x.Status, descending, StringComparer.OrdinalIgnoreCase),
                "region" => Order(filtered, x => x.Region, descending, StringComparer.OrdinalIgnoreCase),
                "balance" => Order(filtered, x => x.Balance, descending),
                _ => Order(filtered, x => x.Name, descending, StringComparer.OrdinalIgnoreCase),
            };
            Customer[] materialized = [.. ordered.ThenBy(x => x.Id, StringComparer.Ordinal)];
            page = Math.Clamp(page, 1, Math.Max(1, (materialized.Length + pageSize - 1) / pageSize));
            return new PagedResult<Customer>([.. materialized.Skip((page - 1) * pageSize).Take(pageSize)], page, pageSize, materialized.Length);
        }
    }

    public CustomerSaveResult SaveCustomer(string? id, CustomerInput input)
    {
        lock (gate)
        {
            int index = id is null ? -1 : customers.FindIndex(x => x.Id == id);
            if (id is not null && index < 0)
            {
                return new(null, "Customer not found.");
            }

            string email = input.Email.Trim();
            if (customers.Any(x => x.Id != id && x.Email.Equals(email, StringComparison.OrdinalIgnoreCase)))
            {
                return new(null, "A customer already uses that email.");
            }

            Customer value;
            if (index >= 0)
            {
                value = customers[index] with { Name = input.Name.Trim(), Email = email, Status = input.Status };
                customers[index] = value;
            }
            else
            {
                value = new($"C-{nextCustomerNumber++:000}", input.Name.Trim(), email, input.Status, "North America", 0m);
                customers.Add(value);
            }

            return new(value, null);
        }
    }

    public bool UpdateTask(string id, string status)
    {
        if (status is not ("Ready" or "In progress" or "Blocked" or "Done"))
        {
            return false;
        }

        lock (gate)
        {
            int index = tasks.FindIndex(task => task.Id == id);
            if (index < 0)
            {
                return false;
            }

            DemoTask task = tasks[index];
            int delta = (status == "Done" ? 1 : 0) - (task.Status == "Done" ? 1 : 0);
            int projectIndex = projects.FindIndex(project => project.Id == task.ProjectId);
            if (delta != 0 && projectIndex >= 0)
            {
                Project project = projects[projectIndex];
                projects[projectIndex] = project with { CompletedTasks = project.CompletedTasks + delta };
            }

            tasks[index] = task with { Status = status };
            return true;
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
            nextCustomerNumber = customers.Count + 1;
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

    private static IOrderedEnumerable<Customer> Order<TKey>(
        IEnumerable<Customer> source, Func<Customer, TKey> key, bool descending, IComparer<TKey>? comparer = null) =>
        descending ? source.OrderByDescending(key, comparer) : source.OrderBy(key, comparer);
}

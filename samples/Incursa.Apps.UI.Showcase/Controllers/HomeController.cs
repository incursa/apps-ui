using Microsoft.AspNetCore.Mvc;

namespace Incursa.Apps.UI.Showcase.Controllers;

public sealed class HomeController(DemoStore store) : Controller
{
    public IActionResult Index(string? q, int page = 1, string sort = "name", bool descending = false)
    {
        sort = sort is "status" or "region" or "balance" ? sort : "name";
        return View(new CustomerDashboard(store.SearchCustomers(q, page, 3, sort, descending), q, sort, descending,
            store.Customers.Count, store.Projects, store.Tasks, store.Invoices));
    }

    public IActionResult Gallery() => View();

    [HttpGet]
    public IActionResult NewCustomer() => View("Customer", new CustomerEditor(null, new()));

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult NewCustomer([Bind(Prefix = "Input")] CustomerInput input) => Save(null, input);

    [HttpGet]
    public IActionResult Customer(string id)
    {
        Customer? customer = store.FindCustomer(id);
        return customer is null ? NotFound() : View(new CustomerEditor(customer, CustomerInput.From(customer)));
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Customer(string id, [Bind(Prefix = "Input")] CustomerInput input) => Save(id, input);

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult UpdateTask(string id, string status)
    {
        TempData["Feedback"] = store.UpdateTask(id, status) ? "Task updated." : "The task or status could not be updated.";
        return RedirectToAction(nameof(Index), controllerName: null, routeValues: null, fragment: "projects");
    }

    [HttpGet]
    public IActionResult ResetDemo() => View();

    [HttpPost, ValidateAntiForgeryToken, ActionName(nameof(ResetDemo))]
    public IActionResult ConfirmReset()
    {
        store.Reset();
        TempData["Feedback"] = "Demo data reset.";
        return RedirectToAction(nameof(Index));
    }

    private IActionResult Save(string? id, CustomerInput input)
    {
        Customer? existing = id is null ? null : store.FindCustomer(id);
        if (id is not null && existing is null) return NotFound();

        if (ModelState.IsValid)
        {
            CustomerSaveResult result = store.SaveCustomer(id, input);
            if (result.Customer is { } saved)
            {
                TempData["Feedback"] = "Customer saved.";
                return RedirectToAction(nameof(Customer), new { id = saved.Id });
            }
            ModelState.AddModelError("Input.Email", result.Error!);
        }

        return View("Customer", new CustomerEditor(existing, input));
    }

    public IActionResult Error() => Problem("The showcase encountered an error.");
}

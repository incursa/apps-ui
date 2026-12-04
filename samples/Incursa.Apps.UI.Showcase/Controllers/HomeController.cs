using Microsoft.AspNetCore.Mvc;

namespace Incursa.Apps.UI.Showcase.Controllers;

public sealed class HomeController(DemoStore store) : Controller
{
    public IActionResult Index() => View(store);
    public IActionResult Gallery() => View();
    public IActionResult Customer(string id)
    {
        Customer? customer = store.Customers.FirstOrDefault(x => x.Id == id);
        return customer is null ? NotFound() : View(customer);
    }
    public IActionResult Error() => Problem("The showcase encountered an error.");
}

using Microsoft.AspNetCore.Razor.TagHelpers;
using Shouldly;

namespace Incursa.Apps.UI.AspNetCore.Tests;

public sealed class TagHelperTests
{
    [Fact]
    public void ButtonPreservesNativeButtonSemantics()
    {
        AppsButtonTagHelper helper = new() { Type = "submit", Variant = "secondary", Disabled = true };
        TagHelperContext context = new(new TagHelperAttributeList(), new Dictionary<object, object>(), "test");
        TagHelperOutput output = new("apps-button", new TagHelperAttributeList(), (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent()));

        helper.Process(context, output);

        output.TagName.ShouldBe("button");
        output.Attributes["type"].Value.ShouldBe("submit");
        output.Attributes["class"].Value.ToString().ShouldNotBeNull().ShouldContain("apps-btn");
        output.Attributes.ContainsName("disabled").ShouldBeTrue();
    }
}

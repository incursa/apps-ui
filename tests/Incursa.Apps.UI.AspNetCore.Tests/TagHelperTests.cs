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

    [Fact]
    public void CardRendersAConfiguredSemanticElementAndPreservesClasses()
    {
        AppsCardTagHelper helper = new() { Element = "section" };
        TagHelperOutput output = Output("apps-card", new TagHelperAttributeList { { "class", "apps-stack" } });

        helper.Process(Context(), output);

        output.TagName.ShouldBe("section");
        output.Attributes["class"].Value.ToString().ShouldBe("apps-card apps-stack");
    }

    [Fact]
    public void AlertProvidesAnAccessibleDefaultRole()
    {
        AppsAlertTagHelper helper = new() { Tone = "danger" };
        TagHelperOutput output = Output("apps-alert");

        helper.Process(Context(), output);

        output.TagName.ShouldBe("div");
        output.Attributes["role"].Value.ShouldBe("alert");
        output.Attributes["data-tone"].Value.ShouldBe("danger");
    }

    [Fact]
    public void IconButtonRequiresAndRendersAnAccessibleLabel()
    {
        AppsIconButtonTagHelper helper = new() { Label = "Open actions" };
        TagHelperOutput output = Output("apps-icon-button");

        helper.Process(Context(), output);

        output.TagName.ShouldBe("button");
        output.Attributes["aria-label"].Value.ShouldBe("Open actions");
        output.Attributes["class"].Value.ToString().ShouldNotBeNull().ShouldContain("apps-icon-btn");
    }

    private static TagHelperContext Context() => new(new TagHelperAttributeList(), new Dictionary<object, object>(), "test");
    private static TagHelperOutput Output(string name, TagHelperAttributeList? attributes = null) =>
        new(name, attributes ?? new TagHelperAttributeList(), (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent()));
}

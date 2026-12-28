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

namespace Incursa.Apps.UI.AspNetCore.Tests;

using Microsoft.AspNetCore.Razor.TagHelpers;
using Shouldly;

public sealed class TagHelperTests
{
    [Fact]
    public void ButtonPreservesNativeButtonSemantics()
    {
        AppsButtonTagHelper helper = new() { Type = "submit", Variant = "secondary", Disabled = true };
        TagHelperOutput output = Output("apps-button", new TagHelperAttributeList
        {
            { "popovertarget", "details" },
            { "popovertargetaction", "show" },
        });

        helper.Process(Context(), output);

        output.TagName.ShouldBe("button");
        output.Attributes["type"].Value.ShouldBe("submit");
        output.Attributes["popovertarget"].Value.ShouldBe("details");
        output.Attributes["popovertargetaction"].Value.ShouldBe("show");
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
    public void IconButtonRejectsBlankLabels()
    {
        AppsIconButtonTagHelper helper = new() { Label = " " };
        Should.Throw<InvalidOperationException>(() => helper.Process(Context(), Output("apps-icon-button")));
    }

    [Theory]
    [InlineData("sm")]
    [InlineData("md")]
    [InlineData("lg")]
    public void BadgeAndNamedIconButtonRenderTheirSizes(string size)
    {
        AppsBadgeTagHelper badge = new() { Size = size, Tone = "success" };
        TagHelperOutput label = Output("apps-badge");
        badge.Process(Context(), label);
        label.TagName.ShouldBe("span");
        label.Attributes["data-size"].Value.ShouldBe(size);
        label.Attributes["data-tone"].Value.ShouldBe("success");

        AppsIconButtonTagHelper helper = new() { Label = "Open actions", Size = size };
        TagHelperOutput output = Output("apps-icon-button");

        helper.Process(Context(), output);

        output.TagName.ShouldBe("button");
        output.Attributes["aria-label"].Value.ShouldBe("Open actions");
        output.Attributes["data-size"].Value.ShouldBe(size);
        output.Attributes["class"].Value.ToString().ShouldNotBeNull().ShouldContain("apps-icon-btn");
    }

    private static TagHelperContext Context() => new(new TagHelperAttributeList(), new Dictionary<object, object>(), "test");

    private static TagHelperOutput Output(string name, TagHelperAttributeList? attributes = null) =>
        new(name, attributes ?? new TagHelperAttributeList(), (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent()));
}

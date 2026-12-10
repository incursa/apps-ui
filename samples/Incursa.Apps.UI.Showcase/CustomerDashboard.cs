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

# Third-party notices

## OpenAI Apps SDK UI

Incursa Apps UI adapts design-token names, representative values, and behavioral references from `@openai/apps-sdk-ui` 0.2.2 (MIT), reference commit `0f00143c7a639906f1621fe58e1b6be7b5bea46d`. The reference runtime is absent from the distributable bundles. Incursa components are independent and are not official OpenAI components.

```text
Copyright 2025 OpenAI

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the “Software”), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Marked 18.4.0

Marked (MIT) is bundled in `apps-markdown.js`. The full upstream notice, including the Markdown attribution and terms, ships alongside the bundle. [marked-LICENSE.txt](src/Incursa.Apps.UI.AspNetCore/wwwroot/apps-ui/marked-LICENSE.txt)

```text
# License information

## Contribution License Agreement

If you contribute code to this project, you are implicitly allowing your code
to be distributed under the MIT license. You are also implicitly verifying that
all code is your original work. `</legalese>`

## Marked

Copyright (c) 2018+, MarkedJS (https://github.com/markedjs/)
Copyright (c) 2011-2018, Christopher Jeffrey (https://github.com/chjj/)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## Markdown

Copyright © 2004, John Gruber
http://daringfireball.net/
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
* Neither the name “Markdown” nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

This software is provided by the copyright holders and contributors “as is” and any express or implied warranties, including, but not limited to, the implied warranties of merchantability and fitness for a particular purpose are disclaimed. In no event shall the copyright owner or contributors be liable for any direct, indirect, incidental, special, exemplary, or consequential damages (including, but not limited to, procurement of substitute goods or services; loss of use, data, or profits; or business interruption) however caused and on any theory of liability, whether in contract, strict liability, or tort (including negligence or otherwise) arising in any way out of the use of this software, even if advised of the possibility of such damage.
```

## DOMPurify 3.5.1

DOMPurify is dual-licensed under MPL-2.0 or Apache-2.0. Incursa Apps UI distributes it in `apps-markdown.js` under Apache-2.0. [dompurify-LICENSE.txt](src/Incursa.Apps.UI.AspNetCore/wwwroot/apps-ui/dompurify-LICENSE.txt)

## Showcase browser bundle

The showcase's `wwwroot/js/showcase.js` includes these libraries. The npm package and Razor Class Library exclude the showcase bundle.

| Library | Version | License |
| --- | --- | --- |
| `@modelcontextprotocol/ext-apps` | 2.1.0 | MIT in package metadata. The [shipped license](samples/Incursa.Apps.UI.Showcase/wwwroot/js/mcp-LICENSE.txt) also describes the transition to Apache-2.0 and preserves MIT terms where applicable. |
| `@modelcontextprotocol/client` | 2.4.0 | Apache-2.0 in package metadata. The [shipped license](samples/Incursa.Apps.UI.Showcase/wwwroot/js/mcp-LICENSE.txt) also preserves MIT terms where applicable. |
| `@modelcontextprotocol/core` | 2.4.0 | Apache-2.0 in package metadata. The [shipped license](samples/Incursa.Apps.UI.Showcase/wwwroot/js/mcp-LICENSE.txt) also preserves MIT terms where applicable. |
| `zod` | 4.6.7 | [MIT](samples/Incursa.Apps.UI.Showcase/wwwroot/js/zod-LICENSE.txt) |
| `pkce-challenge` | 5.0.2 | [MIT](samples/Incursa.Apps.UI.Showcase/wwwroot/js/pkce-challenge-LICENSE.txt) |

## Showcase photograph

[James Madison Memorial Building - Library of Congress](https://commons.wikimedia.org/wiki/File:James_Madison_Memorial_Building_-_Library_of_Congress_(53831702766).jpg) by Ajay Suresh, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The [resized copy](samples/Incursa.Apps.UI.Showcase/wwwroot/images/madison-building.jpg) appears in the showcase gallery and is distributed only with the sample.

## Dependencies and tooling

- The Razor library references `ModelContextProtocol` and `ModelContextProtocol.Extensions.Apps`, both Apache-2.0. `ModelContextProtocol.Core` is transitive, and the showcase additionally references `ModelContextProtocol.AspNetCore`, both Apache-2.0. The NuGet packages supply their own license metadata and notices.
- Transitive NuGet runtime packages use MIT. They include `Microsoft.Extensions.AI.Abstractions`, the `Microsoft.Extensions` caching, configuration, dependency injection, diagnostics, file provider, hosting, and logging abstractions, `Microsoft.Extensions.Options`, `Microsoft.Extensions.Primitives`, `System.Diagnostics.DiagnosticSource`, `System.IO.Pipelines`, `System.Net.ServerSentEvents`, `System.Text.Encodings.Web`, and `System.Text.Json`. `Microsoft.AspNetCore.App` is a framework reference. The NuGet package declares its runtime dependencies and excludes their assemblies and source.
- TypeScript, esbuild, Vitest, Playwright, happy-dom, axe-core, StyleCop, and the NuGet test dependencies are development tools. Their source and binaries are excluded from the redistributed packages and browser bundles.

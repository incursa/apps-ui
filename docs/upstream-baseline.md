# Upstream baseline and provenance

The implementation was reviewed against these pinned sources. Update pins intentionally and rerun visual, accessibility, package, and host qualification.

| Upstream | Pin used | License | Use |
| --- | --- | --- | --- |
| `openai/apps-sdk-ui` | `0f00143c7a639906f1621fe58e1b6be7b5bea46d`, package `0.2.2` | MIT | Token names/values, component inventory, variants, focus and keyboard reference |
| `openai/openai-apps-sdk-examples` | `18cc38e78a968712c357bacdc3c79fead5bfc6b4`, workspace `5.0.16` | ISC | Versioned standalone UI-resource bundling and gallery patterns |
| `openai/mcp-extensions` | `39f91ad0bdf1435aadb879172ab2467d0e97cead`, `marketplace-latest` | MIT | OpenAI extension boundary and Bits & Bolts reference behavior |
| `modelcontextprotocol/ext-apps` | `87bcdc8cb626d214917f7485595169d1540db61d`, package `2.1.0` | MIT metadata with Apache-2.0 transition terms | Browser bridge used directly by the showcase |
| `modelcontextprotocol/csharp-sdk` | `77d62a99a04aa4f5aef7659ada8234cc6c202dd4` | MIT | Current Apps extension source/API reference |
| NuGet MCP packages | `2.4.1` | Apache-2.0 | Coordinated runtime baseline shared with `incursa/openai-mcp-dotnet` |

`@openai/apps-sdk-ui` is a React component package with React and Tailwind peer dependencies. Its exported CSS and source token layers are useful references, but its component JavaScript cannot be consumed directly without React. Incursa therefore adapts the design-token vocabulary and observable behavior into prefixed CSS and native elements instead of shipping React.

`@modelcontextprotocol/ext-apps` exports a framework-neutral `App` entrypoint alongside optional React entrypoints. The showcase imports the framework-neutral entrypoint. It is not copied into the visual package.

The current OpenAI Apps SDK UI inventory contains Alert, AppsSDKUIProvider, Avatar, Badge, Button, Checkbox, CodeBlock, DatePicker, DateRangePicker, EmptyMessage, Icon, Image, Indicator, Input, Markdown, Menu, Popover, RadioGroup, SegmentedControl, Select, SelectControl, ShimmerText, Slider, Switch, TagInput, Textarea, TextLink, Tooltip, and Transition families. Business-application components beyond that list are Incursa additions and are not claimed as exact upstream counterparts.

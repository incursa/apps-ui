# Upstream baseline and provenance

The implementation was reviewed against these pinned sources. Update pins intentionally and rerun visual, accessibility, package, and host qualification.

| Upstream | Review pin | License | Use |
| --- | --- | --- | --- |
| `openai/apps-sdk-ui` | `0f00143c7a639906f1621fe58e1b6be7b5bea46d`, package `0.2.2` | MIT | Token names/values, component inventory, variants, focus and keyboard reference |
| `openai/openai-apps-sdk-examples` | `18cc38e78a968712c357bacdc3c79fead5bfc6b4`, workspace `5.0.16` | `package.json` declares ISC. The repository `LICENSE` contains MIT terms. | Versioned standalone UI-resource bundling and gallery patterns |
| `openai/mcp-extensions` | `39f91ad0bdf1435aadb879172ab2467d0e97cead` | Apache-2.0 | OpenAI extension boundary and Bits & Bolts reference behavior |
| `modelcontextprotocol/ext-apps` | `87bcdc8cb626d214917f7485595169d1540db61d`, package `2.1.0` | MIT metadata with Apache-2.0 transition terms | Framework-neutral browser bridge reference |
| `modelcontextprotocol/csharp-sdk` | `77d62a99a04aa4f5aef7659ada8234cc6c202dd4` | Mixed MIT and Apache-2.0 transition terms in the pinned `LICENSE` | Apps extension source and API reference |

The table identifies source snapshots. The `marketplace-latest` tag can move. Published package metadata identifies the revisions used to build the runtime dependencies.

- The showcase uses npm `@modelcontextprotocol/ext-apps` 2.1.0. Its registry `gitHead` is `6cc763a8291b1fbbca8e3844efbcea1b9162b5a5`.
- The MCP NuGet packages at 2.4.1 declare Apache-2.0. The `ModelContextProtocol.Extensions.Apps` package records repository commit `668a3f817e379f3b74353328ea75b9ac476c56eb`.

`@openai/apps-sdk-ui` is a React component package with React and Tailwind peer dependencies. Its exported CSS and source token layers are useful references, but its component JavaScript cannot be consumed directly without React. Incursa therefore adapts the design-token vocabulary and observable behavior into prefixed CSS and native elements instead of shipping React.

`@modelcontextprotocol/ext-apps` exports a framework-neutral `App` entrypoint alongside optional React entrypoints. The showcase imports the framework-neutral entrypoint. It is not copied into the visual package.

The current OpenAI Apps SDK UI inventory contains Alert, AppsSDKUIProvider, Avatar, Badge, Button, Checkbox, CodeBlock, DatePicker, DateRangePicker, EmptyMessage, Icon, Image, Indicator, Input, Markdown, Menu, Popover, RadioGroup, SegmentedControl, Select, SelectControl, ShimmerText, Slider, Switch, TagInput, Textarea, TextLink, Tooltip, and Transition families. Business-application components beyond that list are Incursa additions and are not claimed as exact upstream counterparts.

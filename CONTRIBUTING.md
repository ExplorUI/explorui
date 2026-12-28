# Contributing

Before proposing a change, state the authoring or reader use case and what the new component can and cannot establish. Preserve strict versioned schemas and add tests for invalid references, limits, escaping and deterministic behaviour. Avoid runtime dependencies, arbitrary authored execution and network-enabled components. Keep accessible native controls and meaningful static fallback content.

Run `npm run validate`, `npm test` and `npm run demo`. Browser changes need a real-browser test, keyboard and mobile-width checks and light/dark verification. For the optional smoke harness, install Playwright as a development-only tool and its Chromium binary. The package remains private until release approval.

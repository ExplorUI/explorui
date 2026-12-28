# ExplorUI

<a href="https://explorui.dev/"><img src="brand/explorui-logo.png" alt="ExplorUI logo" width="112"></a>

[![Licence: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE) [![Status: alpha](https://img.shields.io/badge/status-alpha-orange)](RELEASE.md) [![Runtime dependencies: 0](https://img.shields.io/badge/runtime_dependencies-0-brightgreen)](package.json) [![CI](https://img.shields.io/github/actions/workflow/status/ExplorUI/explorui/ci.yml?branch=main)](https://github.com/ExplorUI/explorui/actions/workflows/ci.yml)

[![npm alpha](https://img.shields.io/npm/v/explorui/alpha)](https://www.npmjs.com/package/explorui) [![npm monthly downloads](https://img.shields.io/npm/dm/explorui)](https://www.npmjs.com/package/explorui)

**Don't just read. Explore.**

ExplorUI is a small, dependency-free JavaScript library for turning authored, versioned JSON into interactive research, educational and technical documents. Readers can change assumptions, inspect evidence and explore models locally. Ordinary text remains available without JavaScript.

**Status:** alpha. Check the [npm registry](https://www.npmjs.com/package/explorui) for published versions. The implementation was extracted from CirriusTech's interactive research publishing prototype. Do not rely on the current API or schema vocabulary as stable until a release is reviewed.

## Documentation

[explorui.dev](https://explorui.dev) — live documentation, examples and playground.

The repository includes a standalone documentation site with 27 live examples, a JSON playground, quick-start guides and a schema reference. Build it with `npm run site` and serve `dist/`; Netlify configuration is included. No analytics or runtime services.

## First five minutes

Install the published alpha from npm:

```sh
npm install --save-exact explorui@0.1.0-alpha.0
```

Import `validate` and `render` from `explorui` in your browser bundler and the stylesheet from `explorui/styles.css`. Verify the bundler serves the logo relative to the module. For a no-build site, copy the installed package's `src/` directory and `brand/explorui-logo.png` to the same public package directory as described below. The Git checkout also works independently of npm publication.

Clone the repository and run the checks (Node 20+):

```sh
npm run validate
npm test
npm run demo
python3 -m http.server 8000
```

Open `http://localhost:8000/examples/`. All 27 examples use synthetic data or illustrative public-standard scenarios. The catalogue is static HTML with text fallback; after loading, the interactive components need no network requests.

Use the library directly from a trusted module script:

```js
import { validate, render } from './src/index.mjs';

const spec = {
  schemaVersion: 1,
  type: 'parameter-calculator',
  title: 'Example',
  summary: 'Multiply two bounded inputs.',
  fallback: ['Default result: 6 units.'],
  operation: 'product',
  inputs: [
    { id: 'a', label: 'A', min: 0, max: 10, initial: 2 },
    { id: 'b', label: 'B', min: 0, max: 10, initial: 3 }
  ],
  unit: 'units'
};

validate(spec);
render(document.querySelector('#interactive'), spec);
```

Serve the upstream `brand/explorui-logo.png` alongside `src/`. The renderer adds one linked page credit; static generators can supply their own accessible link with `data-explorui-credit` to retain it without JavaScript. Supply an empty mount element inside a container with class `explorui`, link `src/explorui.css`, and provide meaningful static fallback in the surrounding HTML. The optional `src/mount.mjs` adapter loads base64 UTF-8 JSON from `data-explorui` attributes. See `scripts/build-demo.mjs` for a complete safe encoding example. Do not convert untrusted document text into HTML.

## Catalogue

| v1 | v2 |
| --- | --- |
| Requirements explorer | Chart (bar, line, scatter, stacked, pre-binned histogram) |
| Evidence timeline | Sortable, filterable data table |
| Dependency graph | Heatmap |
| Trust-boundary simulator | Weighted decision matrix |
| Protocol state explorer | Quiz and flashcards |
| Parameter calculator | Tabs, carousel, comparison panels |
| | Sequence and architecture explorers |
| | Tree explorer and code comparison |
| | Fixed function plots and shared-state dashboard |

The 19 types use two strict, checked-in JSON Schemas plus semantic validation. JSON Schema alone does not establish references, graph invariants, consistent dimensions or research correctness. Incompatible specification changes require a new version. Existing v1 and v2 examples are compatibility fixtures.

## Architecture

- `src/interactive-core.mjs`, `src/interactive-v2-core.mjs`: validation and deterministic evaluation; no DOM dependency.
- `src/interactive-renderer.mjs`, `src/interactive-v2-views.mjs`: trusted DOM/SVG rendering.
- `src/index.mjs`: explicit API; importing it has no mounting side effects.
- `src/mount.mjs`: optional generic HTML adapter.
- `src/explorui.css`: scoped styling; override `--explorui-accent`, `--explorui-surface`, `--explorui-control`, `--explorui-text`, `--explorui-muted`. Use `data-theme="dark"` on the component for dark defaults.
- `schemas/`: versioned structural schemas.
- `examples/`: catalogue and authoring fixtures.

Hugo-specific mounting, RSS and conditional loading remain owned by the host site. No Hugo dependency, external runtime package, network access, backend or model inference is needed by the core.

## What it is not

ExplorUI is not an application code generator, arbitrary HTML/JavaScript renderer, sandbox, policy engine or proof system. It models only the operations explicitly described in its versioned vocabulary. Authors remain responsible for sound research, evidence and fallback content. See [SECURITY.md](SECURITY.md).

Browser and accessibility validation are release gates. Node tests exercise validation and evaluation; the optional Playwright harness uses a stricter CSP and tests representative controls, offline behaviour and no-JS fallbacks. It does not establish full WCAG conformance. CI is supplied but must run successfully before release.

## Licensing

The public source is licensed under Apache-2.0. The public package follows the same Apache-2.0 licence. Review the [release gates](https://github.com/ExplorUI/explorui/blob/main/RELEASE.md) before publishing. No third-party runtime code is included.

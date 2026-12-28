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

## Quick start: install from npm

Requires Node 20+ and npm to install the library. No Git checkout, bundler or backend is needed. In a terminal (Linux/macOS or a POSIX shell):

```sh
mkdir explorui-demo && cd explorui-demo
npm init -y
npm install --save-exact --ignore-scripts explorui@0.1.0-alpha.0
mkdir -p public/explorui/brand
cp -R node_modules/explorui/src public/explorui/
cp node_modules/explorui/brand/explorui-logo.png public/explorui/brand/
cp node_modules/explorui/LICENSE public/explorui/
```

Commit your `package-lock.json` and use `npm ci --ignore-scripts` for reproducible builds. Serve only the copied assets, never the whole `node_modules` directory.

Create `public/index.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <title>Workshop seats</title>
  <link rel="stylesheet" href="./explorui/src/explorui.css">
</head>
<body>
  <main>
    <section class="explorui">
      <h1>Workshop seats</h1>
      <div id="mount"></div>
      <p>Static explanation: 2 workshops × 10 seats = 20 seats.</p>
    </section>
    <a class="explorui-credit" data-explorui-credit href="https://explorui.dev/">
      <img src="./explorui/brand/explorui-logo.png" alt="" width="32" height="32">
      Powered by ExplorUI
    </a>
  </main>
  <script type="module" src="./example.mjs"></script>
</body>
</html>
```

Create `public/example.mjs`:

```js
import { validate, render } from './explorui/src/index.mjs';

const spec = {
  schemaVersion: 1,
  type: 'parameter-calculator',
  title: 'Workshop seats',
  summary: 'Estimate capacity for multiple workshops.',
  fallback: ['2 workshops × 10 seats = 20 seats.'],
  operation: 'product',
  inputs: [
    { id: 'workshops', label: 'Workshops', min: 0, max: 20, initial: 2 },
    { id: 'seats', label: 'Seats per workshop', min: 0, max: 100, initial: 10 }
  ],
  unit: 'seats'
};

render(document.querySelector('#mount'), validate(spec));
```

Run a local HTTP server (requires Python 3):

```sh
python3 -m http.server 8000 --directory public
```

Open [http://localhost:8000](http://localhost:8000). Change Workshops to 3 and Seats per workshop to 15; the result is 45 seats. Disable JavaScript and the static explanation and linked logo remain. The exact two source files are in [examples/npm-quickstart](examples/npm-quickstart/).

### If your project already has a browser bundler

Install the same pinned npm package. Use the same specification and mount element, but replace the first import in the browser entry module with:

```js
import { validate, render } from 'explorui';
import 'explorui/styles.css';
```

Keep the section, mount, and static explanation in your HTML or framework template. Let your host bundle the stylesheet and call `render` after the mount exists. Do not use bare package imports in an unbundled browser module. Ensure your bundler emits the relative logo asset, or supply a static linked credit using the exported logo at `explorui/logo.png`. With React, Vue or Svelte, keep DOM ownership of the empty mount with ExplorUI and manage its lifecycle in the host.

### Hugo and other static site generators

Install with npm, mount only `node_modules/explorui/src/`, the logo and licence under `/explorui/`, and validate specifications against the package at build time. [The Hugo guide](https://explorui.dev/docs/#hugo) includes the exact mounts and the optional Git-submodule alternative.

### Develop or inspect upstream Git source

If you want the full example catalogue, source tests or to contribute (Node 20+, Git and Python 3):

```sh
git clone https://github.com/ExplorUI/explorui.git
cd explorui
npm run validate
npm test
npm run site
python3 -m http.server 8000 --directory dist
```

Open [http://localhost:8000](http://localhost:8000). All 27 examples use synthetic data or illustrative public-standard scenarios. The optional `src/mount.mjs` adapter mounts base64-encoded UTF-8 JSON. Keep the author-provided static explanation and never treat untrusted document text as HTML.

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

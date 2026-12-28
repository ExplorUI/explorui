# Alpha release gate

ExplorUI is an early alpha. Use the `alpha` dist-tag for prereleases. The initial registry publication also set `latest`; it is not a stable release. The API and schema vocabulary are not yet stable. Confirm the registry state before publishing; versions cannot be overwritten.

## Published releases

- [0.1.0-alpha.0 on npm](https://www.npmjs.com/package/explorui/v/0.1.0-alpha.0) · [GitHub prerelease](https://github.com/ExplorUI/explorui/releases/tag/v0.1.0-alpha.0) · source commit `a17cd516847e458e80a344020f2a1b27dab52586`. Registry integrity matched the reviewed package. Both `alpha` and `latest` initially resolve to this alpha; there is no stable release. No GitHub OIDC provenance is claimed for the initial manual publication.

## Release review checklist

- [ ] Review source provenance and Apache-2.0 attribution (CirriusTech PR 50 and ExplorUI extraction).
- [ ] Confirm the project name and trademark screening.
- [ ] Review the package contents and version; check [CI](https://github.com/ExplorUI/explorui/actions/workflows/ci.yml).
- [ ] Review accessibility limitations. Keyboard, touch and screen-reader conformance have not been fully audited; do not claim WCAG conformance.
- [ ] Approve public distribution of the exact reviewed revision.

The publishable package contains only runtime source, logo, schemas, package metadata, security guidance, README and licence. No dependencies, lifecycle scripts or build output. CI tests the packed archive by installing it offline and exercising the exports.

## First release (completed; historical bootstrap instructions)

After merging the release preparation PR and confirming its CI, use a clean clone of the reviewed revision on your own machine, with Node 24 and npm 11.21.3 or newer. Check `git status` and the commit before publishing.

```sh
git clone https://github.com/ExplorUI/explorui.git
cd explorui
git status --short
git rev-parse HEAD
npm run validate
npm test
npm pack --dry-run --ignore-scripts
npm pack --ignore-scripts
npm login --registry=https://registry.npmjs.org
npm whoami --registry=https://registry.npmjs.org
```

Confirm the logged-in identity is `cirriustech`. Inspect the archive; publish only if the package name, version, contents and review gates are correct.

```sh
npm publish ./explorui-0.1.0-alpha.0.tgz --access public --tag alpha --ignore-scripts
npm view explorui@0.1.0-alpha.0 version dist.integrity
npm view explorui dist-tags
```

Complete npm's 2FA challenge in your own browser. No token is needed in GitHub or chat. A direct local publish does not receive GitHub OIDC provenance. After successful registry verification, tag the exact published commit and create a GitHub prerelease:

```sh
git tag -a v0.1.0-alpha.0 -m "ExplorUI 0.1.0-alpha.0"
git push origin v0.1.0-alpha.0
```

Do not move an existing tag or republish a version.

## Subsequent alpha releases (stage-only trusted publishing)

In [npm package settings](https://www.npmjs.com/package/explorui/access), configure a GitHub Actions trusted publisher using:

- Organisation: `ExplorUI`
- Repository: `explorui`
- Workflow: `npm-stage.yml`
- Environment: `npm-release`
- Permission: stage only; leave direct publishing and dist-tag management disabled.

Configure the GitHub environment `npm-release` to allow main only and require a reviewer if available. Set the npm package publishing access to require 2FA and disallow traditional publishing tokens once the OIDC setup is verified. The trusted publisher must complete its first successful staging/publish promptly; check npm's configuration expiry status (new connections expire after two days if unvalidated).

For each subsequent alpha, merge a version-bump PR after full CI. Manually dispatch **Stage npm alpha** on main with the exact manifest version. The workflow validates, runs tests and browser checks without OIDC credentials, records the archive digest, then packs the same commit in a separate publish job, checks the matching digest and stages it under `alpha` using OIDC. npm generates provenance when supported by its trusted publisher. No package is automatically published by the workflow.

In npm, inspect the staged tarball and provenance, then approve with 2FA:

```sh
npm stage list explorui
npm stage view <stage-id>
npm stage approve <stage-id>
```

Verify the registry version, dist-tag and integrity, then tag the exact staged Git commit and create a GitHub prerelease. Reject a staging attempt if the contents or provenance are unexpected. Do not put npm tokens in repository secrets.

See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) and [staged publishing](https://docs.npmjs.com/staged-publishing/) for current settings.

CirriusTech can continue to consume a reviewed Git submodule pin; publication does not migrate it automatically.

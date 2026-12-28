# Alpha release gate

The repository is public; the first packaged release has not been tagged or published to npm.

- [ ] Review extraction scope and source provenance (CirriusTech PR 50, commit 0c09fe98a20efc683dd304823a156115de360925).
- [ ] Confirm Apache-2.0 licensing and attribution.
- [x] Initial schema/semantic validation, Node CI and browser smoke passed on Chromium (source commit df682a602762c211262d6bc016a72fe48d4acff4). Re-run for each candidate.
- [ ] Review keyboard navigation, screen-reader behaviour, touch interaction and real dark/light themes; do not claim WCAG conformance without an audit.
- [ ] Review package export surface, README onboarding, API/versioning and security reporting.
- [ ] Complete brand/trademark screening and choose publication domain.
- [ ] Review scope and package contents (`npm pack --dry-run`), then explicitly approve version tag and npm publication. The manifest uses `private: true` until that decision.
- [x] CirriusTech consumes the pinned upstream source via Git submodule ([PR 50](https://github.com/goldjg/CirriusTech/pull/50)); update to the reviewed release tag/commit after release.

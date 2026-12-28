# Alpha release gate

The first release is intentionally private until the owner approves publication.

- [ ] Review extraction scope and source provenance (CirriusTech PR 50, commit 0c09fe98a20efc683dd304823a156115de360925).
- [ ] Confirm Apache-2.0 licensing and attribution.
- [ ] Pass schema/semantic validation, Node CI and browser smoke on Chromium.
- [ ] Review keyboard navigation, screen-reader behaviour, touch interaction and real dark/light themes; do not claim WCAG conformance without an audit.
- [ ] Review package export surface, README onboarding, API/versioning and security reporting.
- [ ] Complete brand/trademark screening and choose publication domain.
- [ ] Review scope and package contents (`npm pack --dry-run`), then explicitly approve repository visibility, version tag and npm publication. The manifest uses `private: true` until that decision.
- [ ] Update the CirriusTech adapter to consume a reviewed, pinned upstream release in a separate PR. No existing blog integration is modified by this extraction.

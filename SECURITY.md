# Security

This alpha is not yet a stable or supported release. Do not use it as a security enforcement boundary.

The threat model treats component JSON as untrusted. Structural and semantic validation reject unknown types and fields, invalid references, out-of-range values and oversized encoded data. The trusted renderer builds DOM elements using text nodes and fixed attributes. No authored scripts, HTML, CSS, URLs, expressions, network calls, persistence or execution capabilities are supported. The host owns CSP, page scripts, article HTML, data publication and lifecycle. The static fallback must be escaped by the host. Data visible in a spec is public to its readers; never embed secrets.

A valid specification is not evidence that a model is correct. Architectural diagrams and calculators are explanations, not controls or verified predictions.

Report security issues privately to the repository owner using GitHub private vulnerability reporting when enabled. Do not post credentials, confidential data or exploit details in public issues. A supported-version and disclosure policy should be set before public release.

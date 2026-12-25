# OpenAPI Security & Breaking Change Guard

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Fail CI when an **OpenAPI 3.0, OpenAPI 3.1 or Swagger 2.0** contract (JSON or YAML) introduces OWASP API Security risks or **breaking changes**. The action is a deterministic, offline engine: it never calls the network, and the bundled `dist/action.cjs` runs with no `npm install` on the runner.

```yaml
- uses: matkang/openapi-security-guard-action@v1
  with:
    spec-path: openapi.yaml
```

## What it checks

### OWASP API Security rules

| Rule | Severity | Check |
|---|---|---|
| OAS-SEC-001 | high | Write operation (`POST`/`PUT`/`PATCH`/`DELETE`) has no global or operation `security` (API2 / API5) |
| OAS-SEC-002 | medium | Read operation has no global or operation `security` (API2) |
| OAS-SEC-003 | high | Server URL uses plaintext `http://` (API8) |
| OAS-SEC-004 | high | Swagger 2.0 `schemes` includes `http` (API8) |
| OAS-SEC-005 | high | `apiKey` is passed in the query string, where it leaks into logs |
| OAS-SEC-006 | medium | Request array has no `maxItems` (API4) |
| OAS-SEC-007 | low | Request string has no `maxLength`, enum or const (API4) |
| OAS-SEC-008 | medium | Authenticated or write operation documents no `4xx` response |
| OAS-SEC-009 | medium | Authenticated operation documents neither `401` nor `403` |
| OAS-SEC-010 | low | Authenticated or write operation documents no `429` |
| OAS-SEC-011 | high | Response schema exposes `password`, `secret`, `token`, `ssn`, `credit_card`, `private_key` and similar fields |
| OAS-SEC-012 | high | `POST`/`PUT`/`PATCH` body allows `additionalProperties: true` or is an empty object schema (API3 mass assignment) |
| OAS-SEC-013 | low | Missing `operationId` |
| OAS-SEC-014 | low | Missing `description` and `summary` |
| OAS-SEC-015 | high | Security requirement names a scheme that is not defined |
| OAS-SEC-016 | medium | HTTP Basic or OAuth2 password flow |

An explicit `security: []` marks an endpoint as intentionally public and is not reported as missing security. Local `$ref`s are resolved; external references are never fetched.

### Breaking changes

Compared only when `base-spec` or `base-ref` is provided:

| Rule | Change |
|---|---|
| OAS-BRK-001 | Path removed |
| OAS-BRK-002 | HTTP method removed |
| OAS-BRK-003 | Required query, header, path or cookie parameter added, or an optional parameter became required |
| OAS-BRK-004 | Required request body property added or made required |
| OAS-BRK-005 | Request body became required |
| OAS-BRK-006 | Response field removed |
| OAS-BRK-007 | Enum values removed (request or response) |
| OAS-BRK-008 | Primitive type changed |
| OAS-BRK-009 | Request constraint tightened (`maxLength`, `maximum`, `minLength`, `minimum`, `pattern`, …) |
| OAS-BRK-010 | Response guarantee loosened (required response field became optional, bounds widened or removed) |
| OAS-BRK-011 | Security changed from optional or none to mandatory |
| OAS-BRK-012 | Success response removed |
| OAS-BRK-013 | Parameter removed |

## Usage

### Pull request gate

```yaml
name: API contract guard
on:
  pull_request:

permissions:
  contents: read

jobs:
  guard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: matkang/openapi-security-guard-action@v1
        with:
          spec-path: openapi.yaml
          base-ref: origin/${{ github.base_ref }}
          fail-on-breaking: true
          fail-on-severity: high
          min-score: 70
```

### SARIF upload to code scanning

```yaml
      - uses: matkang/openapi-security-guard-action@v1
        with:
          spec-path: "api/**/*.{yaml,yml,json}"
          sarif-output: openapi-guard.sarif
          fail-on-severity: none
      - uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: openapi-guard.sarif
```

## Inputs

| Input | Required | Default | Description |
|---|---|---|---|
| `spec-path` | yes | — | Spec file, directory, or glob. JSON and YAML are both accepted. |
| `base-spec` | no | `''` | Baseline spec file, or a directory matched by file name. |
| `base-ref` | no | `''` | Git ref used to load the baseline version of each spec. Ignored when `base-spec` is set. |
| `fail-on-breaking` | no | `true` | Fail when breaking changes are found. |
| `fail-on-severity` | no | `high` | `critical`, `high`, `medium`, or `none`. |
| `min-score` | no | `0` | Minimum security score. `0` disables this gate. |
| `sarif-output` | no | `''` | Write a SARIF 2.1.0 file to this path. |

## Outputs

| Output | Description |
|---|---|
| `score` | Security score, 0–100 |
| `grade` | `A` (90–100), `B` (80–89), `C` (70–79), `D` (60–69), `F` (below 60) |
| `breaking-changes-count` | Breaking changes against the baseline |
| `security-findings-count` | Security findings |
| `passed` | `true` if every enabled gate passed |
| `critical-count` | Critical findings |
| `high-count` | High findings |
| `sarif-file` | SARIF path, if requested |

The score starts at 100 and subtracts capped penalties: 25 per critical (cap 50), 10 per high (cap 40), 4 per medium (cap 20), 1 per low (cap 10).

Each run writes a Markdown job summary with the score table, severity badges, top findings, breaking changes, and gate results. Findings are also emitted as workflow annotations.

## Related

- [Pro API suite on RapidAPI](https://rapidapi.com/user/minjaenova)
- [Install Guard Pro](https://vortex4844.gumroad.com/l/qpdija)

## Development

```bash
npm install
npm test
```

## License

[MIT](LICENSE)

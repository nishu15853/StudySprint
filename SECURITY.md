# Security Policy

Thank you for helping keep **StudySprint** and its users safe.

## Supported Versions

Security fixes are applied to the latest commit on the default branch (`main`).

| Branch | Supported |
| --- | --- |
| `main` | Yes |
| Earlier snapshots / `legacy/` prototype | No |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, pull requests, or discussion threads.

Instead, report suspected vulnerabilities privately using **GitHub Private Vulnerability Reporting** under this repository's **Security** tab (**Security → Advisories → Report a vulnerability**). If private vulnerability reporting is not yet enabled, reach out to the repository maintainer privately through GitHub without posting exploit details publicly.

When submitting a report, please include:

- A clear description of the vulnerability and affected files or API routes
- Steps to reproduce the issue using synthetic/test data only
- Potential impact (e.g., authentication bypass, cross-account data exposure, CSRF, XSS)
- Any suggested fix or mitigation, if available

## What to Expect

- We aim to acknowledge reports promptly and review the issue with the maintainer.
- Once confirmed, we will work on a fix and coordinate disclosure after the patch is available.
- Please do not test vulnerabilities against production accounts or real user data; use an isolated local environment and test database.

## Security Hygiene for Contributors

- Never commit `.env` files, database URIs, session secrets, tokens, or personal university PDFs.
- Keep `requireAuth`, ownership/membership checks, strict Zod validation, and CSRF verification enabled on protected and state-changing routes.
- Never render untrusted HTML or store authentication tokens in `localStorage`.

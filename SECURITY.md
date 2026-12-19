# Security Policy

## Reporting a vulnerability

Please do not disclose exploitable details in a public issue. Contact the maintainer privately through the GitHub profile at https://github.com/zevarbsp. Include a concise description, impact, affected route/component or commit, and safe reproduction steps.

Never include passwords, access tokens, production secrets or real customer data in a report.

## Security expectations

- Keep privileged credentials server-side and out of Git.
- Apply Supabase Row Level Security (RLS) and least-privilege policies.
- Restrict browser API keys to approved origins and APIs.
- Enforce authorization on the server; hidden UI controls are not access control.
- Review dependency alerts and update vulnerable packages promptly.

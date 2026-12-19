# Raipur Deal Finder

Raipur Deal Finder is a city-focused discovery and marketplace application for exploring local businesses, shops, restaurants, services, property, jobs, events and deals in Raipur, Chhattisgarh.

**Status:** Active development. Features, data availability and deployment configuration may change.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite and Tailwind CSS
- Supabase authentication and data services
- Google Maps integrations

## Requirements

- Node.js (current LTS recommended)
- npm or Bun
- Supabase project for backend-powered features
- Google Maps API key for map features

## Local setup

```bash
git clone https://github.com/zevarbsp/raipur-deal-finder.git
cd raipur-deal-finder
npm install
cp .env.example .env
```

Edit `.env` and replace placeholders with credentials for your own development project.

## Environment variables

See [`.env.example`](.env.example). Never commit real environment files or secrets.

- Use only Supabase publishable/anon keys in browser-exposed variables.
- Never expose Supabase service-role keys, database passwords, OAuth client secrets or other privileged credentials in `VITE_*` variables or client bundles.
- Store privileged credentials only in server-side hosting secrets.
- Restrict Google Maps browser keys by HTTP referrer and required APIs.
- Enable and verify Supabase Row Level Security (RLS) for every table exposed to client requests.

## Scripts

```bash
npm run dev       # Start development server
npm run build     # Production build
npm run build:dev # Development-mode build
npm run preview   # Preview production build
npm run lint      # Run ESLint
```

## Security

Read [SECURITY.md](SECURITY.md) before reporting a vulnerability. Do not publish exploitable details or real user data in public issues.

Before deploying, review RLS policies, server-side authorization, storage access, rate limits, secret handling and API-key restrictions. A successful build is not a complete security audit.

## Contributing

1. Open an issue describing the bug or proposed improvement.
2. Keep pull requests focused and document relevant testing.
3. Run `npm run lint` and `npm run build` when applicable.
4. Do not include credentials, production data or personal information.

By submitting a contribution, you agree that it may be distributed under this repository's MIT License.

## License

This project is licensed under the [MIT License](LICENSE).

## Maintainer

Maintained by [@zevarbsp](https://github.com/zevarbsp).

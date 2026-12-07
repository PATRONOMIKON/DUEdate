# DUEdate — Student Assignment Tracker

DUEdate is a responsive React application that helps students organize coursework, monitor assignment deadlines, view due dates on a calendar, and discover study materials. This final-project version preserves the MVP's dashboard, assignment manager, calendar, add-assignment workflow, and Open Library search while adding account authentication, protected routes, security controls, expanded tests, and production deployment configuration.

## Problem statement

Students often track coursework across multiple tools and can lose sight of upcoming deadlines. DUEdate brings assignment details, progress, priorities, calendar dates, and study-resource discovery into one simple workspace.

## Final submission improvements

- Added email/password registration, login, logout, and session restoration.
- Added protected application routes; signed-out visitors are redirected to login.
- Added an eight-hour JWT session in an `HttpOnly`, `SameSite=Strict` cookie. The JWT is never stored in `localStorage` or exposed to React code.
- Added password hashing with Node.js `scrypt` and per-password random salts.
- Added double-submit CSRF token validation and exact-origin validation for state-changing authentication requests.
- Added Content Security Policy and browser security headers in `vercel.json`.
- Added user-specific browser persistence for assignment lists. Assignment records remain in that user's browser and are not synced to a cloud database.
- Added authentication context, loading/error feedback, input validation, and tests for authentication state and protected routes.
- Added Supabase Postgres REST storage for account records. The service-role key is used only by Vercel serverless functions.

### Instructor feedback

No instructor feedback or requested MVP corrections were provided. The existing MVP structure and features were therefore preserved, and the new final-submission requirements were added around them.

## Technology stack

- React 19 and JavaScript
- Vite
- React Router
- React Context API
- CSS (responsive layout)
- Open Library Search API
- Vercel serverless functions (Node.js)
- Supabase Postgres REST API for account records
- Node.js `crypto` for password hashing, JWT signing, and CSRF tokens
- Vitest and React Testing Library

## Application routes

| Route | Access | Purpose |
|---|---|---|
| `/login` | Public | Sign in to an existing account |
| `/register` | Public | Create an account |
| `/` | Authenticated | Dashboard and assignment overview |
| `/assignments` | Authenticated | Search, filter, edit, and delete assignments |
| `/calendar` | Authenticated | Browse assignment due dates |
| `/add-assignment` | Authenticated | Create an assignment |
| `/resources` | Authenticated | Search books through Open Library |

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A Supabase project
- A Vercel account for deployment
- Vercel CLI for local testing of serverless API functions (`npm install -g vercel`)

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project and open its SQL Editor.
3. Run the SQL in `supabase/schema.sql`. This creates the `public.users` table and enables row-level security. The server-side service role accesses this table; do not add public read/write policies.
4. Copy `.env.example` to `.env` and set the values:

   ```env
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
   JWT_SECRET=YOUR_LONG_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
   APP_ORIGIN=http://localhost:3000
   ```

   Generate a strong JWT secret with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

5. Start Vite and the Vercel API functions together:

   ```bash
   npm run dev:vercel
   ```

6. Open the local URL shown by Vercel (normally `http://localhost:3000`). Do not use the Vite-only `npm run dev` command to test registration/login because the `/api/auth/*` serverless functions are provided by Vercel.

For frontend-only work without the backend, `npm run dev` starts Vite, but authentication will not be available.

## Authentication and API notes

The authentication API is implemented as Vercel serverless functions:

- `GET /api/auth/me` — returns the current user and ensures a CSRF cookie exists.
- `GET /api/auth/csrf` — issues a CSRF token cookie and returns its value for the request header.
- `POST /api/auth/register` — validates credentials, hashes the password, creates the account, and sets a signed session cookie.
- `POST /api/auth/login` — verifies the password and sets a signed session cookie.
- `POST /api/auth/logout` — validates the CSRF token and clears the session cookie.

Passwords must be 10–128 characters and contain at least one letter and one number. Account records contain the email, password salt, and password hash; plaintext passwords are never stored. Session tokens are signed with `JWT_SECRET`, expire after eight hours, are stored only in an `HttpOnly` cookie, and cause the frontend session state to expire automatically.

The browser sends the CSRF value in `X-CSRF-Token`. The server compares it with the CSRF cookie and checks that the request `Origin` exactly matches `APP_ORIGIN`. Cookies are `SameSite=Strict`; production cookies are marked `Secure`.

## Security implementation

- **XSS:** React renders user-entered text as text rather than HTML; the project does not use `dangerouslySetInnerHTML`. Form values are trimmed and length-limited. A Content Security Policy restricts scripts, frames, forms, images, and network connections.
- **CSRF:** State-changing authentication endpoints require a matching double-submit CSRF token and an exact allowed origin.
- **Token storage:** JWTs are `HttpOnly`, `Secure` in production, and `SameSite=Strict`; browser JavaScript cannot read the session cookie. No JWT is stored in local storage.
- **Passwords:** Passwords are hashed with `scrypt` and a unique random salt.
- **Headers:** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` are configured.
- **Secrets:** Supabase service-role credentials and the JWT signing secret are server-side environment variables and must never use a `VITE_` prefix.

For a public production launch, also configure provider-level rate limiting/abuse protection for registration and login, enable Supabase backups, and monitor authentication errors. The serverless functions are stateless; do not rely on in-memory rate limiting.

## API integration

The Resources page calls the Open Library Search API. Searches use `URLSearchParams`, display loading and error states, and render returned text through React. Book covers are loaded from Open Library's cover host.

API documentation: <https://openlibrary.org/developers/api>

## Tests and build

Run the complete test suite:

```bash
npm run test:run
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run the production build:

```bash
npm run build
```

Run lint checks:

```bash
npm run lint
```

The tests cover the assignment form and statistics card from the MVP, login form submission and error feedback, registration password confirmation, authentication context state changes, protected-route behavior, password hashing, JWT session verification, cookie parsing, and CSRF validation. The tests use mocked API calls for UI behavior; complete end-to-end verification requires a configured Supabase project and Vercel local runtime.

## Deploy to Vercel

1. Push the project to a GitHub repository.
2. Import that repository into Vercel.
3. Use the default Vite build settings (`npm run build`, output directory `dist`).
4. In Vercel Project Settings → Environment Variables, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `APP_ORIGIN` (the exact deployed origin, such as `https://your-project.vercel.app`, with no trailing slash)
5. Add the variables to Production and Preview environments as appropriate. For preview deployments, set `APP_ORIGIN` to the exact preview origin being tested; origin validation intentionally rejects unlisted origins.
6. Redeploy after adding or changing environment variables.
7. Test account registration, login, refresh/session restoration, protected routes, logout, assignment CRUD, and the Resources API on the deployed URL.

Do not commit `.env`, service-role keys, or JWT secrets. `.env.example` contains placeholders only.

## Screenshots and demo video

The capture checklist is in `docs/SCREENSHOTS.md`. Record the screens from a configured local or deployed instance so the images reflect the actual running application; do not use placeholder or fabricated screenshots. Include the resulting images or a short demo video in the GitHub repository before submitting the portfolio links.

## Git workflow

Use meaningful commits as work progresses. For the final push:

```bash
git add .
git commit -m "Complete DUEdate final project with secure authentication"
git push
```

## Project structure

```text
api/
  auth/                 # Vercel authentication endpoints
lib/
  auth.js               # JWT, password, cookie, CSRF, and database helpers
src/
  components/           # Shared UI and protected-route components
  context/              # Assignment and authentication contexts
  pages/                # Dashboard, assignments, calendar, resources, auth pages
  services/             # Open Library and authentication API clients
  test/                 # Test setup
supabase/
  schema.sql             # Account table setup
vercel.json              # SPA routing and security headers
.env.example             # Environment variable template
```

## Known limitations and future improvements

- Assignment data is currently saved in browser storage per signed-in account; it is not synchronized across devices. A future version can move assignments to a user-scoped database table and enforce ownership at the API/database layer.
- Authentication currently uses a custom JWT session and Supabase Postgres account table. A production service should add distributed rate limiting, account verification, password reset, and operational monitoring.
- End-to-end tests against a deployed Supabase/Vercel environment should be run before a public production launch.

## Author

Bohdan Olefirenko

## License

Created for educational purposes.

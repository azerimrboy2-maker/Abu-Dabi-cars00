# Abu Dhabi Cars №1

The customer showroom and the separate `/admin` panel run from the same Node.js server and SQLite database. The public design and browsing experience remain separate from the admin interface. Both interfaces offer independent Azerbaijani, Turkish, Russian, and English language preferences; Azerbaijani is the default.

## Run locally

Requirements: Node.js 22.13 or later and npm.

1. Copy `.env.example` to `.env`.
2. Set `ADMIN_USERNAME`, a private `ADMIN_PASSWORD` of at least 12 characters, and a random `SESSION_SECRET` of at least 32 characters. This local workspace is configured with the requested `admin` username and password. Do not commit `.env` or reuse credentials in production.
3. Install and start the application:

   ```powershell
   npm install
   npm start
   ```

4. Open `http://localhost:3000` for the public showroom or `http://localhost:3000/admin` for the admin panel.

Existing cars in `data/dealership.sqlite` are preserved. A new empty database starts without sample cars. Car changes and contact settings are saved in SQLite; uploaded photos are stored in `uploads/`. Keep the database and upload directory on persistent storage and include both in backups.

## Admin and inventory

The rebuilt admin panel has separate Dashboard, Cars, and Contact settings navigation. It shows total, available, and sold counts plus recently added vehicles; supports search, status filters, create/edit/delete, available/sold/hidden status, featured listings, and up to 10 JPEG/PNG/WebP photos per car with previews. Available cars are reflected by the public showroom immediately; sold and hidden cars do not appear in public inventory. Contact details remain empty until configured, and only populated fields are displayed on the public contact section.

The single admin account is configured through environment variables; there is no public registration. Login attempts are rate limited, passwords are checked with scrypt, admin sessions are stored in SQLite, protected API routes require authentication, mutating requests require a same-origin check and session CSRF token, and uploads have file-type and size limits. Existing inventory receives a non-destructive sold-status schema migration. The development server binds to localhost by default. Set `NODE_ENV=production` only behind HTTPS; the server binds to all interfaces by default, marks the session cookie Secure, and enables HSTS.

For production, set environment variables through the hosting provider's secret manager, use HTTPS, and make both the SQLite database and `uploads/` persistent. The included SQLite setup is intended for a single Node application instance on a persistent filesystem; a multi-instance deployment needs a shared database and shared photo storage.

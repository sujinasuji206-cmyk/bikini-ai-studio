# Bikini AI Studio

Private, black-and-premium starter website for adult, consensual swimwear photo editing.

## Run locally
1. Install Node.js 18 or newer.
2. Copy `.env.example` to `.env`.
3. Set `APP_PASSWORD` to a unique random password of at least 16 characters.
4. Run `npm install`, then `npm start`.
5. Open `http://127.0.0.1:3000`.

The server binds to localhost only. Do not expose it publicly as-is. If you deploy it, configure HTTPS, secure session storage, CSRF protection, persistent rate limiting, and a proper identity provider.

## AI integration status
The UI, password gate, local preview, upload validation, consent checks, and download area are included. **Actual AI image editing is not connected.** The `/api/edit` endpoint intentionally returns a clear not-configured response rather than pretending an edit happened. Add a vetted image-editing provider adapter on the server in `server.js`; keep its secret key server-side. The adapter must return an image URL or image bytes and should not retain uploads longer than necessary.

## Privacy notes
Uploads are held in server memory and are not written to disk by this starter. The browser creates a local preview URL. A real provider may process or retain submitted images under its own terms, so review those terms and disclose them before enabling the feature. Use only images you own or have permission to edit, and only depict consenting adults.

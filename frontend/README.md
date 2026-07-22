# Campus Ledger — Frontend

Static HTML/CSS/JS, no build step. Design system lives in `assets/css/style.css`.

## Run locally
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080`.

## Pointing at a backend
The app reads the backend URL from `localStorage.API_URL`, defaulting to `http://localhost:5000` (see `assets/js/config.js`). Change it anytime from the ⚙️ **Settings** page in the nav, or hardcode `DEFAULT_API_URL` for a production deploy so visitors don't need to set it manually.

## Pages
`index.html` browse/search, `login.html` sign in & register, `sell.html` create a listing, `product.html` listing detail + chat CTA, `chat.html` real-time chat, `dashboard.html` your listings, `settings.html` backend URL.

See the repo root `DEPLOY.md` for deployment steps (Netlify/Vercel).

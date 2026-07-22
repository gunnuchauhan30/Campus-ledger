# Deploying Campus Ledger

The backend and frontend deploy separately. This guide uses free tiers throughout: **MongoDB Atlas** (database), **Render** (backend), **Netlify** (frontend). Railway/Fly.io and Vercel work the same way if you prefer them.

## 1. Database — MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a user with a password.
3. Under **Network Access**, add `0.0.0.0/0` (allow access from anywhere) so your host can connect.
4. Click **Connect → Drivers** and copy the connection string. It looks like:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/uni_marketplace`

## 2. Backend — Render

1. Push this project to a GitHub repo.
2. On [render.com](https://render.com), click **New → Web Service**, connect the repo.
3. Set:
   - **Root directory**: `backend`
   - **Build command**: `npm install`
   - **Start command**: `npm start`
4. Add environment variables (Render → your service → **Environment**):
   - `MONGO_URI` — your Atlas connection string from step 1
   - `JWT_SECRET` — any long random string
   - `FRONTEND_ORIGIN` — your Netlify URL once you have it (step 3), comma-separated if more than one
5. Deploy. Once live, note the URL, e.g. `https://campus-ledger-api.onrender.com`. Visit `<that-url>/api/health` — it should return `{"status":"ok","mongo":"connected"}`.

> Render's free tier sleeps after inactivity — the first request after idle can take ~30s to wake up. This is normal.

## 3. Frontend — Netlify

1. On [netlify.com](https://netlify.com), click **Add new site → Import an existing project**, connect the same repo.
2. Set:
   - **Base directory**: `frontend`
   - **Build command**: *(leave empty — it's static HTML)*
   - **Publish directory**: `frontend`
3. Deploy. Netlify gives you a URL like `https://campus-ledger.netlify.app`.
4. Open the deployed site → click the ⚙️ **Settings** link in the nav → paste your Render backend URL from step 2 → **Save**. This is stored in the visitor's browser (`localStorage`), so it only needs to be set once per browser — hardcode it into `frontend/assets/js/config.js` (`DEFAULT_API_URL`) instead if you want it pre-set for everyone.
5. Go back to Render and set `FRONTEND_ORIGIN` to this Netlify URL, then redeploy the backend so CORS allows it.

## 4. Verify end to end

- Visit the Netlify URL → **Sign in** tab → **Create account**.
- Post a listing from **Sell an item** (image upload optional).
- Open the listing and click **Chat with seller** — send a message.

## Notes on image uploads in production

Render's free tier has an ephemeral filesystem — uploaded images in `backend/uploads` will be lost on redeploy/restart. For a production deployment, swap the `multer.diskStorage` in `backend/routes/products.js` for a cloud storage adapter (e.g. Cloudinary or an S3-compatible bucket). The rest of the app doesn't need to change — it just expects `product.image` to be a URL or path it can load.

## One-command local Docker alternative

If you'd rather self-host, run MongoDB in Docker and the backend with `npm start`, then serve `/frontend` with any static file server (nginx, Caddy, `serve`, etc.) — no code changes needed beyond setting `MONGO_URI` and pointing `assets/js/config.js`'s default at your backend.

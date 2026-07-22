# Campus Ledger — Backend

Node/Express/MongoDB API with JWT auth and Socket.io chat.

## Setup
```bash
cp .env.example .env   # edit MONGO_URI and JWT_SECRET
npm install
npm run dev             # nodemon, or: npm start
```

## Environment variables
See `.env.example`. `MONGO_URI`, `JWT_SECRET`, `PORT`, `FRONTEND_ORIGIN`.

## API overview
- `POST /api/auth/register` — { name, email, password, campus } → { token, user }
- `POST /api/auth/login` — { email, password } → { token, user }
- `GET /api/auth/me` — requires `Authorization: Bearer <token>` → { user }
- `GET /api/products` — query: q, category, campus
- `GET /api/products/:id`
- `POST /api/products` — requires auth; multipart form with `image` file + fields
- `DELETE /api/products/:id` — requires auth; only the listing's seller can delete
- `GET /api/chat/room/:room` — message history
- `POST /api/chat/message` — { room, sender, text }
- `GET /api/health` — service + database status

Socket.io events: `joinRoom` (room string), `chatMessage` ({ room, text, senderName }).

See the repo root `DEPLOY.md` for deployment steps.

# SnapLink

A small URL shortener: React front end, Express and MongoDB behind it.

![SnapLink](docs/screenshot.png)

## Run it

Needs Node 22 and a local MongoDB.

```bash
cd backend
cp .env.example .env
npm install
npm run dev

# in a second terminal
cd frontend
cp .env.example .env
npm install
npm run dev
```

## API

| Request | Result |
|---|---|
| `POST /api/shorten` with `{ "originalUrl": "https://example.com" }` | `201` and `{ "shortUrl": "..." }` |
| the same URL again | `200` and the existing link |
| `GET /api/:shortId` | `302` to the original URL, and the click is counted |

Anything that isn't an `http` or `https` URL gets a `400`, so a short link can't carry a `javascript:` payload. Creating links is limited to 20 a minute per IP address.

## Decisions

- **Random ids.** Ids are 48 random bits, so links can't be found by counting upwards. A unique index catches the rare collision and the server retries.
- **Temporary redirects.** A `301` would be cached by the browser and later clicks would never reach the server to be counted.

## Tests

```bash
cd backend && npm test
```

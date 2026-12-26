# JWT-Protected To-Do API

A Node.js / Express REST API where all `/todos` routes are protected by JWT authentication middleware.

## Implementation Overview

1. **`POST /login`** (`src/routes/auth.js`) — Verifies user credentials against `scrypt`-hashed passwords and issues a signed JWT.
2. **Auth Middleware** (`src/middleware/auth.js`) — Reads the `Authorization: Bearer <token>` header, verifies the JWT with `jsonwebtoken`, and attaches the decoded payload to `req.user`.
3. **Protected Routes** (`src/app.js`, `src/routes/todos.js`) — Applies `authMiddleware` to all `/todos` routes (`GET`, `POST`, `PUT`, `DELETE`).
4. **401 Unauthorized** — Returned whenever the `Authorization` header is missing, malformed, signed with the wrong secret, or expired.
5. **Automated Tests** (`tests/api.test.js`) — End-to-end tests using `node:test` covering login, 401 failure modes, and full CRUD with a valid token.

## Setup

```bash
npm install
cp .env.example .env
npm start
```

The server listens on `http://localhost:3000` by default.

## Demo Credentials

| Username | Password | Role |
| --- | --- | --- |
| `alice` | `password123` | `user` |
| `bob` | `secret456` | `admin` |

## API Endpoints

| Method | Path | Auth Required | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Health check |
| `POST` | `/login` | No | Exchange credentials for a JWT |
| `GET` | `/todos` | Bearer JWT | List all to-dos |
| `GET` | `/todos/:id` | Bearer JWT | Get a to-do by ID |
| `POST` | `/todos` | Bearer JWT | Create a new to-do |
| `PUT` | `/todos/:id` | Bearer JWT | Update a to-do |
| `DELETE` | `/todos/:id` | Bearer JWT | Delete a to-do |

## Quick Manual Test

```bash
# 1. Verify /todos rejects unauthenticated requests (401)
curl -i http://localhost:3000/todos

# 2. Log in to get a JWT
TOKEN=$(curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"password123"}' | node -e "const d=require('fs').readFileSync(0,'utf8'); console.log(JSON.parse(d).token);")

# 3. Access /todos with the token (200)
curl -i http://localhost:3000/todos -H "Authorization: Bearer $TOKEN"

# 4. Create a todo (201)
curl -i -X POST http://localhost:3000/todos \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Finish JWT project"}'
```

## Run Tests

```bash
npm test
```

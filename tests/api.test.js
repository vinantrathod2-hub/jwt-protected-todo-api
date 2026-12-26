const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { resetStore } = require('../src/data/store');
const { JWT_SECRET } = require('../src/middleware/auth');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  resetStore();
});

async function login(username = 'alice', password = 'password123') {
  const res = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return { res, body: await res.json() };
}

describe('JWT-protected To-Do API', () => {
  it('POST /login returns a valid JWT for valid credentials', async () => {
    const { res, body } = await login('alice', 'password123');
    assert.equal(res.status, 200);
    assert.equal(typeof body.token, 'string');
    assert.equal(body.user.username, 'alice');

    const decoded = jwt.verify(body.token, JWT_SECRET);
    assert.equal(decoded.username, 'alice');
    assert.equal(decoded.sub, 1);
  });

  it('POST /login returns 401 for invalid credentials', async () => {
    const { res } = await login('alice', 'wrongpassword');
    assert.equal(res.status, 401);
  });

  it('POST /login returns 400 when username or password is missing', async () => {
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice' }),
    });
    assert.equal(res.status, 400);
  });

  it('returns 401 on all /todos routes when Authorization header is missing', async () => {
    const checks = [
      fetch(`${baseUrl}/todos`),
      fetch(`${baseUrl}/todos/1`),
      fetch(`${baseUrl}/todos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Unauthorized todo' }),
      }),
      fetch(`${baseUrl}/todos/1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true }),
      }),
      fetch(`${baseUrl}/todos/1`, { method: 'DELETE' }),
    ];

    const responses = await Promise.all(checks);
    for (const res of responses) {
      assert.equal(res.status, 401);
    }
  });

  it('returns 401 when token is malformed or signed with wrong secret', async () => {
    const badToken = jwt.sign({ sub: 1, username: 'alice' }, 'wrong-secret');
    const [malformedRes, badSigRes] = await Promise.all([
      fetch(`${baseUrl}/todos`, {
        headers: { Authorization: 'Bearer not-a-real-jwt' },
      }),
      fetch(`${baseUrl}/todos`, {
        headers: { Authorization: `Bearer ${badToken}` },
      }),
    ]);

    assert.equal(malformedRes.status, 401);
    assert.equal(badSigRes.status, 401);
  });

  it('returns 401 when token is expired', async () => {
    const expiredToken = jwt.sign(
      { sub: 1, username: 'alice' },
      JWT_SECRET,
      { expiresIn: '-1s' }
    );
    const res = await fetch(`${baseUrl}/todos`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(res.status, 401);
  });

  it('allows full CRUD on /todos with a valid token from /login', async () => {
    const { body: auth } = await login('alice', 'password123');
    const headers = {
      Authorization: `Bearer ${auth.token}`,
      'Content-Type': 'application/json',
    };

    // GET /todos
    const listRes = await fetch(`${baseUrl}/todos`, { headers });
    assert.equal(listRes.status, 200);
    const initial = await listRes.json();
    assert.equal(initial.length, 2);

    // POST /todos
    const createRes = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Test protected endpoint' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.title, 'Test protected endpoint');
    assert.equal(created.completed, false);
    assert.equal(created.userId, 1);

    // GET /todos/:id
    const getRes = await fetch(`${baseUrl}/todos/${created.id}`, { headers });
    assert.equal(getRes.status, 200);
    assert.equal((await getRes.json()).id, created.id);

    // PUT /todos/:id
    const updateRes = await fetch(`${baseUrl}/todos/${created.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal((await updateRes.json()).completed, true);

    // DELETE /todos/:id
    const deleteRes = await fetch(`${baseUrl}/todos/${created.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(deleteRes.status, 204);

    // Verify deleted
    const afterDeleteRes = await fetch(`${baseUrl}/todos/${created.id}`, { headers });
    assert.equal(afterDeleteRes.status, 404);
  });
});

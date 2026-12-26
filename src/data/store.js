const crypto = require('crypto');

// Demo users with scrypt-hashed passwords (salt:hash).
// Plaintext demo credentials:
//   username: "alice", password: "password123"
//   username: "bob",   password: "secret456"
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedKey.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedKey);
}

const users = [
  {
    id: 1,
    username: 'alice',
    passwordHash: hashPassword('password123'),
    role: 'user',
  },
  {
    id: 2,
    username: 'bob',
    passwordHash: hashPassword('secret456'),
    role: 'admin',
  },
];

let nextTodoId = 3;
const todos = [
  { id: 1, title: 'Learn JWT authentication', completed: false, userId: 1 },
  { id: 2, title: 'Protect /todos routes', completed: true, userId: 1 },
];

function findUserByUsername(username) {
  return users.find((u) => u.username === username);
}

function listTodos() {
  return todos;
}

function findTodoById(id) {
  return todos.find((t) => t.id === id);
}

function createTodo({ title, completed = false, userId }) {
  const todo = {
    id: nextTodoId++,
    title,
    completed: Boolean(completed),
    userId,
  };
  todos.push(todo);
  return todo;
}

function updateTodo(id, updates) {
  const todo = findTodoById(id);
  if (!todo) return null;
  if (typeof updates.title === 'string') {
    todo.title = updates.title;
  }
  if (typeof updates.completed === 'boolean') {
    todo.completed = updates.completed;
  }
  return todo;
}

function deleteTodo(id) {
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return false;
  todos.splice(index, 1);
  return true;
}

function resetStore() {
  nextTodoId = 3;
  todos.length = 0;
  todos.push(
    { id: 1, title: 'Learn JWT authentication', completed: false, userId: 1 },
    { id: 2, title: 'Protect /todos routes', completed: true, userId: 1 }
  );
}

module.exports = {
  verifyPassword,
  findUserByUsername,
  listTodos,
  findTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  resetStore,
};

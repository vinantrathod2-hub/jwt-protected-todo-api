const express = require('express');
const {
  listTodos,
  findTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
} = require('../data/store');

const router = express.Router();

// GET /todos - list all todos
router.get('/', (_req, res) => {
  return res.json(listTodos());
});

// GET /todos/:id - get a single todo
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const todo = findTodoById(id);
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  return res.json(todo);
});

// POST /todos - create a new todo
router.post('/', (req, res) => {
  const { title, completed } = req.body || {};
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }
  const todo = createTodo({
    title: title.trim(),
    completed: Boolean(completed),
    userId: req.user.sub,
  });
  return res.status(201).json(todo);
});

// PUT /todos/:id - update an existing todo
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const todo = updateTodo(id, req.body || {});
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  return res.json(todo);
});

// DELETE /todos/:id - delete a todo
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const deleted = deleteTodo(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  return res.status(204).send();
});

module.exports = router;

const express = require('express');
const authRoutes = require('./routes/auth');
const todoRoutes = require('./routes/todos');
const { authMiddleware } = require('./middleware/auth');

const app = express();
app.use(express.json());

// Public routes
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/', authRoutes);

// Protected /todos routes
app.use('/todos', authMiddleware, todoRoutes);

module.exports = app;

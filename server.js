const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Simple JSON "database" ---
function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ tasks: [], nextId: 1 }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// --- API Routes ---

// GET all tasks
app.get('/api/tasks', (req, res) => {
  const db = readDB();
  res.json(db.tasks);
});

// POST create a task
app.post('/api/tasks', (req, res) => {
  const { name, description, priority } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Task name is required.' });
  }
  const db = readDB();
  const task = {
    id: db.nextId++,
    name: name.trim(),
    description: (description || '').trim(),
    priority: priority || 'med',
    done: false,
    createdAt: new Date().toISOString()
  };
  db.tasks.unshift(task);
  writeDB(db);
  res.status(201).json(task);
});

// PATCH toggle done
app.patch('/api/tasks/:id/toggle', (req, res) => {
  const db = readDB();
  const task = db.tasks.find(t => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  task.done = !task.done;
  writeDB(db);
  res.json(task);
});

// DELETE a task
app.delete('/api/tasks/:id', (req, res) => {
  const db = readDB();
  const idx = db.tasks.findIndex(t => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Task not found.' });
  db.tasks.splice(idx, 1);
  writeDB(db);
  res.json({ success: true });
});

// DELETE all completed tasks
app.delete('/api/tasks/done/all', (req, res) => {
  const db = readDB();
  db.tasks = db.tasks.filter(t => !t.done);
  writeDB(db);
  res.json({ success: true });
});

// Serve frontend for any other route
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n✅ To-Do App running at: http://localhost:${PORT}\n`);
});

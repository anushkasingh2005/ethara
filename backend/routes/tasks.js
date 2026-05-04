const router = require('express').Router();
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// Get tasks by project
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    if (!(await canAccess(req.params.projectId, req.user)))
      return res.status(403).json({ message: 'Access denied' });

    const [tasks] = await pool.query(`
      SELECT t.*,
        a.id AS assigned_id, a.name AS assigned_name, a.email AS assigned_email,
        c.id AS creator_id, c.name AS creator_name, c.email AS creator_email
      FROM tasks t
      LEFT JOIN users a ON t.assigned_to = a.id
      LEFT JOIN users c ON t.created_by = c.id
      WHERE t.project_id = ?
      ORDER BY t.created_at DESC
    `, [req.params.projectId]);

    res.json(tasks.map(formatTask));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get my tasks
router.get('/my', auth, async (req, res) => {
  try {
    const [tasks] = await pool.query(`
      SELECT t.*,
        p.id AS proj_id, p.name AS proj_name,
        a.id AS assigned_id, a.name AS assigned_name, a.email AS assigned_email
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users a ON t.assigned_to = a.id
      WHERE t.assigned_to = ?
      ORDER BY t.due_date ASC
    `, [req.user.id]);

    res.json(tasks.map(t => ({
      ...formatTask(t),
      project: t.proj_id ? { _id: t.proj_id, name: t.proj_name } : null,
    })));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Dashboard stats (uses your exact SQL queries)
router.get('/stats/dashboard', auth, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const whereClause = isAdmin ? '' : 'WHERE assigned_to = ?';
    const params = isAdmin ? [] : [req.user.id];

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM tasks ${whereClause}`, params);
    const [[{ todo }]] = await pool.query(`SELECT COUNT(*) AS todo FROM tasks ${whereClause ? whereClause + ' AND' : 'WHERE'} status = 'TODO'`, params);
    const [[{ inProgress }]] = await pool.query(`SELECT COUNT(*) AS inProgress FROM tasks ${whereClause ? whereClause + ' AND' : 'WHERE'} status = 'IN_PROGRESS'`, params);
    const [[{ done }]] = await pool.query(`SELECT COUNT(*) AS done FROM tasks ${whereClause ? whereClause + ' AND' : 'WHERE'} status = 'DONE'`, params);
    // Your exact overdue query
    const [[{ overdue }]] = await pool.query(
      `SELECT COUNT(*) AS overdue FROM tasks ${whereClause ? whereClause + ' AND' : 'WHERE'} due_date < CURDATE() AND status != 'DONE'`,
      params
    );

    res.json({ total, todo, inProgress, done, overdue });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Create task (admin only)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { title, description, project, assignedTo, priority, dueDate, status } = req.body;
    if (!title || !project) return res.status(400).json({ message: 'Title and project required' });

    const dbStatus = (status || 'todo').toUpperCase().replace('-', '_');
    const dbPriority = (priority || 'medium').toUpperCase();

    const [result] = await pool.query(
      `INSERT INTO tasks (project_id, title, description, assigned_to, created_by, status, priority, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [project, title, description || '', assignedTo || null, req.user.id, dbStatus, dbPriority, dueDate || null]
    );

    // Log activity
    await pool.query(
      'INSERT INTO task_activity (task_id, action, performed_by) VALUES (?, ?, ?)',
      [result.insertId, 'Task created', req.user.id]
    );

    const task = await getTaskById(result.insertId);
    res.status(201).json(task);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update task
router.put('/:id', auth, async (req, res) => {
  try {
    const [[task]] = await pool.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const isAssigned = task.assigned_to === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';
    if (!isAdmin && !isAssigned) return res.status(403).json({ message: 'Access denied' });

    if (isAdmin) {
      const dbStatus = req.body.status ? req.body.status.toUpperCase().replace('-', '_') : task.status;
      const dbPriority = req.body.priority ? req.body.priority.toUpperCase() : task.priority;
      await pool.query(
        `UPDATE tasks SET
          title = COALESCE(?, title),
          description = COALESCE(?, description),
          status = ?, priority = ?,
          assigned_to = ?,
          due_date = ?
         WHERE id = ?`,
        [
          req.body.title || null,
          req.body.description || null,
          dbStatus, dbPriority,
          req.body.assignedTo !== undefined ? (req.body.assignedTo || null) : task.assigned_to,
          req.body.dueDate !== undefined ? (req.body.dueDate || null) : task.due_date,
          req.params.id
        ]
      );
    } else {
      const dbStatus = req.body.status.toUpperCase().replace('-', '_');
      await pool.query('UPDATE tasks SET status = ? WHERE id = ?', [dbStatus, req.params.id]);
    }

    // Log activity
    await pool.query(
      'INSERT INTO task_activity (task_id, action, performed_by) VALUES (?, ?, ?)',
      [req.params.id, `Status updated to ${req.body.status || task.status}`, req.user.id]
    );

    const updated = await getTaskById(req.params.id);
    res.json(updated);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete task (admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Task deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get comments for a task
router.get('/:id/comments', auth, async (req, res) => {
  try {
    const [comments] = await pool.query(`
      SELECT tc.*, u.name AS user_name, u.email AS user_email
      FROM task_comments tc
      JOIN users u ON tc.user_id = u.id
      WHERE tc.task_id = ?
      ORDER BY tc.created_at ASC
    `, [req.params.id]);
    res.json(comments);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Add comment
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ message: 'Comment required' });
    const [result] = await pool.query(
      'INSERT INTO task_comments (task_id, user_id, comment) VALUES (?, ?, ?)',
      [req.params.id, req.user.id, comment]
    );
    res.status(201).json({ id: result.insertId, comment, user_name: req.user.name });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get activity log for a task
router.get('/:id/activity', auth, async (req, res) => {
  try {
    const [activity] = await pool.query(`
      SELECT ta.*, u.name AS performed_by_name
      FROM task_activity ta
      LEFT JOIN users u ON ta.performed_by = u.id
      WHERE ta.task_id = ?
      ORDER BY ta.created_at DESC
    `, [req.params.id]);
    res.json(activity);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ---- Helpers ----
async function canAccess(projectId, user) {
  if (user.role === 'ADMIN') return true;
  const [[row]] = await pool.query(
    'SELECT id FROM projects WHERE id = ? AND (created_by = ? OR id IN (SELECT project_id FROM project_members WHERE user_id = ?))',
    [projectId, user.id, user.id]
  );
  return !!row;
}

async function getTaskById(id) {
  const [[t]] = await pool.query(`
    SELECT t.*,
      a.id AS assigned_id, a.name AS assigned_name, a.email AS assigned_email,
      c.id AS creator_id, c.name AS creator_name, c.email AS creator_email
    FROM tasks t
    LEFT JOIN users a ON t.assigned_to = a.id
    LEFT JOIN users c ON t.created_by = c.id
    WHERE t.id = ?
  `, [id]);
  return t ? formatTask(t) : null;
}

function formatTask(t) {
  // Normalize DB enums back to frontend format
  const statusMap = { TODO: 'todo', IN_PROGRESS: 'in-progress', DONE: 'done' };
  const priorityMap = { LOW: 'low', MEDIUM: 'medium', HIGH: 'high' };
  return {
    _id: t.id,
    title: t.title,
    description: t.description,
    status: statusMap[t.status] || t.status?.toLowerCase(),
    priority: priorityMap[t.priority] || t.priority?.toLowerCase(),
    dueDate: t.due_date,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    assignedTo: t.assigned_id ? { _id: t.assigned_id, name: t.assigned_name, email: t.assigned_email } : null,
    createdBy: t.creator_id ? { _id: t.creator_id, name: t.creator_name, email: t.creator_email } : null,
  };
}

module.exports = router;

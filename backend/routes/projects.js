const router = require('express').Router();
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// Get all projects for current user
router.get('/', auth, async (req, res) => {
  try {
    let rows;
    if (req.user.role === 'ADMIN') {
      [rows] = await pool.query(`
        SELECT p.*,
          u.id AS owner_id, u.name AS owner_name, u.email AS owner_email
        FROM projects p
        LEFT JOIN users u ON p.created_by = u.id
        ORDER BY p.created_at DESC
      `);
    } else {
      [rows] = await pool.query(`
        SELECT p.*,
          u.id AS owner_id, u.name AS owner_name, u.email AS owner_email
        FROM projects p
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.created_by = ?
          OR p.id IN (SELECT project_id FROM project_members WHERE user_id = ?)
        ORDER BY p.created_at DESC
      `, [req.user.id, req.user.id]);
    }

    // Attach members to each project
    const projectIds = rows.map(p => p.id);
    let members = [];
    if (projectIds.length) {
      [members] = await pool.query(`
        SELECT pm.project_id, u.id, u.name, u.email, u.role, pm.role AS project_role
        FROM project_members pm
        JOIN users u ON pm.user_id = u.id
        WHERE pm.project_id IN (?)
      `, [projectIds]);
    }

    const projects = rows.map(p => formatProject(p, members.filter(m => m.project_id === p.id)));
    res.json(projects);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Create project (admin only)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, description, members, start_date, end_date, status } = req.body;
    if (!name) return res.status(400).json({ message: 'Project name required' });

    const [result] = await pool.query(
      'INSERT INTO projects (name, description, created_by, start_date, end_date) VALUES (?, ?, ?, ?, ?)',
      [name, description || '', req.user.id, start_date || null, end_date || null]
    );
    const projectId = result.insertId;

    // Add members
    if (members?.length) {
      const vals = members.map(uid => [projectId, uid, 'MEMBER']);
      await pool.query('INSERT IGNORE INTO project_members (project_id, user_id, role) VALUES ?', [vals]);
    }

    const project = await getProjectById(projectId);
    res.status(201).json(project);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get single project
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const isMember = project.members.some(m => m._id === req.user.id);
    const isOwner = project.owner?._id === req.user.id;
    if (req.user.role !== 'ADMIN' && !isMember && !isOwner)
      return res.status(403).json({ message: 'Access denied' });

    res.json(project);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update project (admin only)
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const { name, description, start_date, end_date, members } = req.body;
    await pool.query(
      'UPDATE projects SET name = COALESCE(?, name), description = COALESCE(?, description), start_date = ?, end_date = ? WHERE id = ?',
      [name, description, start_date || null, end_date || null, req.params.id]
    );

    if (members !== undefined) {
      await pool.query('DELETE FROM project_members WHERE project_id = ?', [req.params.id]);
      if (members.length) {
        const vals = members.map(uid => [req.params.id, uid, 'MEMBER']);
        await pool.query('INSERT IGNORE INTO project_members (project_id, user_id, role) VALUES ?', [vals]);
      }
    }

    const project = await getProjectById(req.params.id);
    res.json(project);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete project (admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Project deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ---- Helpers ----
async function getProjectById(id) {
  const [[row]] = await pool.query(`
    SELECT p.*, u.id AS owner_id, u.name AS owner_name, u.email AS owner_email
    FROM projects p
    LEFT JOIN users u ON p.created_by = u.id
    WHERE p.id = ?
  `, [id]);
  if (!row) return null;

  const [members] = await pool.query(`
    SELECT u.id, u.name, u.email, u.role, pm.role AS project_role
    FROM project_members pm
    JOIN users u ON pm.user_id = u.id
    WHERE pm.project_id = ?
  `, [id]);

  return formatProject(row, members);
}

function formatProject(row, members = []) {
  return {
    _id: row.id,
    name: row.name,
    description: row.description,
    status: row.status || 'active',
    start_date: row.start_date,
    end_date: row.end_date,
    createdAt: row.created_at,
    owner: row.owner_id ? { _id: row.owner_id, name: row.owner_name, email: row.owner_email } : null,
    members: members.map(m => ({ _id: m.id, name: m.name, email: m.email, role: m.role })),
  };
}

module.exports = router;

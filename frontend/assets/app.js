function requireAuth() {
  if (!localStorage.getItem('token')) window.location.href = 'index.html';
}

function getUser() {
  return JSON.parse(localStorage.getItem('user') || '{}');
}

function logout() {
  localStorage.clear();
  window.location.href = 'index.html';
}

function closeModalById(id) {
  document.getElementById(id).classList.remove('active');
}

function closeModal(e, id) {
  if (e.target.id === id) closeModalById(id);
}

function taskCard(t) {
  const isOverdue = t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done';
  const statusColor = { todo: 'blue', 'in-progress': 'orange', done: 'green' }[t.status];
  return `
    <div class="task-row">
      <div class="task-row-left">
        <span class="status-dot status-${statusColor}"></span>
        <div>
          <span class="task-row-title">${t.title}</span>
          ${t.project ? `<span class="task-row-project">${t.project.name}</span>` : ''}
        </div>
      </div>
      <div class="task-row-right">
        ${isOverdue ? '<span class="overdue-badge">Overdue</span>' : ''}
        <span class="priority-chip priority-${t.priority}">${t.priority}</span>
        ${t.dueDate ? `<span class="due-chip">${new Date(t.dueDate).toLocaleDateString()}</span>` : ''}
      </div>
    </div>`;
}

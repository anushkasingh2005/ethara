// Mock API - Works without backend for demo purposes
const MOCK_MODE = true; // Set to false when backend is ready

// Mock database stored in localStorage
const mockDB = {
  users: JSON.parse(localStorage.getItem('mockUsers') || '[]'),
  projects: JSON.parse(localStorage.getItem('mockProjects') || '[]'),
  tasks: JSON.parse(localStorage.getItem('mockTasks') || '[]'),
  
  save() {
    localStorage.setItem('mockUsers', JSON.stringify(this.users));
    localStorage.setItem('mockProjects', JSON.stringify(this.projects));
    localStorage.setItem('mockTasks', JSON.stringify(this.tasks));
  },
  
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
};

// Initialize with demo data if empty
if (mockDB.users.length === 0) {
  mockDB.users = [
    { _id: '1', name: 'Admin User', email: 'admin@ethara.com', password: 'admin123', role: 'admin', createdAt: new Date() },
    { _id: '2', name: 'John Doe', email: 'john@ethara.com', password: 'member123', role: 'member', createdAt: new Date() },
    { _id: '3', name: 'Jane Smith', email: 'jane@ethara.com', password: 'member123', role: 'member', createdAt: new Date() }
  ];
  
  mockDB.projects = [
    {
      _id: 'p1',
      name: 'Website Redesign',
      description: 'Complete overhaul of company website',
      owner: { _id: '1', name: 'Admin User', email: 'admin@ethara.com' },
      members: [
        { _id: '2', name: 'John Doe', email: 'john@ethara.com', role: 'member' },
        { _id: '3', name: 'Jane Smith', email: 'jane@ethara.com', role: 'member' }
      ],
      status: 'active',
      createdAt: new Date()
    },
    {
      _id: 'p2',
      name: 'Mobile App Development',
      description: 'Build iOS and Android apps',
      owner: { _id: '1', name: 'Admin User', email: 'admin@ethara.com' },
      members: [{ _id: '2', name: 'John Doe', email: 'john@ethara.com', role: 'member' }],
      status: 'active',
      createdAt: new Date()
    }
  ];
  
  mockDB.tasks = [
    {
      _id: 't1',
      title: 'Design Homepage Mockup',
      description: 'Create wireframes and high-fidelity designs',
      project: 'p1',
      assignedTo: { _id: '2', name: 'John Doe', email: 'john@ethara.com' },
      createdBy: { _id: '1', name: 'Admin User', email: 'admin@ethara.com' },
      status: 'in-progress',
      priority: 'high',
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date()
    },
    {
      _id: 't2',
      title: 'Setup Development Environment',
      description: 'Configure servers and databases',
      project: 'p1',
      assignedTo: { _id: '3', name: 'Jane Smith', email: 'jane@ethara.com' },
      createdBy: { _id: '1', name: 'Admin User', email: 'admin@ethara.com' },
      status: 'done',
      priority: 'medium',
      dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date()
    },
    {
      _id: 't3',
      title: 'Write API Documentation',
      description: 'Document all REST endpoints',
      project: 'p2',
      assignedTo: { _id: '2', name: 'John Doe', email: 'john@ethara.com' },
      createdBy: { _id: '1', name: 'Admin User', email: 'admin@ethara.com' },
      status: 'todo',
      priority: 'low',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date()
    },
    {
      _id: 't4',
      title: 'Fix Login Bug',
      description: 'Users cannot login with special characters',
      project: 'p1',
      assignedTo: { _id: '2', name: 'John Doe', email: 'john@ethara.com' },
      createdBy: { _id: '1', name: 'Admin User', email: 'admin@ethara.com' },
      status: 'todo',
      priority: 'high',
      dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date()
    }
  ];
  
  mockDB.save();
}

const mockApi = {
  // Auth endpoints
  '/auth/signup': (body) => {
    if (mockDB.users.find(u => u.email === body.email)) {
      throw new Error('Email already exists');
    }
    const user = {
      _id: mockDB.generateId(),
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role || 'member',
      createdAt: new Date()
    };
    mockDB.users.push(user);
    mockDB.save();
    const token = btoa(JSON.stringify({ id: user._id, email: user.email }));
    return { token, user: { _id: user._id, name: user.name, email: user.email, role: user.role } };
  },
  
  '/auth/login': (body) => {
    const user = mockDB.users.find(u => u.email === body.email && u.password === body.password);
    if (!user) throw new Error('Invalid credentials');
    const token = btoa(JSON.stringify({ id: user._id, email: user.email }));
    return { token, user: { _id: user._id, name: user.name, email: user.email, role: user.role } };
  },
  
  // User endpoints
  '/users': () => {
    return mockDB.users.map(u => ({ _id: u._id, name: u.name, email: u.email, role: u.role }));
  },
  
  '/users/me': (token) => {
    const decoded = JSON.parse(atob(token));
    const user = mockDB.users.find(u => u._id === decoded.id);
    return { _id: user._id, name: user.name, email: user.email, role: user.role };
  },
  
  // Project endpoints
  '/projects': (token) => {
    const decoded = JSON.parse(atob(token));
    const user = mockDB.users.find(u => u._id === decoded.id);
    if (user.role === 'admin') return mockDB.projects;
    return mockDB.projects.filter(p => 
      p.owner._id === user._id || p.members.some(m => m._id === user._id)
    );
  },
  
  '/projects/:id': (id, token) => {
    return mockDB.projects.find(p => p._id === id);
  },
  
  '/projects/create': (body, token) => {
    const decoded = JSON.parse(atob(token));
    const owner = mockDB.users.find(u => u._id === decoded.id);
    const members = mockDB.users.filter(u => body.members?.includes(u._id))
      .map(u => ({ _id: u._id, name: u.name, email: u.email, role: u.role }));
    
    const project = {
      _id: mockDB.generateId(),
      name: body.name,
      description: body.description || '',
      owner: { _id: owner._id, name: owner.name, email: owner.email },
      members,
      status: body.status || 'active',
      createdAt: new Date()
    };
    mockDB.projects.push(project);
    mockDB.save();
    return project;
  },
  
  '/projects/update': (id, body) => {
    const idx = mockDB.projects.findIndex(p => p._id === id);
    if (idx === -1) throw new Error('Project not found');
    
    const members = mockDB.users.filter(u => body.members?.includes(u._id))
      .map(u => ({ _id: u._id, name: u.name, email: u.email, role: u.role }));
    
    mockDB.projects[idx] = {
      ...mockDB.projects[idx],
      name: body.name || mockDB.projects[idx].name,
      description: body.description !== undefined ? body.description : mockDB.projects[idx].description,
      status: body.status || mockDB.projects[idx].status,
      members: members.length ? members : mockDB.projects[idx].members
    };
    mockDB.save();
    return mockDB.projects[idx];
  },
  
  '/projects/delete': (id) => {
    mockDB.projects = mockDB.projects.filter(p => p._id !== id);
    mockDB.tasks = mockDB.tasks.filter(t => t.project !== id);
    mockDB.save();
    return { message: 'Project deleted' };
  },
  
  // Task endpoints
  '/tasks/project/:projectId': (projectId) => {
    return mockDB.tasks.filter(t => t.project === projectId).map(t => ({
      ...t,
      project: mockDB.projects.find(p => p._id === t.project)
    }));
  },
  
  '/tasks/my': (token) => {
    const decoded = JSON.parse(atob(token));
    return mockDB.tasks.filter(t => t.assignedTo?._id === decoded.id).map(t => ({
      ...t,
      project: mockDB.projects.find(p => p._id === t.project)
    }));
  },
  
  '/tasks/stats/dashboard': (token) => {
    const decoded = JSON.parse(atob(token));
    const user = mockDB.users.find(u => u._id === decoded.id);
    const tasks = user.role === 'admin' ? mockDB.tasks : mockDB.tasks.filter(t => t.assignedTo?._id === user._id);
    
    return {
      total: tasks.length,
      todo: tasks.filter(t => t.status === 'todo').length,
      inProgress: tasks.filter(t => t.status === 'in-progress').length,
      done: tasks.filter(t => t.status === 'done').length,
      overdue: tasks.filter(t => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < new Date()).length
    };
  },
  
  '/tasks/create': (body, token) => {
    const decoded = JSON.parse(atob(token));
    const creator = mockDB.users.find(u => u._id === decoded.id);
    const assignee = body.assignedTo ? mockDB.users.find(u => u._id === body.assignedTo) : null;
    
    const task = {
      _id: mockDB.generateId(),
      title: body.title,
      description: body.description || '',
      project: body.project,
      assignedTo: assignee ? { _id: assignee._id, name: assignee.name, email: assignee.email } : null,
      createdBy: { _id: creator._id, name: creator.name, email: creator.email },
      status: body.status || 'todo',
      priority: body.priority || 'medium',
      dueDate: body.dueDate || null,
      createdAt: new Date()
    };
    mockDB.tasks.push(task);
    mockDB.save();
    return task;
  },
  
  '/tasks/update': (id, body) => {
    const idx = mockDB.tasks.findIndex(t => t._id === id);
    if (idx === -1) throw new Error('Task not found');
    
    const assignee = body.assignedTo ? mockDB.users.find(u => u._id === body.assignedTo) : null;
    
    mockDB.tasks[idx] = {
      ...mockDB.tasks[idx],
      title: body.title || mockDB.tasks[idx].title,
      description: body.description !== undefined ? body.description : mockDB.tasks[idx].description,
      status: body.status || mockDB.tasks[idx].status,
      priority: body.priority || mockDB.tasks[idx].priority,
      dueDate: body.dueDate !== undefined ? body.dueDate : mockDB.tasks[idx].dueDate,
      assignedTo: body.assignedTo !== undefined ? (assignee ? { _id: assignee._id, name: assignee.name, email: assignee.email } : null) : mockDB.tasks[idx].assignedTo
    };
    mockDB.save();
    return mockDB.tasks[idx];
  },
  
  '/tasks/delete': (id) => {
    mockDB.tasks = mockDB.tasks.filter(t => t._id !== id);
    mockDB.save();
    return { message: 'Task deleted' };
  }
};

// Override the real API with mock
const API_BASE = 'http://localhost:5000/api';

const api = {
  async request(method, path, body) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const token = localStorage.getItem('token');
    
    try {
      // Route to mock handlers
      if (method === 'POST' && path === '/auth/signup') {
        return mockApi['/auth/signup'](body);
      }
      if (method === 'POST' && path === '/auth/login') {
        return mockApi['/auth/login'](body);
      }
      if (method === 'GET' && path === '/users') {
        return mockApi['/users']();
      }
      if (method === 'GET' && path === '/users/me') {
        return mockApi['/users/me'](token);
      }
      if (method === 'GET' && path === '/projects') {
        return mockApi['/projects'](token);
      }
      if (method === 'GET' && path.startsWith('/projects/') && !path.includes('create')) {
        const id = path.split('/')[2];
        return mockApi['/projects/:id'](id, token);
      }
      if (method === 'POST' && path === '/projects') {
        return mockApi['/projects/create'](body, token);
      }
      if (method === 'PUT' && path.startsWith('/projects/')) {
        const id = path.split('/')[2];
        return mockApi['/projects/update'](id, body);
      }
      if (method === 'DELETE' && path.startsWith('/projects/')) {
        const id = path.split('/')[2];
        return mockApi['/projects/delete'](id);
      }
      if (method === 'GET' && path.startsWith('/tasks/project/')) {
        const projectId = path.split('/')[3];
        return mockApi['/tasks/project/:projectId'](projectId);
      }
      if (method === 'GET' && path === '/tasks/my') {
        return mockApi['/tasks/my'](token);
      }
      if (method === 'GET' && path === '/tasks/stats/dashboard') {
        return mockApi['/tasks/stats/dashboard'](token);
      }
      if (method === 'POST' && path === '/tasks') {
        return mockApi['/tasks/create'](body, token);
      }
      if (method === 'PUT' && path.startsWith('/tasks/')) {
        const id = path.split('/')[2];
        return mockApi['/tasks/update'](id, body);
      }
      if (method === 'DELETE' && path.startsWith('/tasks/')) {
        const id = path.split('/')[2];
        return mockApi['/tasks/delete'](id);
      }
      
      throw new Error('Endpoint not found');
    } catch (err) {
      throw err;
    }
  },
  
  get: (path) => api.request('GET', path),
  post: (path, body) => api.request('POST', path, body),
  put: (path, body) => api.request('PUT', path, body),
  delete: (path) => api.request('DELETE', path)
};

const express = require('express');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());

const JWT_SECRET = 'a-string-secret-at-least-256-bits-long';
const JWT_ALGORITHM = 'HS384';
const JWT_EXPIRES_IN = '24h';

const users = [
  {
    email: 'john@mail.com',
    password: 'password',
    fullName: 'John Lennon',
    authorities: ['USER'],
  },
  {
    email: 'moderator@mail.com',
    password: 'moderator',
    fullName: 'Moderator User',
    authorities: ['MODERATOR', 'USER'],
  },
  {
    email: 'admin@mail.com',
    password: 'admin',
    fullName: 'Admin User',
    authorities: ['ADMIN', 'MODERATOR', 'USER'],
  },
];

const initialItems = [
  { id: 1, name: 'Laptop', price: 1200, description: 'Gaming laptop' },
  { id: 2, name: 'Mouse', price: 25, description: 'Wireless mouse' },
  { id: 3, name: 'Keyboard', price: 80, description: 'Mechanical keyboard' },
];

let items = initialItems.map(item => ({ ...item }));
let nextId = 4;

function signToken(user) {
  return jwt.sign(
    {
      fullName: user.fullName,
      sub: user.email,
      authorities: user.authorities,
    },
    JWT_SECRET,
    { algorithm: JWT_ALGORITHM, expiresIn: JWT_EXPIRES_IN }
  );
}

// POST /api/v1/auth/authenticate -> JWT
app.post('/api/v1/auth/authenticate', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: signToken(user) });
});

// JWT authentication middleware
const authenticate = (req, res, next) => {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Bearer token' });
  }
  try {
    req.auth = jwt.verify(header.slice(7), JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Authority check: user needs at least one of the required authorities
const requireAuthorities = (...required) => (req, res, next) => {
  const authorities = req.auth.authorities || [];
  if (!required.some(a => authorities.includes(a))) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Insufficient authorities',
      required,
      yourAuthorities: authorities,
    });
  }
  next();
};

const userInfo = req => ({
  sub: req.auth.sub,
  fullName: req.auth.fullName,
  authorities: req.auth.authorities,
});

// Any authenticated user
app.get('/api/v1/items', authenticate, requireAuthorities('USER', 'MODERATOR', 'ADMIN'), (req, res) => {
  res.json({
    access: 'USER / MODERATOR / ADMIN',
    user: userInfo(req),
    items,
  });
});

// USER and above
app.get('/api/v1/user', authenticate, requireAuthorities('USER', 'MODERATOR', 'ADMIN'), (req, res) => {
  res.json({
    message: 'Hello USER!',
    access: 'USER',
    user: userInfo(req),
  });
});

// MODERATOR and above
app.get('/api/v1/moderator', authenticate, requireAuthorities('MODERATOR', 'ADMIN'), (req, res) => {
  res.json({
    message: 'Hello MODERATOR!',
    access: 'MODERATOR',
    user: userInfo(req),
  });
});

// ADMIN only
app.get('/api/v1/admin', authenticate, requireAuthorities('ADMIN'), (req, res) => {
  res.json({
    message: 'Hello ADMIN!',
    access: 'ADMIN',
    user: userInfo(req),
  });
});

// MODERATOR and above can create
app.post('/api/v1/items', authenticate, requireAuthorities('MODERATOR', 'ADMIN'), (req, res) => {
  const { name, price, description } = req.body || {};
  if (!name || price === undefined) {
    return res.status(400).json({ error: 'Name and price are required' });
  }
  const item = { id: nextId++, name, price, description: description || '' };
  items.push(item);
  res.status(201).json({
    message: 'Item created',
    user: userInfo(req),
    item,
  });
});

// ADMIN only can delete
app.delete('/api/v1/items/:id', authenticate, requireAuthorities('ADMIN'), (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = items.findIndex(item => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Item not found' });
  }
  const [deleted] = items.splice(index, 1);
  res.status(204).send();
});

// ADMIN only statistics
app.get('/api/v1/stats', authenticate, requireAuthorities('ADMIN'), (req, res) => {
  const totalItems = items.length;
  const totalValue = items.reduce((sum, item) => sum + item.price, 0);
  res.json({
    access: 'ADMIN',
    user: userInfo(req),
    stats: {
      totalItems,
      totalValue,
      averagePrice: totalItems ? Math.round((totalValue / totalItems) * 100) / 100 : 0,
    },
  });
});

// Reset demo data (ADMIN only) - used by the demo page and tests
app.post('/api/v1/admin/reset', authenticate, requireAuthorities('ADMIN'), (req, res) => {
  items = initialItems.map(item => ({ ...item }));
  nextId = 4;
  res.json({ message: 'Demo data reset', items });
});

// Demo page for screenshots
app.get('/demo', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'demo.html'));
});

app.get('/', (req, res) => {
  res.json({
    message: 'Task 9 - JWT access to routes with different authorities',
    endpoints: {
      'POST /api/v1/auth/authenticate': 'Get JWT',
      'GET /api/v1/items': 'USER, MODERATOR, ADMIN',
      'GET /api/v1/user': 'USER, MODERATOR, ADMIN',
      'GET /api/v1/moderator': 'MODERATOR, ADMIN',
      'GET /api/v1/admin': 'ADMIN',
      'POST /api/v1/items': 'MODERATOR, ADMIN',
      'DELETE /api/v1/items/:id': 'ADMIN',
      'GET /api/v1/stats': 'ADMIN',
      'POST /api/v1/admin/reset': 'ADMIN (reset demo data)',
      'GET /demo?i=0..9': 'Screenshot demo page',
    },
    users: users.map(u => ({ email: u.email, password: u.password, authorities: u.authorities })),
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Demo page: http://localhost:3000/demo?i=0');
  users.forEach(u => console.log(`  ${u.email} / ${u.password} (${u.authorities.join(', ')})`));
});

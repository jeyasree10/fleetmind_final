const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const MANAGERS_FILE = path.join(__dirname, '../data/managers.json');
const JWT_SECRET = process.env.JWT_SECRET || 'fleetmind_secret_key_123';

function loadManagers() {
  try {
    if (!fs.existsSync(MANAGERS_FILE)) {
      return [];
    }
    const data = fs.readFileSync(MANAGERS_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    console.error('Error loading managers:', err);
    return [];
  }
}

function saveManagers(managers) {
  try {
    fs.writeFileSync(MANAGERS_FILE, JSON.stringify(managers, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving managers:', err);
  }
}

async function login(username, password) {
  const managers = loadManagers();
  const manager = managers.find(m => m.username.toLowerCase() === username.toLowerCase());
  if (!manager) {
    throw new Error('User not found');
  }
  const isMatch = await bcrypt.compare(password, manager.passwordHash);
  if (!isMatch) {
    throw new Error('Invalid credentials');
  }
  
  // Generate token
  const token = jwt.sign({ id: manager.id, username: manager.username }, JWT_SECRET, { expiresIn: '24h' });
  
  // Return user without password hash
  const { passwordHash, ...safeManager } = manager;
  return { token, manager: safeManager };
}

async function register(fields) {
  const { username, password, name, email, phone, region, depotsManaged, employeeId } = fields;
  
  if (!username || !password || !name) {
    throw new Error('Username, password and name are required');
  }
  
  const managers = loadManagers();
  const exists = managers.some(m => m.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    throw new Error('Username already exists');
  }
  
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);
  
  const newManager = {
    id: `MGR-${Date.now()}`,
    username,
    passwordHash,
    name,
    role: 'Fleet Manager',
    email: email || '',
    phone: phone || '',
    region: region || '',
    depotsManaged: depotsManaged || '0',
    employeeId: employeeId || `FM-${Math.floor(1000 + Math.random() * 9000)}`
  };
  
  managers.push(newManager);
  saveManagers(managers);
  
  const token = jwt.sign({ id: newManager.id, username: newManager.username }, JWT_SECRET, { expiresIn: '24h' });
  const { passwordHash: _, ...safeManager } = newManager;
  return { token, manager: safeManager };
}

async function updateProfile(id, updates) {
  const managers = loadManagers();
  const index = managers.findIndex(m => m.id === id);
  if (index === -1) {
    throw new Error('Manager not found');
  }
  
  // Update allowed fields
  const allowedFields = ['name', 'email', 'phone', 'region', 'depotsManaged', 'employeeId', 'role'];
  for (const key of allowedFields) {
    if (updates[key] !== undefined) {
      managers[index][key] = updates[key];
    }
  }
  
  saveManagers(managers);
  
  const { passwordHash, ...safeManager } = managers[index];
  return safeManager;
}

module.exports = {
  login,
  register,
  updateProfile,
  JWT_SECRET
};

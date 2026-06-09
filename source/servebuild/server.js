/* eslint-disable no-use-before-define */
const express = require('express');
const path = require('path');
const app = express();

const APP_NAME = 'neump';
const buildDir = path.join(__dirname, 'build');


const ALLOWED_ORIGINS = [
  process.env.APP_URL,
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
].filter(Boolean);

/**
 * CORS middleware — handles both simple and preflight cross-origin requests.
 * Only origins in ALLOWED_ORIGINS receive CORS headers (OWASP A05).
 */
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Vary', 'Origin');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, Content-Type, Authorization, X-Requested-With');
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  // Respond immediately to preflight OPTIONS requests
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

// Serve build both at root (standalone) and /neump (module federation assets)
app.use(`/${APP_NAME}`, express.static(buildDir));
app.use('/', express.static(buildDir));

app.get('/', function (req, res) {
  res.sendFile(path.join(buildDir, 'index.html'));
});

app.get(`/${APP_NAME}`, function (req, res) {
  res.sendFile(path.join(buildDir, 'index.html'));
});

app.get(`/${APP_NAME}/*`, function (req, res) {
  res.sendFile(path.join(buildDir, 'index.html'));
});

app.get('*', function (req, res) {
  res.sendFile(path.join(buildDir, 'index.html'));
});

app.listen(5001, () => {
  console.log(`App Listening`);
});
 
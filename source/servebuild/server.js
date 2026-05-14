/* eslint-disable no-use-before-define */
const express = require('express');
const path = require('path');
const app = express();

const APP_NAME = 'neump';
const buildDir = path.join(__dirname, 'build');


const ALLOWED_ORIGINS = [
  process.env.APP_URL
].filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Vary', 'Origin'); // Prevent caching of incorrect CORS headers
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
 
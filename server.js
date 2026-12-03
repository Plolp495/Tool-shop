require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { router: authRouter } = require('./auth');
const apiRouter = require('./api');
const { load, DB_PATH } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// гарантируем, что db.json существует и товары засеяны
load();
console.log('JSON-база:', DB_PATH);

app.use('/api/auth', authRouter);
app.use('/api', apiRouter);

app.use(express.static(path.join(__dirname)));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
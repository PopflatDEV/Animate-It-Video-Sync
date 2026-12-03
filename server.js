const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

// Ensure uploads folder exists
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');
app.use('/uploads', express.static('uploads'));
app.use(express.static('public'));

// Configure file uploads
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// In-memory sessions database
const sessions = {};

// 1. Generate a long connection key
app.post('/api/create-session', (req, res) => {
    const longKey = `${uuidv4()}-${uuidv4()}`.replace(/-/g, '');
    sessions[longKey] = {
        connected: false,
        mediaUrl: null,
        currentFrame: 0,
        fps: 30,
        isPlaying: false
    };
    res.json({ key: longKey });
});

// 2. Roblox Studio verifies the key
app.post('/api/connect', (req, res) => {
    const { key } = req.body;
    if (!sessions[key]) return res.status(401).json({ error: 'Invalid Key' });
    
    sessions[key].connected = true;
    res.json({ status: 'Connected to Web Bridge!' });
});

// 3. Upload video/MP3 from the website
app.post('/api/upload/:key', upload.single('media'), (req, res) => {
    const { key } = req.params;
    if (!sessions[key]) return res.status(401).json({ error: 'Invalid Key' });

    sessions[key].mediaUrl = `/uploads/${req.file.filename}`;
    res.json({ mediaUrl: sessions[key].mediaUrl });
});

// 4. Website updates the current frame number
app.post('/api/sync/:key', (req, res) => {
    const { key } = req.params;
    const { currentFrame, isPlaying, fps } = req.body;
    if (!sessions[key]) return res.status(401).json({ error: 'Invalid Key' });

    sessions[key].currentFrame = currentFrame;
    sessions[key].isPlaying = isPlaying;
    if (fps) sessions[key].fps = fps;
    res.sendStatus(200);
});

// 5. Roblox Studio polls this endpoint for the state
app.get('/api/state/:key', (req, res) => {
    const { key } = req.params;
    if (!sessions[key]) return res.status(401).json({ error: 'Invalid Key' });

    res.json(sessions[key]);
});

// Use Render's dynamic port or default to 3000 locally
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Bridge running on port ${PORT}`));
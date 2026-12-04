const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory session store (tracks keys and their current frame state)
const sessions = {};

// 1. Generate a new session key
app.post('/api/create-session', (req, res) => {
    const key = crypto.randomBytes(16).toString('hex');
    sessions[key] = {
        currentFrame: 0,
        isPlaying: false,
        fps: 30
    };
    console.log(`[Server] Created new session key: ${key}`);
    res.json({ key: key });
});

// 2. Receive sync updates from Roblox or the Web Player
app.post('/api/sync/:key', (req, res) => {
    const sessionKey = req.params.key;
    const { currentFrame, isPlaying, fps } = req.body;

    if (!sessions[sessionKey]) {
        sessions[sessionKey] = { currentFrame: 0, isPlaying: false, fps: 30 };
    }

    if (currentFrame !== undefined) sessions[sessionKey].currentFrame = currentFrame;
    if (isPlaying !== undefined) sessions[sessionKey].isPlaying = isPlaying;
    if (fps !== undefined) sessions[sessionKey].fps = fps;

    return res.status(200).json({ success: true, state: sessions[sessionKey] });
});

// 3. Status endpoint for polling state
app.get('/api/status/:key', (req, res) => {
    const sessionKey = req.params.key;
    const session = sessions[sessionKey] || { currentFrame: 0, isPlaying: false, fps: 30 };
    return res.status(200).json(session);
});

// Fallback route to serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));

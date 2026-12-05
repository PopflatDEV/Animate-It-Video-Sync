const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const sessions = {};

// Create session endpoint
app.post('/api/create-session', (req, res) => {
    try {
        const key = crypto.randomBytes(16).toString('hex');
        sessions[key] = {
            currentFrame: 0,
            videoFrameLength: 0,
            isPlaying: false,
            fps: 30,
            lastActive: Date.now()
        };
        console.log(`[Server] Created new session key: ${key}`);
        return res.status(200).json({ key: key });
    } catch (err) {
        console.error("Error creating session:", err);
        return res.status(500).json({ error: "Failed to create session" });
    }
});

app.post('/api/sync/:key', (req, res) => {
    const sessionKey = req.params.key;
    const { currentFrame, videoFrameLength, isPlaying, fps } = req.body;

    if (!sessions[sessionKey]) {
        sessions[sessionKey] = {
            currentFrame: 0,
            videoFrameLength: 0,
            isPlaying: false,
            fps: 30,
            lastActive: Date.now()
        };
    }

    const session = sessions[sessionKey];
    session.lastActive = Date.now();

    if (currentFrame !== undefined) session.currentFrame = currentFrame;
    if (videoFrameLength !== undefined) session.videoFrameLength = videoFrameLength;
    if (isPlaying !== undefined) session.isPlaying = isPlaying;
    if (fps !== undefined) session.fps = fps;

    return res.status(200).json({ success: true, state: session });
});

app.get('/api/status/:key', (req, res) => {
    const sessionKey = req.params.key;
    const session = sessions[sessionKey];
    if (!session) {
        return res.status(404).json({ error: "Session not found" });
    }
    session.lastActive = Date.now();
    return res.status(200).json(session);
});

app.get('/api/stats', (req, res) => {
    const now = Date.now();
    let activeUsers = 0;
    
    for (const key in sessions) {
        if (now - sessions[key].lastActive < 10000) {
            activeUsers++;
        }
    }
    
    res.json({ activeUsers: Math.max(1, activeUsers) });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));

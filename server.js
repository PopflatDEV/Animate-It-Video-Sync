const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory session store
const sessions = {};

// 1. Generate a new session key
app.post('/api/create-session', (req, res) => {
    const key = crypto.randomBytes(16).toString('hex');
    sessions[key] = {
        currentFrame: 0,
        videoFrameLength: 0,
        isPlaying: false,
        fps: 30,
        ownerToken: null // Will be locked to the first client that registers/syncs
    };
    console.log(`[Server] Created new session key: ${key}`);
    res.json({ key: key });
});

// 2. Receive sync updates from Roblox or the Web Player (with ownership protection)
app.post('/api/sync/:key', (req, res) => {
    const sessionKey = req.params.key;
    const { currentFrame, videoFrameLength, isPlaying, fps, clientToken } = req.body;

    if (!sessions[sessionKey]) {
        return res.status(404).json({ error: "Invalid or expired session key" });
    }

    const session = sessions[sessionKey];

    // Lock session ownership to the first token that interacts with it
    if (!session.ownerToken && clientToken) {
        session.ownerToken = clientToken;
    }

    // Prevent external unauthorized keys from overriding state if locked
    if (session.ownerToken && clientToken && session.ownerToken !== clientToken) {
        return res.status(403).json({ error: "Unauthorized: Session key is locked by another client." });
    }

    if (currentFrame !== undefined) session.currentFrame = currentFrame;
    if (videoFrameLength !== undefined) session.videoFrameLength = videoFrameLength;
    if (isPlaying !== undefined) session.isPlaying = isPlaying;
    if (fps !== undefined) session.fps = fps;

    return res.status(200).json({ success: true, state: session });
});

// 3. Status endpoint for polling state
app.get('/api/status/:key', (req, res) => {
    const sessionKey = req.params.key;
    const session = sessions[sessionKey];
    if (!session) {
        return res.status(404).json({ error: "Session not found" });
    }
    return res.status(200).json(session);
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));

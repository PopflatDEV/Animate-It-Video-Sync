const express = require('express');
const path = require('path');
const app = express();

// Middleware to parse JSON payloads from Roblox
app.use(express.json());

// Serve all static files (HTML, CSS, JS) from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

const sessions = {}; // In-memory session store

// Receive sync updates from Roblox
app.post('/api/sync/:key', (req, res) => {
    const sessionKey = req.params.key;
    const { currentFrame, isPlaying, fps } = req.body;

    if (!sessions[sessionKey]) {
        sessions[sessionKey] = { currentFrame: 0, isPlaying: false, fps: 30 };
    }

    sessions[sessionKey].currentFrame = currentFrame !== undefined ? currentFrame : sessions[sessionKey].currentFrame;
    sessions[sessionKey].isPlaying = isPlaying !== undefined ? isPlaying : sessions[sessionKey].isPlaying;
    sessions[sessionKey].fps = fps !== undefined ? fps : sessions[sessionKey].fps;

    console.log(`[Render] Session ${sessionKey} updated -> Frame: ${sessions[sessionKey].currentFrame}`);
    return res.status(200).json({ success: true, state: sessions[sessionKey] });
});

// Status endpoint for the web player HTML page to poll
app.get('/api/status/:key', (req, res) => {
    const sessionKey = req.params.key;
    const session = sessions[sessionKey] || { currentFrame: 0, isPlaying: false, fps: 30 };
    return res.status(200).json(session);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Sync server running on port ${PORT}`));

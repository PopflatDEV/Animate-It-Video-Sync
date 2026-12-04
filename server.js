const express = require('express');
const app = express();

// CRITICAL: This line parses the JSON payload sent by Roblox RequestAsync
app.use(express.json());

const sessions = {}; // Stores your active video sessions

// Receive sync updates from Roblox
app.post('/api/sync/:key', (req, res) => {
    const sessionKey = req.params.key;
    const { currentFrame, isPlaying, fps } = req.body;

    console.log(`[Render Server] Received frame: ${currentFrame} for key: ${sessionKey}`);

    // If session doesn't exist yet, create it dynamically for testing
    if (!sessions[sessionKey]) {
        sessions[sessionKey] = { currentFrame: 0, isPlaying: false, fps: 30 };
    }

    // Update state
    sessions[sessionKey].currentFrame = currentFrame !== undefined ? currentFrame : sessions[sessionKey].currentFrame;
    sessions[sessionKey].isPlaying = isPlaying !== undefined ? isPlaying : sessions[sessionKey].isPlaying;
    sessions[sessionKey].fps = fps !== undefined ? fps : sessions[sessionKey].fps;

    return res.status(200).json({ success: true, state: sessions[sessionKey] });
});

// Status endpoint for the web player HTML page to poll
app.get('/api/status/:key', (req, res) => {
    const sessionKey = req.params.key;
    const session = sessions[sessionKey] || { currentFrame: 0, isPlaying: false, fps: 30 };
    return res.status(200).json(session);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

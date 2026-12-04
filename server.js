const express = require('express');
const path = require('path');
const multer = require('multer');
const crypto = require('crypto');

const app = express();

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // Serve uploaded media files

// Configure Multer for handling file uploads (saved to an 'uploads' directory)
const upload = multer({ dest: 'uploads/' });

// In-memory session store
const sessions = {};

// 1. Generate a new session key
app.post('/api/create-session', (req, res) => {
    const key = crypto.randomBytes(16).toString('hex');
    sessions[key] = {
        currentFrame: 0,
        isPlaying: false,
        fps: 30,
        mediaUrl: null
    };
    console.log(`[Server] Created new session key: ${key}`);
    res.json({ key: key });
});

// 2. Upload media file for a specific session
app.post('/api/upload/:key', upload.single('media'), (req, res) => {
    const sessionKey = req.params.key;
    
    if (!sessions[sessionKey]) {
        return res.status(404).json({ error: "Invalid session key" });
    }

    if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
    }

    // Assign the public URL path for the uploaded media
    sessions[sessionKey].mediaUrl = `/uploads/${req.file.filename}`;
    console.log(`[Server] Media uploaded for session ${sessionKey}: ${req.file.filename}`);

    res.json({ success: true, mediaUrl: sessions[sessionKey].mediaUrl });
});

// 3. Receive sync updates (from Roblox or web player)
app.post('/api/sync/:key', (req, res) => {
    const sessionKey = req.params.key;
    const { currentFrame, isPlaying, fps } = req.body;

    if (!sessions[sessionKey]) {
        sessions[sessionKey] = { currentFrame: 0, isPlaying: false, fps: 30, mediaUrl: null };
    }

    sessions[sessionKey].currentFrame = currentFrame !== undefined ? currentFrame : sessions[sessionKey].currentFrame;
    sessions[sessionKey].isPlaying = isPlaying !== undefined ? isPlaying : sessions[sessionKey].isPlaying;
    sessions[sessionKey].fps = fps !== undefined ? fps : sessions[sessionKey].fps;

    return res.status(200).json({ success: true, state: sessions[sessionKey] });
});

// 4. Status endpoint for polling state
app.get('/api/status/:key', (req, res) => {
    const sessionKey = req.params.key;
    const session = sessions[sessionKey] || { currentFrame: 0, isPlaying: false, fps: 30, mediaUrl: null };
    return res.status(200).json(session);
});

// Fallback to serve index.html for root requests
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));

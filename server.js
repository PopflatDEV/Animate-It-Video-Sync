// Inside your HTML file's setInterval loop:
setInterval(async () => {
    if (!currentKey || !player.src) return;

    try {
        const res = await fetch(`/api/status/${currentKey}`);
        if (res.ok) {
            const data = await res.json();
            
            // Print to browser F12 console to verify data is arriving
            console.log("Polling received frame:", data.currentFrame);

            frameDisplay.innerText = data.currentFrame;

            const targetTime = data.currentFrame / FPS;

            // Only seek if the video metadata is loaded and drift is noticeable
            if (player.readyState >= 1 && Math.abs(player.currentTime - targetTime) > 0.2) {
                player.currentTime = targetTime;
            }

            if (data.isPlaying && player.paused) {
                player.play().catch(err => console.log("Autoplay blocked:", err));
            } else if (!data.isPlaying && !player.paused) {
                player.pause();
            }
        }
    } catch (err) {
        console.error("Polling fetch error:", err);
    }
}, 100);

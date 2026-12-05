// public/worker.js
let timer = null;

self.onmessage = function(e) {
    if (e.data.command === 'start') {
        const { key, interval } = e.data;
        if (timer) clearInterval(timer);

        timer = setInterval(async () => {
            try {
                const res = await fetch('/api/status/' + key);
                if (res.ok) {
                    const state = await res.json();
                    // Send fetched state back to the pop-out window
                    self.postMessage({ success: true, state });
                }
            } catch (err) {
                // Ignore network blips while minimized
            }
        }, interval);
    } else if (e.data.command === 'stop') {
        if (timer) clearInterval(timer);
    }
};

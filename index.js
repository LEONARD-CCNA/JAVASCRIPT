const express = require('express');
const path = require('path');
const { reply } = require('./bot');

const PORT = process.env.PORT || 3000;
const MAX_MESSAGE = 500;

function createApp({ messagesPerMinute = 60 } = {}) {
    const app = express();
    app.disable('x-powered-by');
    app.use((req, res, next) => {
        res.set({
            'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer',
        });
        next();
    });
    app.use(express.json({ limit: '10kb' }));

    // Serve the chat page from the "public" folder
    app.use(express.static(path.join(__dirname, 'public')));

    app.post('/message', limitPerMinute(messagesPerMinute), (req, res) => {
        const { message, context } = req.body ?? {};
        if (typeof message === 'string' && message.length > MAX_MESSAGE) {
            return res.status(400).json({ error: `Please keep messages under ${MAX_MESSAGE} characters.` });
        }
        return res.json(reply(message, context));
    });

    app.get('/health', (req, res) => res.json({ ok: true }));

    // Express's own error page is HTML with a stack trace. The chat page expects JSON, and visitors don't need the trace.
    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        const status = err.status >= 400 && err.status < 500 ? err.status : 500;
        if (status === 500) console.error(err);
        return res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : "That message couldn't be read." });
    });
    return app;
}

// At most `limit` messages a minute from one address, counted in memory
function limitPerMinute(limit) {
    const seen = new Map();
    return (req, res, next) => {
        const now = Date.now();
        let entry = seen.get(req.ip);
        if (!entry || now >= entry.resetAt) {
            if (seen.size > 10_000) seen.clear();
            entry = { count: 0, resetAt: now + 60_000 };
            seen.set(req.ip, entry);
        }
        entry.count += 1;
        if (entry.count > limit) {
            return res.status(429).json({ error: "You're sending messages very quickly. Please wait a minute." });
        }
        return next();
    };
}

// Start the server only when run directly (not when imported by tests)
if (require.main === module) {
    createApp().listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = { createApp };

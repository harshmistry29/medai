const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const zlib = require('zlib');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { warmUpPredictor, shutdownPredictor } = require('./utils/aiPredictor');
const { isGeminiConfigured } = require('./utils/gemini');

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Standard HTTP security headers (zero-dependency Helmet essentials)
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});

// Safe gzip compression for JSON payloads >= 1KB (respects Accept-Encoding q=0 and SSE)
const compressJsonResponses = (req, res, next) => {
    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    const acceptsGzip = /\bgzip\b(?!\s*;\s*q\s*=\s*0(?:\.0+)?\b)/i.test(acceptEncoding);
    if (!acceptsGzip || req.method === 'HEAD') {
        return next();
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
        if (body === undefined || res.headersSent || res.getHeader('Content-Encoding')) {
            return originalJson(body);
        }

        const contentType = String(res.getHeader('Content-Type') || '');
        if (contentType.includes('text/event-stream')) {
            return originalJson(body);
        }

        let serialized;
        try {
            serialized = JSON.stringify(body);
        } catch {
            return originalJson(body);
        }

        if (!serialized || serialized.length < 1024) {
            return originalJson(body);
        }

        const payload = Buffer.from(serialized, 'utf8');
        try {
            const compressed = zlib.gzipSync(payload);
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            return res.send(compressed);
        } catch {
            return originalJson(body);
        }
    };

    return next();
};

app.use(compressJsonResponses);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));
app.use(cookieParser());

// Flexible CORS for development & configured client origin
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://127.0.0.1:5173',
    process.env.CLIENT_URL
]
    .filter(Boolean)
    .flatMap((raw) => String(raw).split(','))
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean);

const corsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS');
        err.status = 403;
        return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));

// Request Timing Logger
app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
        console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl} ${res.statusCode} (${durationMs.toFixed(1)}ms)`);
    });
    next();
});

const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const appointmentRoutes = require('./routes/appointments');
const aiRoutes = require('./routes/ai');
const wellnessRoutes = require('./routes/wellness');
const healthRoutes = require('./routes/health');

// Database Connection
const connectDB = async () => {
    if (!process.env.MONGODB_URI) {
        console.error('MONGODB_URI is not set in server/.env');
        return;
    }
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        doctorRoutes.warmDoctorsCache();
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        console.warn('Server will report degraded status on /api/healthz until MongoDB reconnects.');
    }
};

// Basic & Readiness Health Routes
app.get('/', (req, res) => {
    res.json({ name: 'MedAI API', status: 'running' });
});

app.get('/api/healthz', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    return res.status(dbReady ? 200 : 503).json({
        ok: dbReady,
        dbState: mongoose.connection.readyState,
        geminiConfigured: isGeminiConfigured(),
        uptimeSeconds: Math.round(process.uptime())
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/wellness', wellnessRoutes);
app.use('/api/health', healthRoutes);

// 404 JSON Handler
app.use('/api/*', (req, res) => {
    return res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized JSON Error Handler
app.use((err, req, res, _next) => {
    if (res.headersSent) {
        return;
    }

    if (err?.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Invalid JSON request body.' });
    }
    if (err?.name === 'CastError') {
        return res.status(400).json({ message: 'Invalid identifier format.' });
    }
    if (err?.name === 'ValidationError') {
        const firstMsg = Object.values(err.errors || {})[0]?.message || 'Validation failed.';
        return res.status(400).json({ message: firstMsg });
    }
    if (err?.code === 11000) {
        return res.status(409).json({ message: 'A conflicting record already exists.' });
    }

    const status = Number(err?.status || err?.statusCode) || 500;
    if (status >= 500) {
        console.error('[SERVER ERROR]', err?.stack || err?.message || err);
    }
    const message = status >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : (err?.message || 'Internal server error');

    return res.status(status).json({ message });
});

if (require.main === module) {
    connectDB();
    const server = app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        // Pre-warm the persistent Python ML worker in the background
        warmUpPredictor();
    });

    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`Port ${PORT} is already in use. Stop the existing server or run npm run dev again to clear a stale MedAI server process.`);
            process.exit(1);
        }

        console.error('Server failed to start:', error);
        process.exit(1);
    });

    const shutdown = async (signal) => {
        console.log(`\nReceived ${signal}. Shutting down gracefully...`);
        shutdownPredictor();
        server.close(async () => {
            try {
                await mongoose.connection.close();
            } catch {}
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 5000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;

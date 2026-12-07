const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const zlib = require('zlib');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { warmUpPredictor, shutdownPredictor } = require('./utils/aiPredictor');

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');

// Lightweight zero-dependency gzip compression for JSON/text responses >= 1KB
const compressResponses = (req, res, next) => {
    const acceptEncoding = req.headers['accept-encoding'] || '';
    if (!acceptEncoding.includes('gzip') || req.method === 'HEAD') {
        return next();
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
        if (body === undefined || res.headersSent) {
            return originalJson(body);
        }

        const serialized = JSON.stringify(body);
        if (!serialized || serialized.length < 1024) {
            return originalJson(body);
        }

        zlib.gzip(Buffer.from(serialized, 'utf8'), (err, compressed) => {
            if (err || res.headersSent) {
                return originalJson(body);
            }
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            return res.send(compressed);
        });
        return res;
    };

    return next();
};

app.use(compressResponses);
app.use('/api/ai/analyze-image', express.json({ limit: '12mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ limit: '2mb', extended: true }));
app.use(cookieParser());

// Flexible CORS for development & configured client origin
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    process.env.CLIENT_URL
].filter(Boolean).map((url) => url.replace(/\/$/, ''));

const corsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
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
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        doctorRoutes.warmDoctorsCache();
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        console.warn('Server will continue running, but database features will be unavailable.');
    }
};

connectDB();

// Basic & Health Routes
app.get('/', (req, res) => {
    res.send('MedAI API is running...');
});

app.get('/api/healthz', (req, res) => {
    res.json({
        ok: true,
        dbState: mongoose.connection.readyState,
        uptimeSeconds: Math.round(process.uptime())
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/wellness', wellnessRoutes);
app.use('/api/health', healthRoutes);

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

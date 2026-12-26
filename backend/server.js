import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { sanitizeRequestBody, securityHeaders } from './middleware/security.js';
import { apiLimiter } from './middleware/rateLimiters.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const allowedOrigins = CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean);

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeaders);

app.use(
  cors({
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
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(
  express.json({
    limit: '100kb',
    verify: (req, res, buf) => {
      // Preserve exact raw bytes for Razorpay webhook HMAC verification
      if (req.originalUrl && req.originalUrl.startsWith('/api/payments/webhook')) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(sanitizeRequestBody);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Artificial Jewellery Store API is running',
    health: '/api/health',
  });
});

app.use('/api', apiLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(
      `Server running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect().catch(() => {});
      }
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer();

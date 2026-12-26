import { getDatabaseStatus } from '../config/db.js';

export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'artificial-jewellery-store-api',
    environment: process.env.NODE_ENV || 'development',
    database: getDatabaseStatus(),
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

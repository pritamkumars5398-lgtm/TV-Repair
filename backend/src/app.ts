// RepairCart Express API application entry
import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import apiRoutes from './routes';
import mongoose from 'mongoose';
import { connectDB, getDbError } from './config/db';

// Connect to Database
connectDB();

const app = express();
app.set('trust proxy', true);

// Ensure uploads and public directories exist and serve static files
const uploadsDir = path.join(process.cwd(), 'uploads');
const publicDir = path.join(process.cwd(), 'public');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (error) {
  console.warn('Could not create uploads directory (expected in read-only environments like Vercel):', error);
}
app.use('/uploads', express.static(uploadsDir));
app.use('/public', express.static(publicDir));
app.use('/audio', express.static(publicDir));

// Middlewares
app.use(cors());
app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));

// Default Route
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({ 
    status: 'ok', 
    message: 'TV Repair CRM API is running',
    database: {
      readyState: mongoose.connection.readyState,
      connected: mongoose.connection.readyState === 1,
      error: getDbError(),
    }
  });
});

// Database Connection Middleware for Serverless
app.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    await connectDB();
  } catch (err: any) {
    console.error('Database connection error in request middleware:', err.message);
  }
  next();
});

// Mount API Routes
app.use('/api/v1', apiRoutes);

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
  });
});

export default app;

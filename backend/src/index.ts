import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import authRouter from './routes/auth';
import superAdminRouter from './routes/superAdmin';
import adminRouter from './routes/admin';
import userRouter from './routes/user';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRouter);
app.use('/api/super-admin', superAdminRouter);
app.use('/api/admin', adminRouter);
app.use('/api', userRouter);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server
if (process.env.NODE_ENV !== 'test') {
  app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });
}

export default app;

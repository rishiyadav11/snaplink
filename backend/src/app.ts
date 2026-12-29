import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import errorHandler from './middlewares/errorHandler';
import urlRoutes from './routes/urlRoutes';

const app = express();

// One proxy (Render) sits in front, so req.ip and req.protocol come from it.
app.set('trust proxy', 1);
app.use(express.json({ limit: '10kb' }));
app.use(cors());

app.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/shorten', rateLimit({ windowMs: 60_000, limit: 20 }));
app.use('/api', urlRoutes);
app.use(errorHandler);

export default app;

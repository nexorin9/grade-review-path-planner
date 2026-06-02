import express from 'express';
import { articlesRouter } from './routes/articles.js';
import { tasksRouter } from './routes/tasks.js';
import { departmentsRouter } from './routes/departments.js';
import { progressRouter } from './routes/progress.js';
import { alertsRouter } from './routes/alerts.js';
import { ganttRouter } from './routes/gantt.js';
import { batchRouter } from './routes/batch.js';
import { reportRouter } from './routes/reports.js';
import { searchRouter } from './routes/search.js';
import { localesRouter } from './routes/locales.js';
import { importRouter } from './routes/import.js';
import { articleParser } from './services/article-parser.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/articles', articlesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/departments', departmentsRouter);
app.use('/api/progress', progressRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/gantt', ganttRouter);
app.use('/api/batch', batchRouter);
app.use('/api/reports', reportRouter);
app.use('/api/search', searchRouter);
app.use('/api/import', importRouter);
app.use('/locales', localesRouter);

// Serve static files
app.use(express.static('templates'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Initialize data on startup
async function initializeData() {
  try {
    await articleParser.loadArticles();
    console.log('Articles loaded successfully');
  } catch (error) {
    console.error('Failed to load articles:', error);
  }
}

// Start server
initializeData().then(() => {
  app.listen(PORT, () => {
    console.log(`Grade Review Path Planner running at http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
  });
});

export default app;
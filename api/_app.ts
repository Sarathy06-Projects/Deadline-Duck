import { Hono } from 'hono';
import type { AppVariables } from './_middleware/auth.js';
import { corsMiddleware } from './_middleware/cors.js';
import { handleError, handleNotFound } from './_middleware/errorHandler.js';
import { rateLimit } from './_middleware/rateLimit.js';
import { requestLoggerMiddleware } from './_middleware/requestLogger.js';
import { securityHeadersMiddleware } from './_middleware/securityHeaders.js';
import { authRoutes } from './_routes/auth.js';
import { dashboardRoutes } from './_routes/dashboard.js';
import { focusRoutes } from './_routes/focus.js';
import { goalRoutes } from './_routes/goals.js';
import { habitRoutes } from './_routes/habits.js';
import { healthRoutes } from './_routes/health.js';
import { noteRoutes } from './_routes/notes.js';
import { taskRoutes } from './_routes/tasks.js';
import { userRoutes } from './_routes/users.js';

export function createApp() {
  const app = new Hono<{ Variables: AppVariables }>().basePath('/api');

  app.use('*', requestLoggerMiddleware);
  app.use('*', securityHeadersMiddleware);
  app.use('*', corsMiddleware);
  app.use(
    '*',
    rateLimit({
      windowMs: 60 * 1000,
      max: 120,
      keyPrefix: 'global',
    }),
  );

  app.route('/health', healthRoutes);
  app.route('/auth', authRoutes);
  app.route('/users', userRoutes);
  app.route('/dashboard', dashboardRoutes);
  app.route('/tasks', taskRoutes);
  app.route('/habits', habitRoutes);
  app.route('/goals', goalRoutes);
  app.route('/focus', focusRoutes);
  app.route('/notes', noteRoutes);

  app.notFound(handleNotFound);
  app.onError(handleError);

  return app;
}

const app = createApp();
export type AppType = typeof app;
export default app;

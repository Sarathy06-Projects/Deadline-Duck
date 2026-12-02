import { serve } from '@hono/node-server';
import app from './_app.js';
import { getServerEnv } from './_utils/env.js';

const env = getServerEnv();

serve(
  {
    fetch: app.fetch,
    port: env.PORT,
  },
  (info) => {
    console.info(
      JSON.stringify({
        level: 'info',
        message: `Local serverless API dev server listening on http://localhost:${info.port}/api`,
        environment: env.APP_ENV,
      }),
    );
  },
);

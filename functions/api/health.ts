interface Env {
  APP_NAME?: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  return Response.json(
    {
      ok: true,
      service: env.APP_NAME || 'Tree View Creator',
      runtime: 'cloudflare-pages-functions',
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
};

export const onRequestHead: PagesFunction<Env> = async () => {
  return new Response(null, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
};

export const onRequest: PagesFunction<Env> = async () => {
  return Response.json(
    { ok: false, error: 'Method not allowed. Use GET.' },
    {
      status: 405,
      headers: {
        Allow: 'GET, HEAD, OPTIONS',
        'Cache-Control': 'no-store',
      },
    },
  );
};

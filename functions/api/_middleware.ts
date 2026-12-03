interface Env {
  APP_NAME?: string;
}

const PUBLIC_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-GitHub-Token',
};

function buildApiSecurityHeaders(request: Request): Record<string, string> {
  const hasUserToken = Boolean(request.headers.get('X-GitHub-Token')?.trim());
  const reqHeaders = (request.headers.get('Access-Control-Request-Headers') || '').toLowerCase();
  const requestsToken = reqHeaders.includes('x-github-token');

  if (hasUserToken || requestsToken) {
    const origin = request.headers.get('Origin');
    const requestOrigin = new URL(request.url).origin;
    const headers: Record<string, string> = {
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-GitHub-Token',
      Vary: 'Origin, Access-Control-Request-Headers, X-GitHub-Token',
    };
    if (origin && origin === requestOrigin) {
      headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
  }

  return {
    'X-Content-Type-Options': 'nosniff',
    ...PUBLIC_CORS_HEADERS,
    Vary: 'Origin, Access-Control-Request-Headers, X-GitHub-Token',
  };
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const securityHeaders = buildApiSecurityHeaders(context.request);

  if (context.request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...securityHeaders,
        'Cache-Control': 'no-store',
      },
    });
  }

  try {
    const response = await context.next();
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(securityHeaders)) {
      if (!headers.has(k)) headers.set(k, v);
    }
    if (!headers.has('Cache-Control')) {
      headers.set('Cache-Control', 'no-store');
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return Response.json(
      { ok: false, error: message },
      {
        status: 500,
        headers: {
          ...securityHeaders,
          'Cache-Control': 'private, no-store',
        },
      },
    );
  }
};

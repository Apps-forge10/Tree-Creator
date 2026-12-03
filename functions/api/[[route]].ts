export const onRequest: PagesFunction = async ({ request }) => {
  const pathname = new URL(request.url).pathname;
  return Response.json(
    {
      ok: false,
      error: `API endpoint not found: ${pathname}`,
    },
    {
      status: 404,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
};

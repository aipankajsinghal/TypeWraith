const JSON_HEADERS = { 'content-type': 'application/json' };

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/v1/health') {
      return new Response(JSON.stringify({ ok: true, service: 'typewraith' }), {
        headers: JSON_HEADERS,
      });
    }

    return new Response(
      JSON.stringify({ error: { code: 'not_found', message: 'Unknown API route.' } }),
      { status: 404, headers: JSON_HEADERS },
    );
  },
} satisfies ExportedHandler;

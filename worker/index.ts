interface Env {
    readonly HOMEY_CLIENT_ID: string;
    readonly HOMEY_CLIENT_SECRET: string;
}

const TOKEN_URL = 'https://api.athom.com/oauth2/token';

const refuse = (status: number): Response => Response.json({ error: 'refused' }, { status });

/** Without CORS headers and only for JSON, so no other site can have a visitor's code exchanged here. */
async function exchangeCode(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST' || request.headers.get('content-type') !== 'application/json') {
        return refuse(400);
    }

    const body: unknown = await request.json().catch(() => null);

    if (typeof body !== 'object' || body === null || !('code' in body) || typeof body.code !== 'string') {
        return refuse(400);
    }

    const response = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { Authorization: `Basic ${btoa(`${env.HOMEY_CLIENT_ID}:${env.HOMEY_CLIENT_SECRET}`)}` },
        body: new URLSearchParams({ grant_type: 'authorization_code', code: body.code })
    });

    if (!response.ok) {
        return refuse(502);
    }

    const token = (await response.json()) as { readonly access_token: string };

    // The refresh token stays out: an import takes less than the hour the access token lasts.
    return Response.json({ accessToken: token.access_token }, { headers: { 'Cache-Control': 'no-store' } });
}

export default {
    fetch(request: Request, env: Env): Response | Promise<Response> {
        return new URL(request.url).pathname === '/api/homey/token' ? exchangeCode(request, env) : refuse(404);
    }
};

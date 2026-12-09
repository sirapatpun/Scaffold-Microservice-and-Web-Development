import { expect, test } from 'bun:test';
import { authDemoRoutes } from '../src/auth';


function request(path: string, cookie?: string) {
    const headers = new Headers();

    if (cookie) {
        headers.set('cookie', cookie);
    }

    return authDemoRoutes.handle(
        new Request('http://localhost' + path, { headers })
    );
}


test('rejects a request without a session', async () => {
    const response = await request('/api/v1/week7/demo/products');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
        error: { code: 'UNAUTHENTICATED' }
    });
});

test('rejects an unknown session', async () => {
    const response = await request(
        '/api/v1/week7/demo/products',
        'demo_session=unknown'
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
        error: { code: 'UNAUTHENTICATED' }
    });
});

test('allows buyer products but denies admin audit', async () => {
    const cookie = 'demo_session=week7-test-buyer';
    const products = await request('/api/v1/week7/demo/products', cookie);
    const audit = await request('/api/v1/week7/demo/admin/audit', cookie);
    expect(products.status).toBe(200);
    expect(await products.json()).toEqual({
        data: [
            { id: 'res-201', code: 'ADP-USB-C-01', name: 'USB-C Adapter' },
            { id: 'res-202', code: 'KBD-WL-02', name: 'Wireless Keyboard' }
        ]
    });
    expect(audit.status).toBe(403);
    expect(await audit.json()).toEqual({
        error: { code: 'FORBIDDEN' }
    });
});

test('allows the seeded admin session to access admin audit', async () => {
    const response = await request(
        '/api/v1/week7/demo/admin/audit',
        'demo_session=week7-test-admin'
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { allowed: true } });
});

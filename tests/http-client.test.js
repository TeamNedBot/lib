import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { HTTPClient } from '../packages/http-client/dist/index.js';
import { Logger } from '../packages/logger/dist/index.js';

const server = createServer((request, response) => {
    if (request.method === 'POST') {
        const chunks = [];

        request.on('data', chunk => chunks.push(Buffer.from(chunk)));
        request.on('end', () => {
            response.writeHead(201, { 'Content-Type': 'application/json' });
            response.end(Buffer.concat(chunks).toString());
        });

        return;
    }

    response.writeHead(request.url === '/missing' ? 404 : 200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ url: request.url, userAgent: request.headers['user-agent'] }));
});

let baseUrl;

before(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

describe('HTTPClient', () => {
    const client = new HTTPClient({
        logger: new Logger({ timestamps: false, level: 'error' }),
        userAgent: 'NedBot-Test/1.0'
    });

    it('sends GET requests with query parameters and the configured user agent', async () => {
        const response = await client.get(`${baseUrl}/test`, {
            query: { search: 'ned bot', page: 2 }
        });

        assert.equal(response.status, 200);
        assert.equal(response.data.url, '/test?search=ned+bot&page=2');
        assert.equal(response.data.userAgent, 'NedBot-Test/1.0');
    });

    it('serialises JSON request bodies and parses JSON responses', async () => {
        const response = await client.post(`${baseUrl}/post`, { message: 'hello' });

        assert.equal(response.status, 201);
        assert.deepEqual(response.data, { message: 'hello' });
    });

    it('returns non-success HTTP statuses without throwing', async () => {
        const response = await client.get(`${baseUrl}/missing`);

        assert.equal(response.status, 404);
    });

    it('retries configured idempotent requests after retryable statuses', async () => {
        let attempts = 0;
        const retryServer = createServer((_request, response) => {
            attempts++;
            response.writeHead(attempts === 1 ? 503 : 200, { 'Content-Type': 'application/json' });
            response.end(JSON.stringify({ attempts }));
        });

        await new Promise(resolve => retryServer.listen(0, '127.0.0.1', resolve));
        const retryUrl = `http://127.0.0.1:${retryServer.address().port}`;

        try {
            const retryingClient = new HTTPClient({
                logger: new Logger({ timestamps: false, level: 'error' }),
                userAgent: 'NedBot-Test/1.0',
                retries: 1,
                retryDelay: 0
            });
            const response = await retryingClient.get(retryUrl);

            assert.equal(response.status, 200);
            assert.equal(response.data.attempts, 2);
        } finally {
            await new Promise((resolve, reject) => retryServer.close(error => error ? reject(error) : resolve()));
        }
    });
});
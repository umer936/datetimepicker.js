const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { npmVersionStatus } = require('../scripts/npm-version-status.js');

async function withRegistry(handler, run) {
    const requests = [];
    const server = http.createServer((req, res) => {
        requests.push(req.url);
        handler(req, res);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
        await run(`http://127.0.0.1:${server.address().port}/`, requests);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
}

test('npm version status distinguishes published, missing and failed lookups', async () => {
    await withRegistry((req, res) => {
        if (req.url === '/datetimepicker.js/1.4.5') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ name: 'datetimepicker.js', version: '1.4.5' }));
        } else if (req.url === '/@scope%2Fpkg/2.0.0') {
            res.writeHead(404);
            res.end('{}');
        } else if (req.url === '/datetimepicker.js/9.9.9') {
            res.writeHead(404);
            res.end('{}');
        } else if (req.url === '/datetimepicker.js/1.0.0') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ error: 'unexpected' }));
        } else {
            res.writeHead(req.url.includes('401') ? 401 : 503);
            res.end('{}');
        }
    }, async (registry, requests) => {
        assert.equal(await npmVersionStatus('datetimepicker.js', '1.4.5', registry), true);
        assert.equal(await npmVersionStatus('datetimepicker.js', '9.9.9', registry), false);
        assert.equal(await npmVersionStatus('@scope/pkg', '2.0.0', registry), false);
        await assert.rejects(npmVersionStatus('datetimepicker.js', '1.0.0', registry), /without matching version/);
        await assert.rejects(npmVersionStatus('datetimepicker.js', '401', registry), /HTTP 401/);
        await assert.rejects(npmVersionStatus('datetimepicker.js', '5.0.0', registry), /HTTP 503/);
        await assert.rejects(npmVersionStatus('', '1.0.0', registry), /required/);
        assert.ok(requests.includes('/@scope%2Fpkg/2.0.0'));
    });

    // Closed port: network failure must reject, not report the version as absent.
    const closed = http.createServer();
    await new Promise((resolve) => closed.listen(0, '127.0.0.1', resolve));
    const port = closed.address().port;
    await new Promise((resolve) => closed.close(resolve));
    await assert.rejects(npmVersionStatus('datetimepicker.js', '1.4.5', `http://127.0.0.1:${port}`));
});

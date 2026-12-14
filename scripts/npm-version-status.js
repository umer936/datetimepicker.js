#!/usr/bin/env node
'use strict';

// Prints `exists=true` or `exists=false` for a package version on the npm registry.
// Only HTTP 200 and 404 are conclusive; any other status or network failure exits non-zero
// so a release workflow never mistakes a registry/auth outage for an unpublished version.

const fs = require('fs');

async function npmVersionStatus(name, version, registry = 'https://registry.npmjs.org') {
    if (!name || !version) {
        throw new Error('Package name and version are required.');
    }
    const base = registry.replace(/\/+$/, '');
    const url = `${base}/${encodeURIComponent(name).replace(/^%40/, '@')}/${encodeURIComponent(version)}`;
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (response.status === 200) {
        const body = await response.json();
        if (body && body.version === version) {
            return true;
        }
        throw new Error(`Registry returned 200 for ${url} without matching version metadata.`);
    }
    if (response.status === 404) {
        return false;
    }
    throw new Error(`Registry lookup for ${url} failed with HTTP ${response.status}.`);
}

async function main() {
    const [name, version] = process.argv.slice(2);
    const exists = await npmVersionStatus(name, version, process.env.NPM_REGISTRY_URL || undefined);
    const line = `exists=${exists}\n`;
    if (process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(process.env.GITHUB_OUTPUT, line);
    }
    process.stdout.write(line);
}

if (require.main === module) {
    main().catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}

module.exports = { npmVersionStatus };

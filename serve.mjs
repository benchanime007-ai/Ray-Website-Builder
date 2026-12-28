// Optional local development server. GitHub Pages serves the site directly.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('./src/', import.meta.url);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff'
};

// Serve the application files only, never local drafts, Git data or environment files.
export async function getPublicFiles() {
  const files = new Map();
  for (const directory of ['', 'media/', 'fonts/']) {
    const entries = await readdir(new URL(directory, root), { withFileTypes: true });
    for (const entry of entries) {
      const name = entry.name;
      const mime = mimeTypes[extname(name)];
      if (!mime || !entry.isFile() || !/^[\w.-]+$/.test(name) || name.startsWith('.')) continue;
      files.set('/' + directory + name, { url: new URL(directory + name, root), mime });
    }
  }
  files.set('/', files.get('/index.html'));
  return files;
}

export async function buildServer() {
  const files = await getPublicFiles();
  return createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    const file = files.get(path);
    if (!file || !['HEAD', 'GET'].includes(request.method)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const bytes = await readFile(file.url);
      response.writeHead(200, {
        'Content-Type': file.mime,
        'Cache-Control': 'no-store',
        'Content-Length': bytes.length
      });
      response.end(request.method === 'HEAD' ? undefined : bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  const server = await buildServer();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? 'Port ' + port + ' is busy. Stop the other server or set another PORT.'
      : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    console.log('Ray is running at http://127.0.0.1:' + server.address().port + '/');
    console.log('Press Ctrl+C to stop.');
  });
}

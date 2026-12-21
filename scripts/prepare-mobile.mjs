import { cp, mkdir, rm } from 'node:fs/promises';

await rm('mobile-web', { recursive: true, force: true });
await mkdir('mobile-web', { recursive: true });
await cp('src', 'mobile-web', { recursive: true });
await cp('mobile-bridge.js', 'mobile-web/mobile-bridge.js');
const index = 'mobile-web/index.html';
let html = await (await import('node:fs/promises')).readFile(index, 'utf8');
html = html.replace('<title>监工</title>', '<title>监工</title>\n<script src="mobile-bridge.js"></script>');
await (await import('node:fs/promises')).writeFile(index, html, 'utf8');

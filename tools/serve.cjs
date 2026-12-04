const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
const root = path.resolve(__dirname, '..');
http
  .createServer((req, res) => {
    let file;
    try {
      file = path.resolve(
        root,
        '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      );
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (file === root) file = path.join(root, 'index.html');
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404).end();
        return;
      }
      res.setHeader(
        'Content-Type',
        {
          '.html': 'text/html; charset=utf-8',
          '.js': 'application/javascript; charset=utf-8',
          '.css': 'text/css; charset=utf-8',
          '.webm': 'video/webm',
          '.vtt': 'text/vtt; charset=utf-8',
          '.mp4': 'video/mp4',
          '.pdf': 'application/pdf',
          '.svg': 'image/svg+xml',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.ttf': 'font/ttf',
        }[path.extname(file)] || 'application/octet-stream'
      );
      res.end(data);
    });
  })
  .listen(Number(process.env.PORT ?? 8000), '127.0.0.1', function () {
    console.log(`http://localhost:${this.address().port}`);
  });

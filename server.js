import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

import {
  showQuestList,
  createQuest,
  completeQuest,
  deleteQuest
} from './handlers/quest-handler.js';

const port = Number(process.env.PORT)||8000;

const server = http.createServer(async (req, res) => {
  console.log(`${req.method} ${req.url}`);

  // CSS
  if (req.method === 'GET' && req.url === '/style.css') {
    try {
      const css = await fs.readFile(
        path.join(process.cwd(), 'public', 'style.css')
      );

      res.writeHead(200, {
        'Content-Type': 'text/css; charset=utf-8'
      });

      res.end(css);
    } catch (error) {
      console.error(error);

      res.writeHead(500, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      res.end('Internal Server Error');
    }

    return;
  }

  if (req.method === 'GET' && req.url === '/') {
    await showQuestList(req, res);
    return;
  }

  if (req.method === 'POST' && req.url === '/quests') {
    await createQuest(req, res);
    return;
  }

  if (
    req.method === 'POST' &&
    req.url === '/quests/complete'
  ) {
    await completeQuest(req, res);
    return;
  }

  if (
    req.method === 'POST' &&
    req.url === '/quests/delete'
  ) {
    await deleteQuest(req, res);
    return;
  }

  res.writeHead(404, {
    'Content-Type': 'text/plain; charset=utf-8'
  });

  res.end('Not Found');
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Listening on ${port}`);
});
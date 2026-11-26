import path from 'node:path';
import pug from 'pug';

import { prisma } from '../lib/prisma.js';

// POSTされたフォームデータを読み取る
function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', chunk => {
      body += chunk;
    });

    req.on('end', () => {
      resolve(body);
    });

    req.on('error', error => {
      reject(error);
    });
  });
}

// Quest一覧を表示
export async function showQuestList(req, res) {
  try {
    const quests = await prisma.quest.findMany({
      orderBy: {
        createdAt: 'desc'
      }
    });

    const player = await prisma.player.upsert({
      where: {
        id: 1
      },
      update: {},
      create: {
        id: 1,
        xp: 0
      }
    });

    const level = Math.floor(player.xp / 100) + 1;

    const html = pug.renderFile(
      path.join(process.cwd(), 'views', 'index.pug'),
      {
        quests,
        player,
        level
      }
    );

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8'
    });

    res.end(html);

  } catch (error) {
    console.error(error);

    res.writeHead(500, {
      'Content-Type': 'text/plain; charset=utf-8'
    });

    res.end('Internal Server Error');
  }
}

// Quest作成
export async function createQuest(req, res) {
  try {
    const body = await readRequestBody(req);
    const params = new URLSearchParams(body);

    const title = params.get('title')?.trim();
    const rewardXp = Number(params.get('rewardXp'));

    if (
      !title ||
      !Number.isInteger(rewardXp) ||
      rewardXp <= 0
    ) {
      res.writeHead(400, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      res.end('Invalid quest data');
      return;
    }

    await prisma.quest.create({
      data: {
        title,
        rewardXp
      }
    });

    redirectToHome(res);

  } catch (error) {
    handleServerError(res, error);
  }
}

// Quest完了
export async function completeQuest(req, res) {
  try {
    const body = await readRequestBody(req);
    const params = new URLSearchParams(body);

    const questId = Number(params.get('id'));

    if (!Number.isInteger(questId) || questId <= 0) {
      res.writeHead(400, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      res.end('Invalid quest id');
      return;
    }

    const result = await prisma.$transaction(async tx => {
      const quest = await tx.quest.findUnique({
        where: {
          id: questId
        }
      });

      if (!quest) {
        return {
          status: 'not-found'
        };
      }

      if (quest.completed) {
        return {
          status: 'already-completed'
        };
      }

      await tx.quest.update({
        where: {
          id: questId
        },
        data: {
          completed: true
        }
      });

      await tx.player.upsert({
        where: {
          id: 1
        },
        update: {
          xp: {
            increment: quest.rewardXp
          }
        },
        create: {
          id: 1,
          xp: quest.rewardXp
        }
      });

      return {
        status: 'completed'
      };
    });

    if (result.status === 'not-found') {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      res.end('Quest not found');
      return;
    }

    redirectToHome(res);

  } catch (error) {
    handleServerError(res, error);
  }
}

// Quest削除
export async function deleteQuest(req, res) {
  try {
    const body = await readRequestBody(req);
    const params = new URLSearchParams(body);

    const questId = Number(params.get('id'));

    if (!Number.isInteger(questId) || questId <= 0) {
      res.writeHead(400, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      res.end('Invalid quest id');
      return;
    }

    const quest = await prisma.quest.findUnique({
      where: {
        id: questId
      }
    });

    if (!quest) {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      res.end('Quest not found');
      return;
    }

    await prisma.quest.delete({
      where: {
        id: questId
      }
    });

    redirectToHome(res);

  } catch (error) {
    handleServerError(res, error);
  }
}

// トップページへリダイレクト
function redirectToHome(res) {
  res.writeHead(303, {
    Location: '/'
  });

  res.end();
}

// 500エラー
function handleServerError(res, error) {
  console.error(error);

  res.writeHead(500, {
    'Content-Type': 'text/plain; charset=utf-8'
  });

  res.end('Internal Server Error');
}
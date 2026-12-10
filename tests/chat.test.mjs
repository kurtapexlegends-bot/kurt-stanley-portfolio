import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it } from 'node:test';
import { createServer } from 'vite';
import portfolioJson from '../src/data/portfolio.json' with { type: 'json' };
import {
  createDeltaSanitizer,
  normalizeHistory,
} from '../src/utils/chat/chatStreamSanitizer.ts';

const ORIGINAL_ENV = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  GEMINI_API_BASE_URL: process.env.GEMINI_API_BASE_URL,
};
const ORIGINAL_FETCH = globalThis.fetch;

let viteServer;
let chatHandler;
let generateChatReply;

before(async () => {
  viteServer = await createServer({
    configFile: false,
    cacheDir: 'node_modules/.vite-test',
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  const chatMod = await viteServer.ssrLoadModule('/api/chat.ts');
  const engineMod = await viteServer.ssrLoadModule('/src/utils/chatEngine.ts');
  chatHandler = chatMod.default;
  generateChatReply = engineMod.generateChatReply;
});

after(async () => {
  await viteServer?.close();
});

function restoreAll() {
  globalThis.fetch = ORIGINAL_FETCH;
  for (const [key, value] of Object.entries(ORIGINAL_ENV)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function makeChatPost(body, extraHeaders = {}) {
  return new Request('https://kurt-stanley-portfolio.vercel.app/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://kurt-stanley-portfolio.vercel.app',
      Host: 'kurt-stanley-portfolio.vercel.app',
      'Sec-Fetch-Site': 'same-origin',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
}

afterEach(restoreAll);

describe('chatStreamSanitizer', () => {
  it('strips leading assistant greetings, merges consecutive turns, and ends on assistant', () => {
    const normalized = normalizeHistory([
      { role: 'assistant', text: 'Hi — ask me anything!' },
      { role: 'user', text: 'First question' },
      { role: 'user', text: 'Follow up right away' },
      { role: 'assistant', text: 'Answer one' },
      { role: 'assistant', text: 'Answer two' },
      { role: 'user', text: 'Orphan trailing user turn' },
    ]);

    assert.deepEqual(normalized, [
      { role: 'user', text: 'First question\nFollow up right away' },
      { role: 'assistant', text: 'Answer one\nAnswer two' },
    ]);
  });

  it('sanitizes markdown syntax cleanly even when split across SSE chunks', () => {
    const sanitizer = createDeltaSanitizer();
    const chunks = [
      '## Over',
      'view\n\nKurt built *',
      '*LikhangKamay*',
      '* using `Laravel 12`.\n-',
      ' Uses [PayMongo](https://paymongo.com) webhooks\n*',
      ' Runs on *Neon* PostgreSQL\n\n\n\nDone.',
    ];

    let output = '';
    for (const chunk of chunks) {
      output += sanitizer.push(chunk);
    }
    output += sanitizer.flush();

    assert.equal(
      output,
      'Overview\n\nKurt built LikhangKamay using Laravel 12.\n• Uses PayMongo webhooks\n• Runs on Neon PostgreSQL\n\nDone.'
    );
  });
});

describe('api/chat', () => {
  it('rejects GET with 405 and cross-origin POST with 403', async () => {
    const getRes = await chatHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/chat', {
        method: 'GET',
      })
    );
    assert.equal(getRes.status, 405);

    const crossRes = await chatHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
          Host: 'kurt-stanley-portfolio.vercel.app',
          'Sec-Fetch-Site': 'cross-site',
        },
        body: JSON.stringify({ message: 'hi' }),
      })
    );
    assert.equal(crossRes.status, 403);
  });

  it('returns 503 when GEMINI_API_KEY is absent', async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await chatHandler.fetch(
      makeChatPost({ message: 'Tell me about LikhangKamay' })
    );
    assert.equal(res.status, 503);
    const json = await res.json();
    assert.equal(json.code, 'unconfigured');
  });

  it('validates invalid payload without burning rate limit and streams sanitized SSE with strict Gemini alternation', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    const encoder = new TextEncoder();
    let capturedBody = null;

    globalThis.fetch = async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? '{}'));
      const ssePayload = [
        `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'internal reasoning', thought: true }] } }] })}\n\n`,
        `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: '**Likhang' }] } }] })}\n\n`,
        `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Kamay** uses `Laravel`.\n* Live on Vercel' }] } }] })}\n\n`,
      ].join('');
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(ssePayload));
          controller.close();
        },
      });
      return new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      });
    };

    const badRes = await chatHandler.fetch(
      makeChatPost({ message: '   ' }, { 'X-Forwarded-For': '198.51.100.88' })
    );
    assert.equal(badRes.status, 400);

    const res = await chatHandler.fetch(
      makeChatPost(
        {
          message: 'How does LikhangKamay work?',
          history: [
            { role: 'assistant', text: 'Synthetic greeting should be stripped' },
            { role: 'user', text: 'Hi' },
            { role: 'assistant', text: 'Hello' },
          ],
        },
        { 'X-Forwarded-For': '198.51.100.88' }
      )
    );

    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/);
    assert.deepEqual(
      capturedBody.contents.map((c) => c.role),
      ['user', 'model', 'user']
    );

    const bodyText = await res.text();
    const events = bodyText
      .trim()
      .split('\n\n')
      .map((frame) => JSON.parse(frame.replace(/^data:\s*/, '')));
    const combined = events
      .filter((e) => typeof e.delta === 'string')
      .map((e) => e.delta)
      .join('');

    assert.equal(combined, 'LikhangKamay uses Laravel.\n• Live on Vercel');
    assert.equal(events[events.length - 1].done, true);
  });
});

describe('chatEngine', () => {
  it('matches Laravel precisely without leaking PHP/MySQL or duplicates', () => {
    const reply = generateChatReply('Does Kurt know Laravel?', portfolioJson);
    assert.match(reply.text, /Laravel 12/);
    assert.doesNotMatch(reply.text, /PHP 8\.2\+/);
    assert.doesNotMatch(reply.text, /MySQL/);
    assert.doesNotMatch(reply.text, /\.\./);
  });

  it('prevents 4-letter fuzzy false positives like code -> node or text -> next', () => {
    const codeReply = generateChatReply('code', portfolioJson);
    assert.doesNotMatch(codeReply.text, /Node\.js \/ Express/);

    const textReply = generateChatReply('text', portfolioJson);
    assert.doesNotMatch(textReply.text, /Next\.js/);
  });

  it('keeps starter/follow-up chips instant and escalates Tagalog, analytical, and technical queries', () => {
    const instantFeatured = generateChatReply('Featured builds', portfolioJson);
    assert.equal(Boolean(instantFeatured.shouldEscalateToAi), false);
    assert.doesNotMatch(instantFeatured.text, /\.\./);

    const instantArch = generateChatReply('LikhangKamay architecture', portfolioJson);
    assert.equal(Boolean(instantArch.shouldEscalateToAi), false);
    assert.ok(
      !instantArch.followUps?.some((f) => f.toLowerCase() === 'likhangkamay architecture'),
      'Follow-ups must not repeat the exact question just asked'
    );

    const tagalog = generateChatReply('kaya ba ni kurt gumawa ng react app?', portfolioJson);
    assert.equal(tagalog.shouldEscalateToAi, true);

    const technical = generateChatReply('How does LikhangKamay handle PayMongo webhooks?', portfolioJson);
    assert.equal(technical.shouldEscalateToAi, true);
  });

  it('uses accurate freelance and post-grad availability wording in fallback copy', () => {
    const fallback = generateChatReply('tell me a banana pancake recipe', portfolioJson);
    assert.equal(fallback.shouldEscalateToAi, true);
    assert.doesNotMatch(fallback.text, /486-hour OJT availability/i);
    assert.match(fallback.text, /freelance or post-grad availability/i);
  });
});

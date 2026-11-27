import http from 'node:http';

const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';

/**
 * Lightweight Node.js API scaffold for JeevanSetu AI.
 * Phase 1 exposes health and capability metadata only.
 * Real Sarvam AI (Phase 2), Scheme Discovery (Phase 4), and Bill Shield OCR/Analysis (Phase 5)
 * will be mounted behind these server-side routes using private environment variables.
 */
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        service: 'jeevansetu-ai-backend',
        phase: 1,
        mode: 'demonstration',
        status: 'ok',
        integrations: {
          sarvamVoice: Boolean(process.env.SARVAM_API_KEY),
          geminiReasoning: Boolean(process.env.GEMINI_API_KEY),
        },
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  if (url.pathname.startsWith('/api/v1/')) {
    res.writeHead(501);
    res.end(
      JSON.stringify({
        error: 'Not Implemented in Phase 1',
        message:
          'Phase 1 runs in frontend demonstration mode. Live AI endpoints will be activated in Phases 2–5.',
      })
    );
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not Found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[JeevanSetu API] Lightweight Phase 1 server listening on http://127.0.0.1:${PORT}`);
});

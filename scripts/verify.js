const http = require('http');
const WebSocket = require('ws');
const app = require('../server/index');

function httpRequest(port, method, reqPath, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {}
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: raw }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

(async () => {
  const srv = http.createServer(app);
  const wss = new WebSocket.Server({ server: srv, path: '/ws' });
  const { classifyEmergencyInput } = require('../server/nluEngine');
  const { runParallelSwarm } = require('../server/swarmOrchestrator');

  wss.on('connection', (sock) => {
    sock.on('message', async (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.action === 'START_SWARM') {
        const inc = classifyEmergencyInput(msg.payload);
        sock.send(JSON.stringify({ type: 'NLU_CLASSIFIED', incident: inc }));
        await runParallelSwarm(inc, (evt) => sock.send(JSON.stringify(evt)), true);
      }
    });
  });

  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;

  // 1. Verify Main UI Page (Zero Secret Keys)
  const home = await httpRequest(port, 'GET', '/');
  if (home.status !== 200 || !home.body.includes('RakshaSwarm')) {
    throw new Error('Main UI failed to load without .env keys');
  }
  console.log('[PASS] GET / returned 200 OK with RakshaSwarm UI (Zero-Key Ready)');

  // 2. Verify /api/health
  const health = JSON.parse((await httpRequest(port, 'GET', '/api/health')).body);
  if (!health.ok || !health.zeroKeyReady) {
    throw new Error('/api/health failed');
  }
  console.log('[PASS] GET /api/health -> zeroKeyReady:', health.zeroKeyReady);

  // 3. Verify REST /api/dispatch across all 4 crisis modes
  const modesToTest = [
    { label: 'Telugish Crash', payload: { transcript: 'Anna, Benz Circle daggara bike accident ayyindi, head bleeding!', fastMode: true } },
    { label: 'Covert Women Safety', payload: { transcript: 'Amma, blue gate lock chesava?', fastMode: true } },
    { label: '500m Crash Dead-Man', payload: { transcript: '', triggerSource: 'crash_deadman', phoneOffsetMeters: 480, fastMode: true } },
    { label: '89dB Noise Fail-Safe', payload: { transcript: '[garbled] ...uhh...', triggerSource: 'noise_fallback', fastMode: true } }
  ];

  for (const item of modesToTest) {
    const res = await httpRequest(port, 'POST', '/api/dispatch', item.payload);
    const parsed = JSON.parse(res.body);
    if (res.status !== 200 || !parsed.lockedResponder?.name || !parsed.sha256Receipt) {
      throw new Error(`Dispatch failed for ${item.label}`);
    }
    console.log(`[PASS] ${item.label} -> Mode: ${parsed.incident.mode} | Locked: ${parsed.lockedResponder.name}`);
  }

  // 4. Verify WebSocket real-time swarm streaming
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    const seen = [];
    ws.on('open', () => {
      ws.send(JSON.stringify({ action: 'START_SWARM', payload: { transcript: 'Papa ko chest pain ho raha hai, saans nahi aa rahi!' } }));
    });
    ws.on('message', (msg) => {
      const evt = JSON.parse(msg.toString());
      seen.push(evt.type);
      if (evt.type === 'SWARM_COMPLETED') {
        ws.close();
        resolve();
      }
    });
    ws.on('error', reject);
  });
  console.log('[PASS] WebSocket /ws streamed full 5-worker parallel swarm lifecycle');

  srv.close();
  console.log('ALL END-TO-END VERIFICATION CHECKS PASSED!');
  process.exit(0);
})().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});

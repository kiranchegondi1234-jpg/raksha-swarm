const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const { classifyEmergencyInput } = require('./nluEngine');
const { runParallelSwarm } = require('./swarmOrchestrator');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Keep recent dispatches in memory for instant audit view
const recentIncidents = [];

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'raksha-swarm',
    version: '1.0.0',
    zeroKeyReady: true,
    optionalKeysConfigured: {
      GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY),
      TWILIO_ACCOUNT_SID: Boolean(process.env.TWILIO_ACCOUNT_SID)
    },
    uptimeSeconds: Math.round(process.uptime())
  });
});

app.get('/api/incidents', (_req, res) => {
  res.json({ incidents: recentIncidents.slice(0, 15) });
});

// REST fallback endpoint (works both locally and on serverless platforms like Vercel)
app.post('/api/dispatch', async (req, res) => {
  try {
    const incident = classifyEmergencyInput(req.body || {});
    const summary = await runParallelSwarm(incident, () => {}, Boolean(req.body?.fastMode));
    recentIncidents.unshift({
      incidentId: summary.incident.incidentId,
      timestamp: summary.incident.timestamp,
      mode: summary.incident.mode,
      language: summary.incident.detectedLanguage.label,
      landmark: summary.incident.location.landmarkName,
      lockedResponder: summary.lockedResponder.name,
      etaMinutes: summary.lockedResponder.etaMinutes,
      sha256Receipt: summary.sha256Receipt
    });
    if (recentIncidents.length > 30) recentIncidents.pop();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: 'Swarm dispatch failed', detail: err.message });
  }
});

// Catch-all SPA route
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (socket) => {
  socket.send(
    JSON.stringify({
      type: 'WS_CONNECTED',
      zeroKeyReady: true,
      llmStatus: process.env.GEMINI_API_KEY ? 'Cloud LLM Key Active' : 'Key not set — Local Multilingual Crisis NLU Active'
    })
  );

  socket.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.action === 'START_SWARM') {
        const incident = classifyEmergencyInput(msg.payload || {});
        socket.send(JSON.stringify({ type: 'NLU_CLASSIFIED', incident }));

        const summary = await runParallelSwarm(incident, (evt) => {
          if (socket.readyState === 1) {
            socket.send(JSON.stringify(evt));
          }
        });

        recentIncidents.unshift({
          incidentId: summary.incident.incidentId,
          timestamp: summary.incident.timestamp,
          mode: summary.incident.mode,
          language: summary.incident.detectedLanguage.label,
          landmark: summary.incident.location.landmarkName,
          lockedResponder: summary.lockedResponder.name,
          etaMinutes: summary.lockedResponder.etaMinutes,
          sha256Receipt: summary.sha256Receipt
        });
        if (recentIncidents.length > 30) recentIncidents.pop();
      }
    } catch (err) {
      if (socket.readyState === 1) {
        socket.send(JSON.stringify({ type: 'ERROR', detail: err.message }));
      }
    }
  });
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`[RakshaSwarm] Voice-First Emergency Swarm running at http://localhost:${PORT} (Zero-Key Ready)`);
  });
}

module.exports = app;

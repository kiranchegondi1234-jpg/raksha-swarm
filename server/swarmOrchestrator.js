const crypto = require('crypto');
const { buildVoiceResponse } = require('./nluEngine');

const HOSPITAL_AND_PATROL_POOLS = {
  Vijayawada: {
    medical: [
      { id: 'node-1', target: 'Govt General Hospital (GGH) Trauma Desk', distanceKm: 1.8, simulatedOutcome: 'FAILOVER_FULL', delayMs: 1450, failReason: '0/12 Trauma ICU beds free — Circuit breaker failover triggered' },
      { id: 'node-2', target: 'Manipal Hospital Tadepalli Triage Line', distanceKm: 2.9, simulatedOutcome: 'FAILOVER_TIMEOUT', delayMs: 1950, failReason: 'Line busy >8s SLA threshold — Rerouting worker thread' },
      { id: 'node-3', target: 'Ramesh Hospitals Cardiac & Trauma ICU (MG Rd)', distanceKm: 2.3, simulatedOutcome: 'LOCKED_WINNER', delayMs: 2500, lockDetail: 'ICU Bed #4 + ALS Ambulance AP-16-EM-4092 Locked', etaMinutes: 6 }
    ],
    stealth: [
      { id: 'node-1', target: 'Beat Patrol #04 (Auto Nagar Outpost)', distanceKm: 2.4, simulatedOutcome: 'FAILOVER_FULL', delayMs: 1200, failReason: 'Unit engaged on highway call — Failing over to nearest patrol' },
      { id: 'node-2', target: 'AP Police 112 / DISHAA Interceptor Van #19', distanceKm: 1.1, simulatedOutcome: 'LOCKED_WINNER', delayMs: 1900, lockDetail: 'DISHAA Patrol #19 Intercept Vector Locked + Live Audio Feed Open', etaMinutes: 2 },
      { id: 'node-3', target: 'Mahila Police Station Benz Circle Desk', distanceKm: 1.9, simulatedOutcome: 'STANDBY_BACKUP', delayMs: 2300, lockDetail: 'Secondary Patrol Unit #08 Placed on Hot Standby', etaMinutes: 4 }
    ]
  },
  default: {
    medical: [
      { id: 'node-1', target: 'District Civil Hospital Emergency Line', distanceKm: 1.9, simulatedOutcome: 'FAILOVER_FULL', delayMs: 1400, failReason: 'Ventilator/ICU capacity full — Circuit breaker failover' },
      { id: 'node-2', target: 'Metro Care Trauma & Critical Care Desk', distanceKm: 2.6, simulatedOutcome: 'FAILOVER_TIMEOUT', delayMs: 1900, failReason: 'SIP IVR hold exceeded 8s SLA — Auto-switching node' },
      { id: 'node-3', target: 'Apollo / Care Level-1 Trauma & Cardiac ICU', distanceKm: 2.4, simulatedOutcome: 'LOCKED_WINNER', delayMs: 2450, lockDetail: 'Trauma Bay #2 + Paramedic ALS Unit Locked', etaMinutes: 6 }
    ],
    stealth: [
      { id: 'node-1', target: 'Sector-2 Highway Patrol Unit', distanceKm: 2.8, simulatedOutcome: 'FAILOVER_FULL', delayMs: 1250, failReason: 'Patrol 2.8km out — Rerouting to closer PCR van' },
      { id: 'node-2', target: 'Police 112 Pink Hoysala / SHE-Team Van #14', distanceKm: 1.2, simulatedOutcome: 'LOCKED_WINNER', delayMs: 1850, lockDetail: 'PCR Van #14 Locked on Live Vehicle GPS + Deterrent Call Active', etaMinutes: 2 },
      { id: 'node-3', target: 'Zonal Control Room Inspector Desk', distanceKm: 2.1, simulatedOutcome: 'STANDBY_BACKUP', delayMs: 2250, lockDetail: 'Control Room Tracking Live Stream', etaMinutes: 4 }
    ]
  }
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildWorkerDefinitions(incident) {
  const poolGroup = HOSPITAL_AND_PATROL_POOLS[incident.location.city] || HOSPITAL_AND_PATROL_POOLS.default;
  const responderNodes = incident.mode === 'MODE_STEALTH_SAFETY' ? poolGroup.stealth : poolGroup.medical;

  return [
    ...responderNodes.map((n) => ({
      ...n,
      role: incident.mode === 'MODE_STEALTH_SAFETY' ? 'PATROL_VOICE_PROBE' : 'HOSPITAL_ICU_VOICE_PROBE'
    })),
    {
      id: 'node-4',
      role: 'EVIDENCE_AND_DUAL_GPS_VAULT',
      target: 'Tamper-Proof Cloud Vault (Dual-GPS + 15s Audio Hash)',
      distanceKm: 0,
      simulatedOutcome: 'LOCKED_SUPPORT',
      delayMs: 1100,
      lockDetail:
        incident.location.separationMeters >= 50
          ? `Dual-Pin Stored: Impact (${incident.location.impactGps.lat}, ${incident.location.impactGps.lng}) + Phone (+${incident.location.separationMeters}m)`
          : `Encrypted Audio + Live GPS Stream Pinned (${incident.location.impactGps.lat}, ${incident.location.impactGps.lng})`
    },
    {
      id: 'node-5',
      role: 'FAMILY_AND_BYSTANDER_ALERT',
      target: 'Family Emergency Contacts + Pre-Arrival Triage Packet',
      distanceKm: 0,
      simulatedOutcome: 'LOCKED_SUPPORT',
      delayMs: 2650,
      lockDetail: `WhatsApp Live Radar + Blood Group (${incident.medicalIdProfile.bloodGroup}) Sent to 2 Contacts`
    }
  ];
}

async function runParallelSwarm(incident, onEvent = () => {}, fastMode = false) {
  const startWall = Date.now();
  const workers = buildWorkerDefinitions(incident);
  const timeline = [];

  const emit = (evt) => {
    const stamped = { ...evt, elapsedMs: Date.now() - startWall, at: new Date().toISOString() };
    timeline.push(stamped);
    onEvent(stamped);
  };

  emit({
    type: 'SWARM_INITIATED',
    incidentId: incident.incidentId,
    mode: incident.mode,
    workerCount: workers.length,
    message: `Spawning ${workers.length} parallel async containers/workers simultaneously`
  });

  // Launch all 5 workers in parallel (Promise.all) — true DevOps fan-out
  const results = await Promise.all(
    workers.map(async (worker) => {
      emit({
        type: 'WORKER_DIALING',
        workerId: worker.id,
        role: worker.role,
        target: worker.target,
        distanceKm: worker.distanceKm,
        status: 'PROBING',
        detail:
          worker.distanceKm > 0
            ? `Outbound AI voice probe dialing (${worker.distanceKm} km)...`
            : `Executing parallel telemetry pipeline...`
      });

      const waitTime = fastMode ? Math.round(worker.delayMs * 0.25) : worker.delayMs;
      await sleep(waitTime);

      if (worker.simulatedOutcome === 'FAILOVER_FULL' || worker.simulatedOutcome === 'FAILOVER_TIMEOUT') {
        emit({
          type: 'WORKER_FAILOVER',
          workerId: worker.id,
          role: worker.role,
          target: worker.target,
          status: 'FAILOVER',
          detail: worker.failReason
        });
        return { ...worker, finalStatus: 'FAILOVER' };
      }

      emit({
        type: 'WORKER_LOCKED',
        workerId: worker.id,
        role: worker.role,
        target: worker.target,
        status: worker.simulatedOutcome === 'LOCKED_WINNER' ? 'LOCKED_PRIMARY' : 'COMPLETED',
        etaMinutes: worker.etaMinutes || null,
        detail: worker.lockDetail
      });
      return { ...worker, finalStatus: worker.simulatedOutcome };
    })
  );

  const primaryWinner = results.find((r) => r.finalStatus === 'LOCKED_WINNER') || results[2];
  const voiceFeedback = buildVoiceResponse(
    incident.mode,
    incident.detectedLanguage.code,
    primaryWinner.target,
    primaryWinner.etaMinutes || 6,
    incident.location.landmarkName
  );

  const receiptPayload = JSON.stringify({
    incidentId: incident.incidentId,
    timestamp: incident.timestamp,
    mode: incident.mode,
    lockedResponder: primaryWinner.target,
    impactGps: incident.location.impactGps,
    phoneRestingGps: incident.location.phoneRestingGps
  });
  const sha256Receipt = crypto.createHash('sha256').update(receiptPayload).digest('hex');

  const summary = {
    incident,
    workers: results,
    lockedResponder: {
      name: primaryWinner.target,
      detail: primaryWinner.lockDetail,
      etaMinutes: primaryWinner.etaMinutes || 6,
      distanceKm: primaryWinner.distanceKm
    },
    voiceFeedback,
    totalResolutionMs: Date.now() - startWall,
    sha256Receipt,
    timeline
  };

  emit({
    type: 'SWARM_COMPLETED',
    incidentId: incident.incidentId,
    lockedResponder: summary.lockedResponder,
    voiceFeedback,
    totalResolutionMs: summary.totalResolutionMs,
    sha256Receipt
  });

  return summary;
}

module.exports = {
  runParallelSwarm
};

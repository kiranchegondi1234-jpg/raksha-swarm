(() => {
  const SCENARIOS = {
    telugish_accident: {
      transcript: 'Anna, Benz Circle daggara pedda bike accident ayyindi, rider ki head bleeding avutundi, ventane ambulance pampandi!',
      lang: 'te-IN',
      triggerSource: 'voice',
      noiseDb: 74,
      phoneOffsetMeters: 3
    },
    hinglish_cardiac: {
      transcript: 'Papa ko Vijayawada ghar par achanak tez chest pain ho raha hai, saans nahi aa rahi, jaldi ICU ambulance bhejo!',
      lang: 'hi-IN',
      triggerSource: 'voice',
      noiseDb: 54,
      phoneOffsetMeters: 2
    },
    stealth_women: {
      transcript: 'Amma, blue gate lock chesava? Cab driver highway side turn teesukunnadu.',
      lang: 'te-IN',
      triggerSource: 'stealth_demo',
      noiseDb: 61,
      phoneOffsetMeters: 0
    },
    crash_500m: {
      transcript: '',
      lang: 'auto',
      triggerSource: 'crash_deadman',
      noiseDb: 82,
      phoneOffsetMeters: 480
    },
    noisy_garbled: {
      transcript: '[garbled] ...uhh... gachibowli... bleeding... help...',
      lang: 'en-IN',
      triggerSource: 'noise_fallback',
      noiseDb: 89,
      phoneOffsetMeters: 6
    }
  };

  // DOM Elements
  const wsStatusText = document.getElementById('wsStatusText');
  const envKeyStatus = document.getElementById('envKeyStatus');
  const voiceMuteToggle = document.getElementById('voiceMuteToggle');
  const langSelect = document.getElementById('langSelect');
  const micButton = document.getElementById('micButton');
  const micBtnLabel = document.getElementById('micBtnLabel');
  const micStateLabel = document.getElementById('micStateLabel');
  const noiseMeterLabel = document.getElementById('noiseMeterLabel');
  const noiseFilterCheck = document.getElementById('noiseFilterCheck');
  const autoWisprDispatch = document.getElementById('autoWisprDispatch');
  const waveformCanvas = document.getElementById('waveformCanvas');
  const voiceForm = document.getElementById('voiceForm');
  const voiceInput = document.getElementById('voiceInput');
  const safePhraseInput = document.getElementById('safePhraseInput');

  const deadmanBox = document.getElementById('deadmanBox');
  const deadmanTimerText = document.getElementById('deadmanTimerText');
  const deadmanBar = document.getElementById('deadmanBar');
  const deadmanForceBtn = document.getElementById('deadmanForceBtn');
  const deadmanCancelBtn = document.getElementById('deadmanCancelBtn');

  const beaconBanner = document.getElementById('beaconBanner');
  const beaconBannerText = document.getElementById('beaconBannerText');
  const stopBeaconBtn = document.getElementById('stopBeaconBtn');

  const deterrentModal = document.getElementById('deterrentModal');
  const deterrentSpeechBox = document.getElementById('deterrentSpeechBox');
  const replayDeterrentBtn = document.getElementById('replayDeterrentBtn');
  const closeDeterrentBtn = document.getElementById('closeDeterrentBtn');

  const resolutionTimerBadge = document.getElementById('resolutionTimerBadge');
  const triageModeVal = document.getElementById('triageModeVal');
  const triageLangVal = document.getElementById('triageLangVal');
  const triageLocVal = document.getElementById('triageLocVal');
  const triageNoiseVal = document.getElementById('triageNoiseVal');
  const gpsCoordText = document.getElementById('gpsCoordText');
  const responderVector = document.getElementById('responderVector');
  const phoneOffsetLine = document.getElementById('phoneOffsetLine');
  const responderPin = document.getElementById('responderPin');
  const restingPhonePin = document.getElementById('restingPhonePin');

  const spokenOutputPrimary = document.getElementById('spokenOutputPrimary');
  const spokenOutputSecondary = document.getElementById('spokenOutputSecondary');
  const replayVoiceBtn = document.getElementById('replayVoiceBtn');
  const receiptUnit = document.getElementById('receiptUnit');
  const receiptMed = document.getElementById('receiptMed');
  const receiptHash = document.getElementById('receiptHash');

  // Runtime state
  let ws = null;
  let wsConnected = false;
  let voiceReplyEnabled = true;
  let lastSpokenMessage = '';
  let lastSpokenLang = 'en-IN';
  let recognition = null;
  let isRecording = false;
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let sirenInterval = null;
  let deadmanInterval = null;
  let wisprDebounceTimer = null;

  // Connect WebSocket with automatic REST fallback for serverless hosts
  function connectWebSocket() {
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${window.location.host}/ws`);

      ws.onopen = () => {
        wsConnected = true;
        wsStatusText.textContent = 'Swarm Bus: WebSocket Live';
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleServerEvent(data);
      };

      ws.onclose = () => {
        wsConnected = false;
        wsStatusText.textContent = 'Swarm Bus: HTTP Fallback Ready';
      };

      ws.onerror = () => {
        wsConnected = false;
        wsStatusText.textContent = 'Swarm Bus: HTTP Fallback Ready';
      };
    } catch (_e) {
      wsConnected = false;
      wsStatusText.textContent = 'Swarm Bus: HTTP Fallback Ready';
    }
  }

  // Check /api/health to display optional key state clearly
  fetch('/api/health')
    .then((r) => r.json())
    .then((info) => {
      envKeyStatus.textContent = info.optionalKeysConfigured?.GEMINI_API_KEY
        ? 'LLM Key: Active · Hybrid NLU'
        : 'LLM Key: not set · Zero-Key Regional NLU Active';
    })
    .catch(() => {});

  // Web Audio Synthesizer for Deterrent Ringtone & Roadside SOS Siren Beacon
  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playToneSequence(freqs, durationSec = 0.18) {
    const ctx = ensureAudioContext();
    if (!ctx || !voiceReplyEnabled) return;
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * durationSec);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (idx + 1) * durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * durationSec);
      osc.stop(ctx.currentTime + (idx + 1) * durationSec);
    });
  }

  function startRoadsideSiren() {
    stopRoadsideSiren();
    beaconBanner.classList.remove('hidden');
    playToneSequence([880, 1320, 880, 1320], 0.2);
    sirenInterval = setInterval(() => {
      playToneSequence([880, 1320], 0.22);
    }, 2800);
  }

  function stopRoadsideSiren() {
    if (sirenInterval) {
      clearInterval(sirenInterval);
      sirenInterval = null;
    }
    beaconBanner.classList.add('hidden');
  }

  stopBeaconBtn.addEventListener('click', stopRoadsideSiren);

  // Spoken TTS Feedback in Mother Tongue / Indian English Accent
  function speakOutLoud(text, langCode = 'en-IN') {
    lastSpokenMessage = text;
    lastSpokenLang = langCode;
    replayVoiceBtn.disabled = !text;
    if (!voiceReplyEnabled || !('speechSynthesis' in window) || !text) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().includes('in')) ||
      voices[0];
    if (matchingVoice) utter.voice = matchingVoice;
    utter.lang = langCode;
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  }

  replayVoiceBtn.addEventListener('click', () => {
    speakOutLoud(lastSpokenMessage, lastSpokenLang);
  });

  voiceMuteToggle.addEventListener('click', () => {
    voiceReplyEnabled = !voiceReplyEnabled;
    voiceMuteToggle.textContent = `Voice Reply: ${voiceReplyEnabled ? 'ON' : 'MUTED'}`;
    if (!voiceReplyEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  // Waveform Canvas Renderer (Idle pulse + Live Mic Spectrum with optional Bandpass Filter)
  const canvasCtx = waveformCanvas.getContext('2d');
  let animPhase = 0;

  function drawWaveform() {
    requestAnimationFrame(drawWaveform);
    const w = waveformCanvas.width;
    const h = waveformCanvas.height;
    canvasCtx.clearRect(0, 0, w, h);

    if (analyser && isRecording) {
      const bufferLen = analyser.frequencyBinCount;
      const dataArr = new Uint8Array(bufferLen);
      analyser.getByteFrequencyData(dataArr);
      const bars = 44;
      const barW = w / bars - 2;
      let avgEnergy = 0;
      for (let i = 0; i < bars; i++) {
        const val = dataArr[i] || 8;
        avgEnergy += val;
        const barH = Math.max(4, (val / 255) * (h - 8));
        canvasCtx.fillStyle = val > 140 ? '#e5484d' : '#10b981';
        canvasCtx.fillRect(i * (barW + 2), h - barH - 4, barW, barH);
      }
      const dbEst = Math.min(94, Math.round(42 + avgEnergy / bars / 3.5));
      noiseMeterLabel.textContent = `Bandpass Filter: ${noiseFilterCheck.checked ? 'ON' : 'OFF'} · ${dbEst} dB`;
    } else {
      animPhase += 0.06;
      canvasCtx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      canvasCtx.lineWidth = 1.6;
      canvasCtx.beginPath();
      for (let x = 0; x < w; x += 4) {
        const y = h / 2 + Math.sin(x * 0.03 + animPhase) * 5 * Math.sin(x * 0.007);
        if (x === 0) canvasCtx.moveTo(x, y);
        else canvasCtx.lineTo(x, y);
      }
      canvasCtx.stroke();
    }
  }
  drawWaveform();

  async function attachMicAnalyser() {
    try {
      const ctx = ensureAudioContext();
      if (!ctx || !navigator.mediaDevices?.getUserMedia) return;
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const source = ctx.createMediaStreamSource(micStream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      if (noiseFilterCheck.checked) {
        // Human vocal speech bandpass (300Hz - 3400Hz) to attenuate low-end traffic rumble & high siren screech
        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 1350;
        bandpass.Q.value = 0.85;
        source.connect(bandpass);
        bandpass.connect(analyser);
      } else {
        source.connect(analyser);
      }
    } catch (_err) {
      // Graceful fallback if browser mic permission denied
    }
  }

  function releaseMicAnalyser() {
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    analyser = null;
  }

  // Browser Web Speech Recognition Setup
  function startVoiceCapture() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      micStateLabel.textContent = 'BROWSER SPEECH API UNAVAILABLE · USE WISPR FLOW BOX BELOW';
      voiceInput.focus();
      return;
    }

    if (isRecording && recognition) {
      recognition.stop();
      return;
    }

    recognition = new SpeechRec();
    const chosen = langSelect.value;
    recognition.lang = chosen === 'auto' ? 'en-IN' : chosen;
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      isRecording = true;
      micButton.classList.add('recording');
      micBtnLabel.textContent = 'Listening... Tap to Send';
      micStateLabel.textContent = `LIVE MIC OPEN (${recognition.lang}) · SPEAK EMERGENCY NOW`;
      attachMicAnalyser();
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      voiceInput.value = combined.trim();
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech') {
        micStateLabel.textContent = 'NO SPEECH HEARD · SPEAK AGAIN OR USE WISPR BOX';
      } else {
        micStateLabel.textContent = `MIC NOTICE (${event.error}) · WISPR FLOW TEXT BOX READY`;
      }
    };

    recognition.onend = () => {
      isRecording = false;
      micButton.classList.remove('recording');
      micBtnLabel.textContent = 'Tap Mic or Hold Space';
      releaseMicAnalyser();
      if (voiceInput.value.trim().length > 0) {
        micStateLabel.textContent = 'VOICE CAPTURED · LAUNCHING PARALLEL SWARM';
        triggerSwarmDispatch({
          transcript: voiceInput.value.trim(),
          triggerSource: 'live_mic'
        });
      } else {
        micStateLabel.textContent = 'IDLE · READY FOR VOICE OR WISPR FLOW';
      }
    };

    recognition.start();
  }

  micButton.addEventListener('click', startVoiceCapture);

  // Hold Spacebar shortcut when not typing inside an input
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (e.code === 'Space' && tag !== 'TEXTAREA' && tag !== 'INPUT' && !e.repeat) {
      e.preventDefault();
      if (!isRecording) startVoiceCapture();
    }
  });
  window.addEventListener('keyup', (e) => {
    const tag = document.activeElement?.tagName;
    if (e.code === 'Space' && tag !== 'TEXTAREA' && tag !== 'INPUT' && isRecording && recognition) {
      e.preventDefault();
      recognition.stop();
    }
  });

  // Auto-dispatch 1.4s after Wispr Flow dictation lands in textarea
  voiceInput.addEventListener('input', () => {
    if (!autoWisprDispatch.checked) return;
    if (wisprDebounceTimer) clearTimeout(wisprDebounceTimer);
    const val = voiceInput.value.trim();
    if (val.split(/\s+/).length >= 5) {
      micStateLabel.textContent = 'WISPR FLOW VOICE STREAM DETECTED · AUTO-DISPATCH ARMED (1.4s)...';
      wisprDebounceTimer = setTimeout(() => {
        if (voiceInput.value.trim().length >= 12) {
          triggerSwarmDispatch({
            transcript: voiceInput.value.trim(),
            triggerSource: 'wispr_flow'
          });
        }
      }, 1400);
    }
  });

  voiceForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (wisprDebounceTimer) clearTimeout(wisprDebounceTimer);
    triggerSwarmDispatch({
      transcript: voiceInput.value.trim(),
      triggerSource: 'wispr_flow'
    });
  });

  // Reset worker rows UI before a new dispatch
  function resetWorkersUI() {
    stopRoadsideSiren();
    deterrentModal.classList.add('hidden');
    document.querySelectorAll('.worker-row').forEach((row, idx) => {
      row.className = 'worker-row idle';
      row.querySelector('.worker-badge').textContent = 'QUEUED';
      row.querySelector('.worker-info span').textContent = `Container worker #0${idx + 1} initializing...`;
    });
    resolutionTimerBadge.textContent = 'Swarm Running...';
    responderVector.setAttribute('opacity', '0.2');
    responderPin.setAttribute('opacity', '0.45');
    phoneOffsetLine.setAttribute('opacity', '0');
    restingPhonePin.setAttribute('opacity', '0');
  }

  function updateTriageUI(incident) {
    const modeNames = {
      MODE_MEDICAL_SWARM: 'Medical / Trauma Swarm',
      MODE_STEALTH_SAFETY: 'Covert Women Safety',
      MODE_CRASH_DEADMAN: '48G Crash Dead-Man',
      MODE_NOISE_FALLBACK: 'Noise Fail-Safe Swarm'
    };
    triageModeVal.textContent = modeNames[incident.mode] || incident.mode;
    triageLangVal.textContent = incident.detectedLanguage.label;
    triageLocVal.textContent =
      incident.location.separationMeters >= 50
        ? `${incident.location.landmarkName} (Phone +${incident.location.separationMeters}m)`
        : incident.location.landmarkName;
    triageNoiseVal.textContent = incident.acousticTelemetry.zeroRepeatFailSafeUsed
      ? `Zero-Repeat Fallback (${incident.acousticTelemetry.ambientNoiseDb} dB)`
      : `Filtered (${incident.acousticTelemetry.ambientNoiseDb} dB · ${Math.round(incident.acousticTelemetry.confidenceScore * 100)}%)`;

    gpsCoordText.textContent = `${incident.location.impactGps.lat}°N, ${incident.location.impactGps.lng}°E`;

    if (incident.location.separationMeters >= 50) {
      phoneOffsetLine.setAttribute('opacity', '0.95');
      restingPhonePin.setAttribute('opacity', '1');
    }
  }

  function handleServerEvent(evt) {
    if (evt.type === 'NLU_CLASSIFIED') {
      updateTriageUI(evt.incident);
      return;
    }

    if (evt.type === 'WORKER_DIALING') {
      const row = document.querySelector(`.worker-row[data-worker="${evt.workerId}"]`);
      if (!row) return;
      row.className = 'worker-row probing';
      row.querySelector('.worker-info strong').textContent = evt.target;
      row.querySelector('.worker-info span').textContent = evt.detail;
      row.querySelector('.worker-badge').textContent = 'PROBING';
      return;
    }

    if (evt.type === 'WORKER_FAILOVER') {
      const row = document.querySelector(`.worker-row[data-worker="${evt.workerId}"]`);
      if (!row) return;
      row.className = 'worker-row failover';
      row.querySelector('.worker-info span').textContent = evt.detail;
      row.querySelector('.worker-badge').textContent = 'FAILOVER';
      return;
    }

    if (evt.type === 'WORKER_LOCKED') {
      const row = document.querySelector(`.worker-row[data-worker="${evt.workerId}"]`);
      if (!row) return;
      row.className = 'worker-row locked';
      row.querySelector('.worker-info strong').textContent = evt.target;
      row.querySelector('.worker-info span').textContent = evt.detail;
      row.querySelector('.worker-badge').textContent =
        evt.status === 'LOCKED_PRIMARY' ? `LOCKED · ${evt.etaMinutes}m ETA` : 'VERIFIED';
      return;
    }

    if (evt.type === 'SWARM_COMPLETED') {
      const secs = (evt.totalResolutionMs / 1000).toFixed(2);
      resolutionTimerBadge.textContent = `Locked in ${secs}s`;
      responderVector.setAttribute('opacity', '1');
      responderPin.setAttribute('opacity', '1');

      receiptUnit.textContent = `${evt.lockedResponder.name} (${evt.lockedResponder.etaMinutes}m ETA)`;
      receiptHash.textContent = evt.sha256Receipt.slice(0, 28) + '...';

      const vf = evt.voiceFeedback || {};
      spokenOutputPrimary.textContent = vf.spokenReply || 'Responder confirmed.';
      spokenOutputSecondary.textContent = vf.englishTranslation
        ? `English Translation: "${vf.englishTranslation}"`
        : vf.silentStatusNote || '';

      // Mode-specific physical interventions
      if (vf.deterrentCallSpeakerText) {
        deterrentSpeechBox.textContent = `"${vf.deterrentCallSpeakerText}"`;
        deterrentModal.classList.remove('hidden');
        playToneSequence([620, 780, 620, 780], 0.16);
        setTimeout(() => speakOutLoud(vf.deterrentCallSpeakerText, 'en-IN'), 650);
      } else if (vf.sirenBeaconText) {
        beaconBannerText.textContent = vf.sirenBeaconText;
        startRoadsideSiren();
        setTimeout(() => speakOutLoud(vf.spokenReply, 'en-IN'), 500);
      } else {
        speakOutLoud(vf.spokenReply, lastRequestedLang || 'en-IN');
      }
    }
  }

  let lastRequestedLang = 'en-IN';

  async function triggerSwarmDispatch({
    transcript = '',
    triggerSource = 'voice',
    noiseDb = 64,
    phoneOffsetMeters = 3,
    preferredLang = null
  }) {
    resetWorkersUI();
    const chosenLang = preferredLang || langSelect.value;
    lastRequestedLang = chosenLang === 'auto' ? 'en-IN' : chosenLang;

    const payload = {
      transcript,
      triggerSource,
      preferredLang: chosenLang,
      customSafePhrase: safePhraseInput.value || 'blue gate',
      noiseDb,
      phoneOffsetMeters
    };

    if (wsConnected && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ action: 'START_SWARM', payload }));
      return;
    }

    // Seamless HTTP fallback (for serverless deployments)
    try {
      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const summary = await res.json();
      if (summary.incident) {
        updateTriageUI(summary.incident);
        lastRequestedLang = summary.incident.detectedLanguage?.code || 'en-IN';
      }
      if (Array.isArray(summary.timeline)) {
        summary.timeline.forEach((evt, i) => {
          setTimeout(() => handleServerEvent(evt), i * 180);
        });
      }
    } catch (err) {
      spokenOutputPrimary.textContent = `Dispatch error: ${err.message}`;
    }
  }

  // 500m Thrown-Phone Crash Dead-Man 10-Second Countdown
  function startCrashDeadmanCountdown() {
    if (deadmanInterval) clearInterval(deadmanInterval);
    stopRoadsideSiren();
    deadmanBox.classList.remove('hidden');
    voiceInput.value = '';
    let remaining = 10;
    deadmanTimerText.textContent = `${remaining}s`;
    deadmanBar.style.width = '100%';

    speakOutLoud(
      'Crash impact detected. Speak your condition within 10 seconds, or emergency trauma swarm will dispatch automatically.',
      'en-IN'
    );

    deadmanInterval = setInterval(() => {
      remaining -= 1;
      deadmanTimerText.textContent = `${remaining}s`;
      deadmanBar.style.width = `${(remaining / 10) * 100}%`;

      if (voiceInput.value.trim().length > 3) {
        clearInterval(deadmanInterval);
        deadmanInterval = null;
        deadmanBox.classList.add('hidden');
        triggerSwarmDispatch({
          transcript: voiceInput.value.trim(),
          triggerSource: 'voice',
          noiseDb: 80,
          phoneOffsetMeters: 480
        });
        return;
      }

      if (remaining <= 0) {
        clearInterval(deadmanInterval);
        deadmanInterval = null;
        deadmanBox.classList.add('hidden');
        triggerSwarmDispatch(SCENARIOS.crash_500m);
      }
    }, 1000);
  }

  deadmanForceBtn.addEventListener('click', () => {
    if (deadmanInterval) clearInterval(deadmanInterval);
    deadmanInterval = null;
    deadmanBox.classList.add('hidden');
    triggerSwarmDispatch(SCENARIOS.crash_500m);
  });

  deadmanCancelBtn.addEventListener('click', () => {
    if (deadmanInterval) clearInterval(deadmanInterval);
    deadmanInterval = null;
    deadmanBox.classList.add('hidden');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    micStateLabel.textContent = 'CRASH ALARM CANCELLED BY USER · SAFE';
  });

  replayDeterrentBtn.addEventListener('click', () => {
    speakOutLoud(deterrentSpeechBox.textContent.replace(/^"|"$/g, ''), 'en-IN');
  });

  closeDeterrentBtn.addEventListener('click', () => {
    deterrentModal.classList.add('hidden');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  // Wire up Scenario Preset Buttons
  document.querySelectorAll('.scenario-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-scenario');
      if (key === 'crash_500m') {
        startCrashDeadmanCountdown();
        return;
      }
      const sc = SCENARIOS[key];
      if (!sc) return;
      voiceInput.value = sc.transcript;
      langSelect.value = sc.lang;
      triggerSwarmDispatch({
        transcript: sc.transcript,
        triggerSource: sc.triggerSource,
        noiseDb: sc.noiseDb,
        phoneOffsetMeters: sc.phoneOffsetMeters,
        preferredLang: sc.lang
      });
    });
  });

  connectWebSocket();
})();

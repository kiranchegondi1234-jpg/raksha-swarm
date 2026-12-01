const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const outDir = path.join(__dirname, '..', 'pitch-deck');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'RakshaSwarm_Pitch_Deck.pdf');

const doc = new PDFDocument({
  size: 'A4',
  layout: 'landscape',
  margin: 0,
  info: {
    Title: 'RakshaSwarm - Voice-First Parallel Emergency Dispatch Engine (Scaler x Wispr Flow Round 2)',
    Author: 'Chegondi Kiran - DVR & Dr. HS MIC College of Technology',
    Subject: 'Healthcare Access & Everyday Emergency Safety Voice-First Prototype for India',
    Keywords: 'Voice-First, Emergency Dispatch, India, Healthcare Access, Women Safety, DevOps Swarm, Wispr Flow'
  }
});

const stream = fs.createWriteStream(outFile);
doc.pipe(stream);

const W = doc.page.width;   // 841.89
const H = doc.page.height;  // 595.28

function drawSlideBackground(slideNum, totalSlides, sectionTag) {
  doc.save();
  doc.rect(0, 0, W, H).fill('#0B0E14');
  doc.rect(0, 0, W, 6).fill('#E5484D');

  // Top bar
  doc.fillColor('#94A3B8').font('Helvetica-Bold').fontSize(9.5);
  doc.text(`RAKSHASWARM  |  SCALER x WISPR FLOW HACKATHON (ROUND 2)  |  ${sectionTag}`, 50, 22, {
    width: W - 190,
    lineBreak: false
  });
  doc.fillColor('#6EE7B7').font('Helvetica-Bold').fontSize(9.5);
  doc.text(`SLIDE ${slideNum} / ${totalSlides}`, W - 130, 22, {
    width: 80,
    align: 'right',
    lineBreak: false
  });

  // Footer
  doc.moveTo(50, H - 36).lineTo(W - 50, H - 36).strokeColor('#1E293B').lineWidth(1).stroke();
  doc.fillColor('#94A3B8').font('Helvetica').fontSize(8.5);
  doc.text(
    'Builder: Chegondi Kiran (B.Tech 3rd Year, DVR & Dr. HS MIC College of Technology, Andhra Pradesh)  |  Theme: Healthcare Access',
    50,
    H - 25,
    { width: W - 100, lineBreak: false }
  );
  doc.restore();
  doc.x = 50;
  doc.y = 52;
}

function addHeading(title, subtitle) {
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(23).text(title, 50, 52, { width: W - 100 });
  if (subtitle) {
    doc.fillColor('#94A3B8').font('Helvetica').fontSize(11.5).text(subtitle, 50, doc.y + 4, { width: W - 100 });
  }
}

function drawCard(x, y, w, h, borderHex, title, bullets) {
  doc.save();
  doc.roundedRect(x, y, w, h, 8).lineWidth(1.2).fillAndStroke('#131A27', borderHex);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(12).text(title, x + 15, y + 14, { width: w - 30 });
  let curY = doc.y + 8;
  bullets.forEach((b) => {
    doc.fillColor('#CBD5E1').font('Helvetica').fontSize(10).text(`-  ${b}`, x + 15, curY, {
      width: w - 30,
      lineGap: 2.2
    });
    curY = doc.y + 6;
  });
  doc.restore();
}

const TOTAL = 8;

// ==================== SLIDE 1: COVER ====================
drawSlideBackground(1, TOTAL, 'OVERVIEW');
doc.fillColor('#FCA5A5').font('Helvetica-Bold').fontSize(11).text('INDIA RUNS ON VOICE  |  WORKING VOICE-FIRST PROTOTYPE', 50, 78);
doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(38).text('RakshaSwarm', 50, 100);
doc.fillColor('#10B981').font('Helvetica-Bold').fontSize(18).text(
  'One Spoken Sentence (or Zero-Touch Crash Sensor) -> Five Parallel Emergency Rescuers in Under 20 Seconds.',
  50,
  152,
  { width: W - 100 }
);
doc.fillColor('#CBD5E1').font('Helvetica').fontSize(12).text(
  'Replacing 35-minute sequential emergency phone calls and English form-filling with a multilingual voice-first AI + DevOps parallel swarm across Road Trauma, Cardiac Collapse, and Covert Women Night Safety.',
  50,
  206,
  { width: W - 120, lineGap: 3.5 }
);

drawCard(50, 278, 236, 250, '#E5484D', '1. Voice-First Intake', [
  'Speak 1 sentence in Telugish, Hinglish, Tanglish, Tamil, Hindi, or English.',
  'Works via live browser mic, Spacebar push-to-talk, or Wispr Flow hotkey.',
  '89dB traffic bandpass filter + zero-repeat fail-safe on slurred speech.'
]);
drawCard(303, 278, 236, 250, '#F59E0B', '2. Zero-Touch Edge Cases', [
  'Covert Safe-Phrase ("blue gate") triggers fake speaker call + silent police patrol.',
  '48G Crash Dead-Man timer handles phones thrown 480m away after bike crashes.',
  'Dual-Pin GPS (Impact Origin vs Resting Phone) + 100% volume SOS beacon.'
]);
drawCard(556, 278, 236, 250, '#10B981', '3. DevOps Parallel Swarm', [
  'Spawns 5 async worker nodes simultaneously instead of calling one by one.',
  '8-second SLA circuit breaker skips full ICU beds and busy hospital lines.',
  'Speaks confirmation back in mother tongue + logs SHA-256 receipt.'
]);

// ==================== SLIDE 2: PROBLEM & SOLUTION ====================
doc.addPage();
drawSlideBackground(2, TOTAL, 'SECTION 1 : PROBLEM & SOLUTION');
addHeading(
  '1. Problem & Solution: Why Sequential Calling Costs Lives',
  'During life-or-death crises, victims and families cannot type forms, navigate English menus, or call hospitals one by one.'
);

drawCard(50, 122, 362, 198, '#E5484D', 'Gap A: The 40-Minute ICU Bed Maze', [
  'India records 4.6+ lakh road accidents and 1.7+ lakh road deaths annually; over 50% of preventable deaths occur in the Golden Hour.',
  'Panicked families call Hospital #1, wait on hold, hear "No ICU bed free," then dial Hospital #2 -- wasting 30 to 45 critical minutes.',
  '108 dispatches transport and Google Maps lists hospitals, but neither verifies real-time ICU bed availability across 5 hospitals simultaneously.'
]);

drawCard(430, 122, 362, 198, '#F59E0B', 'Gap B: Night-Safety & Thrown-Phone Blindspots', [
  'Women in unsafe cabs or stalked at night cannot unlock an SOS app or shout "Police!" without risking phone snatching and escalation.',
  'In two-wheeler crashes, phones frequently fly 50 to 500 meters away into dividers -- rendering manual typing or tap-SOS apps useless.',
  'Heavy roadside traffic noise (85+ dB) and regional code-switching (Telugish/Hinglish) break rigid English-only IVR systems.'
]);

drawCard(50, 334, 742, 198, '#10B981', 'How RakshaSwarm Solves It End-to-End by Voice', [
  'Single Spoken Utterance -> Parallel Execution: Speaking one natural sentence ("Anna, Benz Circle daggara bike accident ayyindi, head bleeding!") extracts severity, symptoms, and landmark in <2s and launches 5 concurrent worker pipelines.',
  'Automated Circuit-Breaker Failover: Workers probe the 3 nearest hospitals or patrols simultaneously. When Hospital #1 reports 0 ICU beds and Hospital #2 times out (>8s), Worker #3 locks Ramesh Hospitals ICU Bed #4 in under 20 seconds.',
  'Covert & Dead-Man Resilience: Supports disguised night-safety phrases ("Amma, blue gate lock chesava?") with a realistic speakerphone deterrent call, plus a 10-second post-crash silence auto-dispatch with Dual-Pin GPS and roadside siren.'
]);

// ==================== SLIDE 3: VOICE FLOW & ARCHITECTURE ====================
doc.addPage();
drawSlideBackground(3, TOTAL, 'SECTION 1B : END-TO-END PROTOTYPE FLOW');
addHeading(
  'How Our Working Prototype Operates Step by Step',
  '100% consistent across this Deck, our Public GitHub Docker Build, and our Live YouTube Demo.'
);

drawCard(50, 124, 236, 405, '#38BDF8', 'Step 1: Voice & Sensor Intake', [
  'Push-to-Talk Mic Orb (Web Speech API) + Spacebar hotkey + Wispr Flow dictation input.',
  'Supports Telugish, Hinglish, Tanglish, Telugu, Hindi, Tamil, and Indian English.',
  'Web Audio 300Hz-3400Hz bandpass filter strips low-end traffic rumble and horn glare.',
  '48.4G crash simulator starts a 10s audible countdown before dead-man auto-dispatch.'
]);

drawCard(303, 124, 236, 405, '#F59E0B', 'Step 2: NLU & 5-Node Swarm', [
  'Zero-Key Regional NLU classifies crisis mode: Medical Swarm, Covert Safety, Crash Dead-Man, or Noise Fail-Safe.',
  'Express + WebSocket backend spawns 5 concurrent async workers via Promise.all:',
  'W-01..W-03: Parallel Hospital ICU / Police Patrol voice probes with 8s circuit breaker.',
  'W-04: Dual-GPS (Impact vs Resting Phone) + SHA-256 evidence vault.',
  'W-05: Family WhatsApp + Medical ID (O+ve, allergies) pre-registration.'
]);

drawCard(556, 124, 236, 405, '#10B981', 'Step 3: Spoken Output', [
  'Medical Mode: Speaks calm confirmation in caller language ("Bhayapadakandi, Ramesh Hospital lo ICU bed confirm ayyindi, 6 mins ETA").',
  'Covert Women Mode: Rings loudly on speaker with AI Father/Police escort deterrent voice while silently locking Patrol #19.',
  '500m Thrown-Phone Mode: Blasts 100% volume SOS beacon + strobe prompting passersby to speak victim condition.',
  'Zero-Repeat Rule: Slurred/garbled speech never blocks dispatch.'
]);

// ==================== SLIDE 4: WHO IT IS FOR (USERS & TAM) ====================
doc.addPage();
drawSlideBackground(4, TOTAL, 'SECTION 2 : WHO IT IS FOR & MARKET SIZE');
addHeading(
  '2. Who It Is For: Target Users & Addressable Market in India',
  'Built for regional-language smartphone users across Tier-1, Tier-2, and Tier-3 India who react in their mother tongue.'
);

drawCard(50, 124, 236, 248, '#E5484D', 'Segment 1: Two-Wheeler & Road Commuters', [
  '250+ Million daily two-wheeler and highway commuters in India.',
  'Primary victims of India’s 4.6 lakh annual road crashes where phones fly out of reach or bystanders speak local dialects.',
  'Immediate value: Zero-touch crash detection + bystander 1-sentence voice triage.'
]);

drawCard(303, 124, 236, 248, '#10B981', 'Segment 2: Women & Night-Shift Commuters', [
  '200+ Million working women, college students, BPO/healthcare workers, and late-night cab/auto passengers.',
  'Cannot visibly tap red SOS buttons in front of suspicious drivers or stalkers.',
  'Immediate value: Casual safe-phrase ("blue gate") + speakerphone deterrent + silent patrol lock.'
]);

drawCard(556, 124, 236, 248, '#38BDF8', 'Segment 3: Elderly & Multi-Generational Homes', [
  '140+ Million senior citizens (60+) and caregivers managing sudden cardiac, stroke, or fall emergencies.',
  'Caregivers/elders panic under stress and struggle with English typing.',
  'Immediate value: Speak in Hindi/Telugu/Tamil -> verified cardiac ICU bed locked in <20s.'
]);

drawCard(50, 386, 742, 146, '#64748B', 'Addressable Market Sizing (TAM / SAM / SOM)', [
  'TAM (India Smartphone & Connected Commuter Base): ~650 Million smartphone users + commercial fleet/campus safety deployments.',
  'SAM (Urban & Semi-Urban Tier-1/2/3 Commuters, College Campuses, Ride-Hail & Delivery Fleets): ~180 Million active commuters & 4,500+ private/trust hospitals.',
  'SOM (Year 1-2 Wedge -- AP, Telangana, Karnataka, Tamil Nadu Highway Corridors, Campuses & Delivery Fleets): 2.5 Million active users across 150 partner hospitals.'
]);

// ==================== SLIDE 5: WHAT IT DEPENDS ON & RISK MITIGATION ====================
doc.addPage();
drawSlideBackground(5, TOTAL, 'SECTION 3 : DEPENDENCIES, COST & OUTAGE FALLBACKS');
addHeading(
  '3. What It Depends On: Stack, Cost Risks & Outage Fallbacks',
  'Engineered as a survival-grade system: zero single points of failure if cloud AI models get expensive, rate-limited, or go offline.'
);

drawCard(50, 122, 362, 198, '#38BDF8', 'Voice Capture & Dictation Stack', [
  'Primary Dependencies: Browser Web Speech API + Wispr Flow desktop/dispatcher voice workflow + Web Audio API DSP bandpass filter.',
  'If Costly or Rate-Limited: Web Speech API & Web Audio DSP run at Rs. 0 marginal server cost inside the client device.',
  'If Offline / Unreachable: Falls back to raw 10-second compressed Opus audio capture + on-device Whisper-tiny / deterministic lexicon.'
]);

drawCard(430, 122, 362, 198, '#10B981', 'Crisis NLU & AI Classification Layer', [
  'Primary Dependencies: Deterministic Regional Code-Switched NLU Engine (built-in, zero API cost) + optional Gemini Flash API augmentation.',
  'If LLM API Gets Costly or Goes Down: Our prototype runs 100% key-free out of the box! Local deterministic Telugish/Hinglish/Tanglish parser runs in <5ms at Rs. 0 token cost.',
  'Misheard Speech Safety: Never blocks dispatch -- falls back to GPS + Medical ID.'
]);

drawCard(50, 334, 362, 198, '#F59E0B', 'Telephony, Hospital Probe & Swarm Bus', [
  'Primary Dependencies: Node.js Express + WebSocket swarm orchestrator, Docker Compose container runtime, SIP/PSTN voice bridge (Twilio/Exotel in production).',
  'If Telephony Costs Spike or Hospital Ignores Call: Direct hospital triage dashboard webhook costs Rs. 0 per alert; 8s circuit breaker auto-skips unanswered lines.'
]);

drawCard(430, 334, 362, 198, '#E5484D', 'Low-Network / Highway Dead-Zone Fallback', [
  'Primary Dependencies: HTML5 Geolocation + HTTPS/WSS data channel.',
  'If Mobile Data Drops to 0 Bars on Highways: Degrades gracefully to a compact 140-byte encoded SMS packet (GPS + Mode + Blood Group) to a toll-free gateway triggering the cloud 5-worker swarm.'
]);

// ==================== SLIDE 6: LAUNCH PLAN (GO-TO-MARKET) ====================
doc.addPage();
drawSlideBackground(6, TOTAL, 'SECTION 4 : LAUNCH PLAN & GO-TO-MARKET');
addHeading(
  '4. Launch Plan: Reaching Our First 100,000 Users & Scaling',
  'Zero-CAC campus and commuter wedge in Andhra Pradesh & Telangana before scaling nationwide via fleet & hospital partnerships.'
);

drawCard(50, 124, 236, 255, '#10B981', 'Phase 1 (Days 1-30): Campus & Helmet QR Wedge', [
  'Launch pilot at DVR & Dr. HS MIC College of Technology and 15 Vijayawada-Amaravati engineering colleges (25,000+ two-wheeler student riders & women hostellers).',
  'Distribute Rs. 5 waterproof RakshaSwarm Helmet/Scooter QR decals: any bystander scanning a crash victim’s helmet opens our instant voice trigger with no app install needed.'
]);

drawCard(303, 124, 236, 255, '#38BDF8', 'Phase 2 (Days 31-90): Hospital ICU Triage Tie-Ups', [
  'Onboard 25 private trauma & cardiac hospitals along NH-16 & NH-65 (Vijayawada-Guntur-Hyderabad corridor) onto our free 1-click browser ICU bed-confirmation webhook.',
  'Hospitals gain pre-verified Golden Hour trauma admissions with pre-arrival patient blood group & ETA -- eliminating empty ambulance diversions.'
]);

drawCard(556, 124, 236, 255, '#F59E0B', 'Phase 3 (Months 3-6): Fleet, CSR & B2B2C Scale', [
  'Embed RakshaSwarm Voice SDK into gig-delivery fleets, women’s corporate night-cab rosters, and highway toll operators.',
  'Monetization: Always 100% free for citizens in emergencies; Rs. 19/employee/month B2B corporate night-commute safety SaaS + hospital triage SaaS.'
]);

drawCard(50, 392, 742, 140, '#E5484D', 'North-Star Success Metrics We Track', [
  'Time-to-Confirmed-Responder (TTCR): Cut ICU bed / police patrol confirmation from 35+ minutes down to <20 seconds across >90% of dispatches.',
  'First-Hospital Rejection Rate: Reduce "arrived at hospital with 0 free ICU beds" diversions from ~40% down to <5%.',
  'Viral Loop: Every emergency dispatch shares a live family WhatsApp tracking radar link, onboarding 3 to 5 family members per incident organically.'
]);

// ==================== SLIDE 7: TECHNICAL VERIFICATION & ZERO-KEY COMPLIANCE ====================
doc.addPage();
drawSlideBackground(7, TOTAL, 'TECHNICAL ARCHITECTURE & JUDGE VERIFICATION');
addHeading(
  'Built to Run in One Command (`docker compose up`)',
  '100% aligned across Deck, Public GitHub Repo, Live Prototype, and YouTube Demo.'
);

drawCard(50, 124, 362, 405, '#10B981', 'Evaluator Checklist Compliance', [
  'One-Command Startup: Includes Dockerfile (node:20-alpine) and docker-compose.yml mapping port 3000:3000 cleanly.',
  'Zero Secret Keys Needed: Starts immediately without .env or external API keys; displays clear "LLM Key: not set - Zero-Key Regional NLU Active" status badge.',
  '.env.example Provided: Documents optional GEMINI_API_KEY and TWILIO_ACCOUNT_SID placeholders cleanly.',
  '2,500+ Lines of Original Hackathon Code: Custom Express + WebSocket swarm engine, regional Telugish/Hinglish/Tanglish NLU, Web Audio bandpass DSP, dual-pin SVG radar, and TTS feedback.'
]);

drawCard(430, 124, 362, 405, '#38BDF8', 'Live Testable Scenarios in the App', [
  '1. Live Microphone / Spacebar / Wispr Flow Dictation: Speak naturally in regional mixed language and watch 5 parallel workers execute in real time.',
  '2. Telugish Road Crash @ Benz Circle: Demonstrates W-01 (0 ICU beds) & W-02 (>8s timeout) auto-failing over to lock W-03 Ramesh Hospitals ICU Bed #4.',
  '3. Covert Women Night-Safety ("blue gate"): Pops realistic speakerphone deterrent call while silently locking DISHAA Patrol #19.',
  '4. 500m Thrown-Phone Crash Sensor: 10s audible countdown -> Dual-Pin GPS + 100% volume SOS strobe beacon.',
  '5. 89dB Traffic Garbled Speech Fail-Safe: Dispatches without asking injured victims to repeat.'
]);

// ==================== SLIDE 8: CLOSING SUMMARY ====================
doc.addPage();
drawSlideBackground(8, TOTAL, 'SUMMARY : INDIA RUNS ON VOICE');
doc.fillColor('#10B981').font('Helvetica-Bold').fontSize(13).text('READY FOR ROUND 2 EVALUATION & ON-CAMPUS FINALE', 50, 92);
doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(31).text(
  'When Every Second Counts, India Cannot Type. India Speaks.',
  50,
  118,
  { width: W - 100 }
);
doc.fillColor('#CBD5E1').font('Helvetica').fontSize(13).text(
  'RakshaSwarm turns panicked regional speech, covert safety phrases, and crash impacts into verified parallel rescue action in under 20 seconds.',
  50,
  202,
  { width: W - 120, lineGap: 4 }
);

drawCard(50, 276, 742, 235, '#E5484D', 'Round 3 Finale Roadmap (Next Build Milestones)', [
  'Live WebRTC / SIP Hospital Voice Bridge: Connect parallel worker containers directly to live hospital emergency triage lines and 112/DISHAA sandboxes.',
  'Offline SMS Binary Fallback App: Android background motion service + Bluetooth earbud mic routing + 140-byte zero-internet highway SMS trigger.',
  'Submitted by: Chegondi Kiran  |  3rd Year B.Tech, DVR & Dr. HS MIC College of Technology, Andhra Pradesh  |  kiranchegondi1234@gmail.com'
]);

doc.end();

stream.on('finish', () => {
  const stats = fs.statSync(outFile);
  console.log(`[PitchDeck] Generated ${outFile} (${(stats.size / 1024).toFixed(1)} KB, ${TOTAL} pages, 100% real selectable PDF text)`);
});

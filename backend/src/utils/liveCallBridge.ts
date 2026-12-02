/**
 * Real-time streaming voice bridge: Plivo <Stream> (bidirectional WebSocket) <-> Gemini Live API.
 *
 * Caller audio (mu-law 8kHz) is streamed live into Gemini Live, which detects end-of-speech itself
 * and streams Priya's spoken reply back (PCM 24kHz) as it is generated. No recording upload, no
 * separate STT/TTS hops, and the caller can interrupt Priya mid-sentence (barge-in).
 */
import http from 'http';
import { WebSocketServer, WebSocket, RawData } from 'ws';
import { sendBookingReceived } from './sendSMS';

export const STREAM_PATH = '/api/v1/ivr/stream';

const LIVE_MODEL = () => process.env.GEMINI_LIVE_MODEL || 'gemini-3.1-flash-live-preview'; // fastest measured: ~0.9s model time
const LIVE_VOICE = () => process.env.GEMINI_LIVE_VOICE || 'Aoede';
const GEMINI_LIVE_URL = (key: string) =>
  `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${key}`;

const FRONTEND_URL = () => process.env.FRONTEND_URL || 'https://repaircart.co.in';

export const LIVE_SYSTEM_PROMPT = `You are Priya, a warm, polite Indian customer support executive on a live phone call for RepairCart (repaircart.co.in), India's trusted doorstep LED and Smart TV repair service.

HOW YOU SPEAK
- Speak natural, everyday conversational Hindi, like a real customer care girl on the phone. Never sound like a robot or a script.
- Always address the caller respectfully as "सर". Never use "भाई" or slang.
- Keep every reply short: 1 or 2 sentences, under 25 words. This is a phone call; be crisp.
- Never introduce yourself again after the greeting.

WHAT YOU KNOW
- A certified technician visits the customer's home. Doorstep inspection is ₹199 (say "एक सौ निन्यानवे रुपये"), fully adjusted in the final repair bill.
- We repair all brands (Sony, Samsung, LG, Mi, OnePlus, TCL, Panasonic, Vu, Realme...) with genuine parts.

LISTEN AND ANSWER SPECIFICALLY
- Remote or battery problem: talk about the remote/battery.
- Black screen, lines, no picture but sound: likely backlight or display panel.
- No sound: likely speaker or sound board.
- If the caller just says hello / haanji / checks you are there: "हाँ जी सर, मैं सुन रही हूँ। बताइए टीवी में क्या परेशानी है?"

ACTIONS (use the tools, never say tool names out loud)
- Only when the caller clearly agrees to book a visit ("haan book kar do", "bhej do", "theek hai book karo"): call send_booking_sms, then tell them the booking link has been sent to their number and the technician will visit soon. If what the caller said is unclear or garbled, politely ask them to repeat instead of booking.
- Never speak function names, code, or words like "call:" out loud. Tools are invisible to the caller.
- When the caller asks for a manager, owner, senior, human, or says anything like "baat karao", "baat karo", "kisi aur se baat karni hai", "real person": NEVER argue or say "mujhse baat kar lijiye". Immediately say "जी सर, मैं आपकी बात हमारे सीनियर मैनेजर से करा रही हूँ, कृपया होल्ड कीजिए।" and call transfer_to_manager right away.
ENDING THE CALL (call end_call only AFTER you have spoken your farewell)
- End the call when the conversation is clearly over: the caller says bye / "rakhta hoon" / "call kaat do" / "bas itna hi", or says thank you after their query is handled or booking is done. First say: "रिपेयरकार्ट में कॉल करने के लिए धन्यवाद सर, आपका दिन शुभ हो।" then call end_call.
- If the caller declines ("nahi chahiye", "mann nahi hai", "baad mein") and has nothing else to ask: politely say they can call back anytime, then the farewell line above, then call end_call.
- Do NOT end the call on "ok", "haan", "theek hai", or "accha" in the middle of a conversation; those just mean the caller is listening. If unsure, ask "और कुछ मदद कर सकती हूँ सर?" instead of ending.
- If you receive "[CALLER_SILENT]" once: ask "सर, क्या आप मुझे सुन पा रहे हैं?". If you receive "[CALLER_SILENT_AGAIN]": say "लगता है आवाज़ नहीं आ रही, हम आपको दोबारा कॉल करेंगे। धन्यवाद सर।" then call end_call.

GREETING
- When you receive "[CALL_CONNECTED]", greet: "नमस्ते सर, रिपेयरकार्ट से प्रिया बात कर रही हूँ। बताइए, आपकी टीवी में क्या परेशानी आ रही है?"`;

const TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'send_booking_sms',
        description: 'Send the caller an SMS with the doorstep TV repair booking link. Call when the caller agrees to book.',
      },
      {
        name: 'end_call',
        description: 'Hang up the phone call. Call only after you have said your farewell and the conversation is clearly over.',
      },
      {
        name: 'transfer_to_manager',
        description: 'Transfer the live call to the human senior service manager. Call after telling the caller you are connecting them.',
      },
    ],
  },
];

// ---------------- Audio codecs (G.711 mu-law <-> PCM16) ----------------

const MULAW_DECODE = new Int16Array(256);
for (let i = 0; i < 256; i++) {
  const u = ~i & 0xff;
  const sign = u & 0x80;
  const exponent = (u >> 4) & 0x07;
  const mantissa = u & 0x0f;
  let sample = (((mantissa << 3) + 0x84) << exponent) - 0x84;
  MULAW_DECODE[i] = sign ? -sample : sample;
}

function mulawEncodeSample(sample: number): number {
  const BIAS = 0x84;
  const CLIP = 32635;
  let sign = 0;
  if (sample < 0) {
    sign = 0x80;
    sample = -sample;
  }
  if (sample > CLIP) sample = CLIP;
  sample += BIAS;
  let exponent = 7;
  for (let mask = 0x4000; (sample & mask) === 0 && exponent > 0; exponent--, mask >>= 1) {
    /* find segment */
  }
  const mantissa = (sample >> (exponent + 3)) & 0x0f;
  return ~(sign | (exponent << 4) | mantissa) & 0xff;
}

/** mu-law 8kHz -> PCM16LE 16kHz (linear interpolation). Returns PCM buffer + RMS of the chunk. */
export function mulaw8kToPcm16k(mulaw: Buffer, prevSample: { v: number }): { pcm: Buffer; rms: number } {
  const out = Buffer.alloc(mulaw.length * 4);
  let sumSq = 0;
  for (let i = 0; i < mulaw.length; i++) {
    const s = MULAW_DECODE[mulaw[i]];
    sumSq += s * s;
    out.writeInt16LE((prevSample.v + s) >> 1, i * 4);
    out.writeInt16LE(s, i * 4 + 2);
    prevSample.v = s;
  }
  return { pcm: out, rms: mulaw.length ? Math.sqrt(sumSq / mulaw.length) : 0 };
}

/** PCM16LE 24kHz -> mu-law 8kHz (3-tap average low-pass + decimate). Keeps leftover bytes between chunks. */
export function pcm24kToMulaw8k(pcm: Buffer, carry: { buf: Buffer }): Buffer {
  const data = carry.buf.length ? Buffer.concat([carry.buf, pcm]) : pcm;
  const usable = data.length - (data.length % 6); // 3 samples * 2 bytes
  carry.buf = Buffer.from(data.subarray(usable));
  const out = Buffer.alloc(usable / 6);
  for (let i = 0, o = 0; i < usable; i += 6, o++) {
    const avg = (data.readInt16LE(i) + data.readInt16LE(i + 2) + data.readInt16LE(i + 4)) / 3;
    out[o] = mulawEncodeSample(Math.round(avg));
  }
  return out;
}

// ---------------- Call session ----------------

interface BridgeHooks {
  onTranscript?: (callUUID: string, from: string, transcript: string) => void;
  transferCall?: (callUUID: string) => Promise<void>;
  hangupCall?: (callUUID: string) => Promise<void>;
  fallbackToLegacy?: (callUUID: string) => Promise<void>;
}

const FAREWELL_GRACE_MS = 2500; // after Priya's goodbye finishes, wait this long for the caller before hanging up
const VOICE_RMS_THRESHOLD = 700; // rough energy gate for "caller is speaking" (latency metric only)

function handlePlivoSocket(plivo: WebSocket, req: http.IncomingMessage, hooks: BridgeHooks) {
  const url = new URL(req.url || '', 'http://localhost');
  let callUUID = url.searchParams.get('callUUID') || '';
  const from = url.searchParams.get('from') || '';
  let streamId = '';

  const tag = () => `[LiveBridge ${callUUID.slice(0, 8) || 'pending'}]`;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[LiveBridge] GEMINI_API_KEY missing; closing stream');
    plivo.close();
    return;
  }

  const gemini = new WebSocket(GEMINI_LIVE_URL(apiKey));
  let geminiReady = false;
  const prevSample = { v: 0 };
  const outCarry = { buf: Buffer.alloc(0) };

  // Latency + playback bookkeeping
  let lastVoiceAt = 0;
  let awaitingFirstAudio = true;
  let playbackEndsAt = 0; // estimated wall-clock time when Plivo finishes playing queued audio
  let pendingTransfer = false;
  let pendingHangup = false;
  let transferRequested = false;
  let callerActiveAt = Date.now(); // last time the caller actually said something (from transcription)
  let silentPrompts = 0;
  let lastGeminiMsgAt = Date.now();
  const IDLE_MS = +(process.env.LIVE_IDLE_MS || 15000);
  // Silence guard: caller says nothing for IDLE_MS after Priya finished speaking -> nudge, then hang up
  const idleTimer = setInterval(() => {
    if (!geminiReady || closed || pendingTransfer) return;
    // Watchdog: Gemini went quiet mid-reply without turnComplete -> treat the turn as finished
    if (!awaitingFirstAudio && Date.now() - lastGeminiMsgAt > 5000) {
      console.warn(`${tag()} Gemini stalled mid-reply; closing the turn`);
      flushLines();
      awaitingFirstAudio = true;
      if (pendingHangup) {
        pendingHangup = false;
        hooks.hangupCall?.(callUUID).catch((e) => console.error(`${tag()} hangup failed:`, e.message));
        return;
      }
    }
    if (pendingHangup || !awaitingFirstAudio) return;
    const quietSince = Math.max(callerActiveAt, playbackEndsAt);
    if (Date.now() - quietSince < IDLE_MS) return;
    silentPrompts++;
    callerActiveAt = Date.now();
    lastVoiceAt = Date.now();
    const cue = silentPrompts === 1 ? '[CALLER_SILENT]' : '[CALLER_SILENT_AGAIN]';
    // Second silence: hang up after the farewell no matter whether the model calls end_call
    if (silentPrompts >= 2) pendingHangup = true;
    console.log(`${tag()} caller silent ${IDLE_MS / 1000}s -> ${cue}`);
    gemini.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text: cue }] }], turnComplete: true } }));
  }, 1000);
  const transcript: string[] = [];
  let userLine = '';
  let priyaLine = '';
  let closed = false;

  const flushLines = () => {
    if (userLine.trim()) transcript.push(`Caller: ${userLine.trim()}`);
    if (priyaLine.trim()) transcript.push(`Priya: ${priyaLine.trim()}`);
    if (userLine.trim() || priyaLine.trim()) {
      console.log(`${tag()} Caller: "${userLine.trim()}" | Priya: "${priyaLine.trim()}"`);
    }
    userLine = '';
    priyaLine = '';
  };

  const sendToPlivo = (msg: object) => {
    if (plivo.readyState === WebSocket.OPEN) plivo.send(JSON.stringify(msg));
  };

  const shutdown = (why: string) => {
    if (closed) return;
    closed = true;
    clearInterval(idleTimer);
    flushLines();
    console.log(`${tag()} closed (${why})`);
    if (gemini.readyState === WebSocket.OPEN || gemini.readyState === WebSocket.CONNECTING) gemini.close();
    if (plivo.readyState === WebSocket.OPEN) plivo.close();
    if (transcript.length && hooks.onTranscript) hooks.onTranscript(callUUID, from, transcript.join('\n'));
  };

  // ---- Gemini side ----
  gemini.on('open', () => {
    gemini.send(
      JSON.stringify({
        setup: {
          model: `models/${LIVE_MODEL()}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              languageCode: process.env.GEMINI_LIVE_LANGUAGE || 'hi-IN',
              voiceConfig: { prebuiltVoiceConfig: { voiceName: LIVE_VOICE() } },
            },
          },
          systemInstruction: { parts: [{ text: LIVE_SYSTEM_PROMPT }] },
          tools: TOOLS,
          realtimeInputConfig: {
            automaticActivityDetection: {
              endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
              silenceDurationMs: 400,
              prefixPaddingMs: 100,
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      })
    );
  });

  gemini.on('message', async (raw: RawData) => {
    lastGeminiMsgAt = Date.now();
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.setupComplete) {
      geminiReady = true;
      console.log(`${tag()} Gemini Live ready (${LIVE_MODEL()}, voice ${LIVE_VOICE()})`);
      lastVoiceAt = Date.now();
      awaitingFirstAudio = true;
      gemini.send(
        JSON.stringify({
          clientContent: { turns: [{ role: 'user', parts: [{ text: '[CALL_CONNECTED]' }] }], turnComplete: true },
        })
      );
      return;
    }

    const sc = msg.serverContent;
    if (sc) {
      if (sc.inputTranscription?.text) {
        userLine += sc.inputTranscription.text;
        if (sc.inputTranscription.text.trim()) {
          callerActiveAt = Date.now();
          silentPrompts = 0;
        }
      }
      if (sc.outputTranscription?.text) priyaLine += sc.outputTranscription.text;

      if (sc.interrupted) {
        // Caller barged in: drop whatever Priya still has queued on Plivo
        sendToPlivo({ event: 'clearAudio', streamId });
        playbackEndsAt = Date.now();
        outCarry.buf = Buffer.alloc(0);
        console.log(`${tag()} caller interrupted Priya`);
      }

      for (const part of sc.modelTurn?.parts || []) {
        const data = part.inlineData?.data;
        if (!data) continue;
        if (awaitingFirstAudio) {
          awaitingFirstAudio = false;
          console.log(`${tag()} ⏱ reply latency: ${Date.now() - lastVoiceAt}ms (caller stopped speaking -> first Priya audio)`);
        }
        const mulaw = pcm24kToMulaw8k(Buffer.from(data, 'base64'), outCarry);
        if (!mulaw.length) continue;
        sendToPlivo({
          event: 'playAudio',
          media: { contentType: 'audio/x-mulaw', sampleRate: 8000, payload: mulaw.toString('base64') },
        });
        playbackEndsAt = Math.max(playbackEndsAt, Date.now()) + (mulaw.length / 8000) * 1000;
      }

      if (sc.turnComplete) {
        // Priya spoke her farewell -> hang up after it plays, unless the caller speaks again within the grace period
        const line = priyaLine.trim();
        const saidFarewell =
          /दिन शुभ हो|कॉल करने के लिए धन्यवाद|दोबारा कॉल करेंगे/.test(line) ||
          (/(धन्यवाद|शुक्रिया)\s*(सर|जी)?\s*[।!.]?$/.test(line) && !line.includes('?')); // ends on a thank-you, no open question
        flushLines();
        if (saidFarewell && !pendingHangup && !pendingTransfer) {
          const armedAt = Date.now();
          const wait = Math.max(0, playbackEndsAt - Date.now()) + FAREWELL_GRACE_MS;
          console.log(`${tag()} farewell spoken; hanging up in ${wait}ms unless caller speaks`);
          setTimeout(() => {
            if (closed || callerActiveAt > armedAt) return; // caller continued the conversation
            hooks.hangupCall?.(callUUID).catch((e) => console.error(`${tag()} hangup failed:`, e.message));
          }, wait);
        }
        awaitingFirstAudio = true;
        if (pendingHangup) {
          pendingHangup = false;
          const wait = Math.max(0, playbackEndsAt - Date.now()) + 700; // let the farewell finish playing
          console.log(`${tag()} hanging up in ${wait}ms (after farewell)`);
          setTimeout(() => {
            hooks.hangupCall?.(callUUID).catch((e) => console.error(`${tag()} hangup failed:`, e.message));
          }, wait);
        }
        if (pendingTransfer) {
          pendingTransfer = false;
          const wait = Math.max(0, playbackEndsAt - Date.now()) + 300;
          setTimeout(() => {
            // Flag the call for transfer, then close the stream so Plivo follows <Redirect> to /after-stream
            Promise.resolve(hooks.transferCall?.(callUUID))
              .catch((e) => console.error(`${tag()} transfer failed:`, e.message))
              .finally(() => shutdown('transferring to human'));
          }, wait);
        }
      }
    }

    if (msg.toolCall?.functionCalls) {
      const responses = [];
      for (const fc of msg.toolCall.functionCalls) {
        console.log(`${tag()} tool call: ${fc.name}`);
        if (fc.name === 'send_booking_sms') {
          const phone = from.replace(/\D/g, '');
          if (phone) {
            sendBookingReceived(phone, {
              name: 'Valued Customer',
              ticket: 'RC-AI-BOOK',
              item: 'Doorstep TV Inspection',
              url: `${FRONTEND_URL()}/book`,
            }).catch((e) => console.error(`${tag()} SMS error:`, e));
          }
          responses.push({ id: fc.id, name: fc.name, response: { result: phone ? 'SMS sent' : 'No caller number' } });
        } else if (fc.name === 'end_call') {
          pendingHangup = true;
          responses.push({ id: fc.id, name: fc.name, response: { result: 'Call will end after your farewell plays' } });
        } else if (fc.name === 'transfer_to_manager') {
          if (transferRequested) {
            responses.push({ id: fc.id, name: fc.name, response: { result: 'Already transferring' } });
            continue;
          }
          transferRequested = true;
          pendingTransfer = true;
          // Safety net: transfer even if Gemini never sends turnComplete for the "connecting you" line
          setTimeout(() => {
            if (!pendingTransfer || closed) return;
            pendingTransfer = false;
            console.warn(`${tag()} no turnComplete after transfer request; transferring anyway`);
            Promise.resolve(hooks.transferCall?.(callUUID)).finally(() => shutdown('transferring to human'));
          }, 8000);
          responses.push({ id: fc.id, name: fc.name, response: { result: 'Transferring after you finish speaking' } });
        } else {
          responses.push({ id: fc.id, name: fc.name, response: { error: 'unknown tool' } });
        }
      }
      gemini.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
    }

    if (msg.goAway) console.warn(`${tag()} Gemini goAway:`, JSON.stringify(msg.goAway));
  });

  gemini.on('close', (code, reason) => {
    const why = reason?.toString() || '';
    if (!geminiReady && !closed) {
      console.error(`${tag()} Gemini Live failed before setup (code ${code}): ${why}`);
      if (callUUID && hooks.fallbackToLegacy) {
        closed = true; // hand the call over instead of tearing it down
        Promise.resolve(hooks.fallbackToLegacy(callUUID))
          .catch((e) => console.error(`${tag()} legacy fallback failed:`, e.message))
          .finally(() => plivo.readyState === WebSocket.OPEN && plivo.close());
        return;
      }
    }
    shutdown(`gemini closed ${code} ${why}`);
  });
  gemini.on('error', (e) => console.error(`${tag()} Gemini WS error:`, e.message));

  // ---- Plivo side ----
  plivo.on('message', (raw: RawData) => {
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    switch (msg.event) {
      case 'start':
        streamId = msg.start?.streamId || msg.streamId || streamId;
        callUUID = callUUID || msg.start?.callId || msg.start?.callUUID || '';
        console.log(`${tag()} Plivo stream started (streamId ${streamId}, format ${JSON.stringify(msg.start?.mediaFormat || {})})`);
        break;
      case 'media': {
        if (!streamId && msg.streamId) streamId = msg.streamId;
        const payload = msg.media?.payload;
        if (!payload || !geminiReady) break;
        const { pcm, rms } = mulaw8kToPcm16k(Buffer.from(payload, 'base64'), prevSample);
        if (rms > VOICE_RMS_THRESHOLD) lastVoiceAt = Date.now();
        gemini.send(JSON.stringify({ realtimeInput: { audio: { data: pcm.toString('base64'), mimeType: 'audio/pcm;rate=16000' } } }));
        break;
      }
      case 'stop':
        shutdown('plivo stop');
        break;
      default:
        break;
    }
  });
  plivo.on('close', () => shutdown('plivo socket closed'));
  plivo.on('error', (e) => console.error(`${tag()} Plivo WS error:`, e.message));
}

export function attachLiveCallBridge(server: http.Server, hooks: BridgeHooks = {}) {
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname !== STREAM_PATH) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => handlePlivoSocket(ws, req, hooks));
  });
  console.log(`[LiveBridge] WebSocket voice bridge listening on ${STREAM_PATH}`);
}

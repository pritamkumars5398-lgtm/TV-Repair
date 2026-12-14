import app from './app';
import { attachLiveCallBridge } from './utils/liveCallBridge';
import { startOutboundScheduler } from './utils/outboundScheduler';
import {
  saveLiveCallTranscript,
  transferLiveCallToManager,
  transferLiveCallToLegacy,
  hangupLiveCall,
} from './controllers/ivrController';

const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  startOutboundScheduler();
});

// Real-time phone voice: Plivo <Stream> WebSocket <-> Gemini Live
attachLiveCallBridge(server, {
  onTranscript: saveLiveCallTranscript,
  transferCall: transferLiveCallToManager,
  hangupCall: hangupLiveCall,
  fallbackToLegacy: transferLiveCallToLegacy,
});

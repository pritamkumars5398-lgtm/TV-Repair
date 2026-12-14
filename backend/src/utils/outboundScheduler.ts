import ScheduledCall, { ScheduledCallType } from '../models/ScheduledCall';
import Ticket from '../models/Ticket';

const PLIVO_AUTH_ID = process.env.PLIVO_AUTH_ID || '';
const PLIVO_AUTH_TOKEN = process.env.PLIVO_AUTH_TOKEN || '';
const PLIVO_FROM_NUMBER = process.env.PLIVO_FROM_NUMBER || '+918031775263';
const BACKEND_PUBLIC_URL =
  process.env.BACKEND_PUBLIC_URL || 'https://tv-repair-api-production.up.railway.app';

const formatE164 = (rawPhone: string): string => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length >= 12 && digits.startsWith('91')) return `+${digits}`;
  return digits ? `+${digits}` : '';
};

export interface ScheduleCallInput {
  ticketId: string;
  phone: string;
  customerName?: string;
  callType: ScheduledCallType;
  delayMinutes: number;
  contextNote?: string;
}

/**
 * Schedules a future automated outbound AI call (10m ticket-raised or 48h post-delivery).
 * Avoids duplicate pending calls for the same ticket + callType.
 */
export const scheduleOutboundCall = async (input: ScheduleCallInput): Promise<void> => {
  const cleanPhone = formatE164(input.phone);
  if (!cleanPhone) return;

  const existing = await ScheduledCall.findOne({
    ticketId: input.ticketId,
    callType: input.callType,
    status: { $in: ['pending', 'in_progress'] },
  });

  if (existing) return;

  const scheduledFor = new Date(Date.now() + Math.max(1, input.delayMinutes) * 60 * 1000);

  await ScheduledCall.create({
    ticketId: input.ticketId,
    phone: cleanPhone,
    customerName: input.customerName,
    callType: input.callType,
    scheduledFor,
    status: 'pending',
    contextNote: input.contextNote,
  });

  const field = input.callType === 'post_delivery_feedback' ? 'feedbackCallStatus' : 'supportCallStatus';
  await Ticket.updateOne({ ticketId: input.ticketId }, { $set: { [field]: 'scheduled' } }).catch(() => {});
  console.log(`[Scheduler] Queued ${input.callType} for ${input.ticketId} (${cleanPhone}) at ${scheduledFor.toISOString()}`);
};

/**
 * Reschedules an outbound AI call when a customer asks to call back after N minutes.
 */
export const rescheduleOutboundCall = async (
  ticketId: string,
  callType: ScheduledCallType,
  delayMinutes: number,
  phone?: string
): Promise<void> => {
  const scheduledFor = new Date(Date.now() + Math.max(2, delayMinutes) * 60 * 1000);

  const updated = await ScheduledCall.findOneAndUpdate(
    { ticketId, callType },
    {
      $set: {
        status: 'pending',
        scheduledFor,
      },
    },
    { sort: { createdAt: -1 } }
  );

  if (!updated && phone) {
    await ScheduledCall.create({
      ticketId,
      phone: formatE164(phone),
      callType,
      scheduledFor,
      status: 'pending',
    });
  }

  const field = callType === 'post_delivery_feedback' ? 'feedbackCallStatus' : 'supportCallStatus';
  await Ticket.updateOne({ ticketId }, { $set: { [field]: 'retry_scheduled' } }).catch(() => {});
};

export const markOutboundCallCompleted = async (
  ticketId: string,
  callType: ScheduledCallType
): Promise<void> => {
  await ScheduledCall.updateMany(
    { ticketId, callType, status: { $in: ['pending', 'in_progress'] } },
    { $set: { status: 'completed' } }
  ).catch(() => {});

  const field = callType === 'post_delivery_feedback' ? 'feedbackCallStatus' : 'supportCallStatus';
  await Ticket.updateOne({ ticketId }, { $set: { [field]: 'completed' } }).catch(() => {});
};

const dispatchPlivoCall = async (job: any): Promise<void> => {
  if (!PLIVO_AUTH_ID || !PLIVO_AUTH_TOKEN) {
    throw new Error('PLIVO_AUTH_ID or PLIVO_AUTH_TOKEN is not configured in environment');
  }
  const baseUrl = BACKEND_PUBLIC_URL.replace(/\/$/, '');
  const answerUrl = `${baseUrl}/api/v1/ivr/incoming?callType=${encodeURIComponent(job.callType)}&ticketId=${encodeURIComponent(job.ticketId)}`;
  const hangupUrl = `${baseUrl}/api/v1/ivr/status`;

  const plivoUrl = `https://api.plivo.com/v1/Account/${PLIVO_AUTH_ID}/Call/`;
  const authHeader = 'Basic ' + Buffer.from(`${PLIVO_AUTH_ID}:${PLIVO_AUTH_TOKEN}`).toString('base64');

  const res = await fetch(plivoUrl, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: PLIVO_FROM_NUMBER,
      to: job.phone,
      answer_url: answerUrl,
      answer_method: 'POST',
      hangup_url: hangupUrl,
      hangup_method: 'POST',
    }),
  });

  const data: any = await res.json().catch(() => ({}));
  if (res.status === 201) {
    job.lastCallUUID = data.request_uuid || data.api_id || '';
    job.status = 'completed';
    await job.save();
    console.log(`[Scheduler] Outbound ${job.callType} initiated for ${job.ticketId} (${job.phone})`);
  } else {
    throw new Error(`Plivo HTTP ${res.status}: ${JSON.stringify(data)}`);
  }
};

let schedulerTimer: NodeJS.Timeout | null = null;

export const startOutboundScheduler = (): void => {
  if (schedulerTimer) return;
  const runTick = async () => {
    try {
      const dueJobs = await ScheduledCall.find({
        status: 'pending',
        scheduledFor: { $lte: new Date() },
      })
        .sort({ scheduledFor: 1 })
        .limit(5);

      for (const job of dueJobs) {
        job.status = 'in_progress';
        job.attempts += 1;
        await job.save();

        try {
          await dispatchPlivoCall(job);
        } catch (err: any) {
          console.error(`[Scheduler] Call failed for ${job.ticketId}: ${err.message}`);
          if (job.attempts < job.maxAttempts) {
            job.status = 'pending';
            job.scheduledFor = new Date(Date.now() + 10 * 60 * 1000);
          } else {
            job.status = 'failed';
            const field =
              job.callType === 'post_delivery_feedback' ? 'feedbackCallStatus' : 'supportCallStatus';
            await Ticket.updateOne({ ticketId: job.ticketId }, { $set: { [field]: 'failed' } }).catch(() => {});
          }
          await job.save();
        }
      }
    } catch (err: any) {
      console.error(`[Scheduler] Tick error: ${err.message}`);
    }
  };

  schedulerTimer = setInterval(runTick, 60 * 1000);
  console.log('[Scheduler] Outbound AI Call scheduler started (60s interval)');
};

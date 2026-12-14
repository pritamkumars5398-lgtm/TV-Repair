import { normalizePhone, getTrackUrl, sendTicketStatusUpdate } from './sendSMS';
import { sendEmail } from './sendEmail';

interface StatusNotifyTicket {
  ticketId: string;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
}

/**
 * Sends a WhatsApp Business Cloud API text/template message if configured.
 * Returns { sent: true } when WhatsApp succeeds, or { sent: false, reason } otherwise.
 */
export const sendWhatsAppMessage = async (
  phone: string,
  text: string
): Promise<{ sent: boolean; reason?: string }> => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    return { sent: false, reason: 'WHATSAPP_NOT_CONFIGURED' };
  }

  const to = normalizePhone(phone);
  if (!to) {
    return { sent: false, reason: 'INVALID_PHONE' };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: text },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[WhatsApp] API returned ${res.status}: ${errText}`);
      return { sent: false, reason: `HTTP_${res.status}` };
    }
    return { sent: true };
  } catch (err: any) {
    console.warn(`[WhatsApp] Send failed: ${err.message}`);
    return { sent: false, reason: err.message };
  }
};

/**
 * Unified stage-by-stage notification dispatcher:
 * 1. Sends branded WhatsApp update (when Meta WhatsApp API credentials are configured)
 * 2. Sends MSG91 SMS update as reliable fallback / parallel channel
 * 3. Sends Email notification if customerEmail is available
 */
export const notifyCustomerStatusChange = async (
  ticket: StatusNotifyTicket,
  statusLabel: string,
  note: string
): Promise<void> => {
  const trackUrl = getTrackUrl(ticket.ticketId);
  const name = ticket.customerName || 'Customer';

  if (ticket.customerPhone) {
    const whatsappText = [
      `Namaste ${name},`,
      `Your RepairCart ticket *${ticket.ticketId}* has been updated:`,
      `*Status:* ${statusLabel}`,
      note ? `*Note:* ${note}` : '',
      `Track live status: ${trackUrl}`,
      `Need help? Call +91 8586-887-887`,
    ]
      .filter(Boolean)
      .join('\n');

    const waResult = await sendWhatsAppMessage(ticket.customerPhone, whatsappText);
    if (!waResult.sent) {
      console.log(`[Notify] WhatsApp skipped/fallback (${waResult.reason}) for ${ticket.ticketId}`);
    }

    try {
      await sendTicketStatusUpdate(ticket.customerPhone, {
        name,
        ticket: ticket.ticketId,
        status: statusLabel,
        note: note || 'Status updated.',
      });
    } catch (err: any) {
      console.error(`[Notify] SMS fallback failed for ${ticket.customerPhone}: ${err.message}`);
    }
  }

  if (ticket.customerEmail) {
    sendEmail({
      email: ticket.customerEmail,
      subject: `RepairCart Update [${ticket.ticketId}]: ${statusLabel}`,
      message: `Hello ${name},\n\nYour TV repair ticket ${ticket.ticketId} status is now: ${statusLabel}.\n${note ? `Details: ${note}\n` : ''}\nTrack your repair live: ${trackUrl}\n\nThank you,\nRepairCart Team (+91 8586-887-887)`,
    }).catch((err: any) => {
      console.warn(`[Notify] Email fallback failed for ${ticket.customerEmail}: ${err.message}`);
    });
  }
};

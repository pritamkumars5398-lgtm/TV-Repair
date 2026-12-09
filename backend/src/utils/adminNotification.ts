import { sendEmail } from './sendEmail';
import Lead from '../models/Lead';
import Customer from '../models/Customer';
import Admin from '../models/Admin';

// Default admin notification recipients (Proprietor Imran Khan, Support Desk & Inchell Corp)
const DEFAULT_ADMIN_EMAILS = [
  'imran@repaircart.co.in',
  'imrankhanik8463@gmail.com',
  'info@repaircart.co.in',
  'inchellcorporation@gmail.com',
];

/**
 * Resolves the full list of admin emails to notify
 * Combines environment variables, database admins, and default fallbacks with de-duplication
 */
export const getAdminRecipients = async (): Promise<string[]> => {
  const recipients = new Set<string>();

  // 1. Check environment variable ADMIN_NOTIFY_EMAILS / ADMIN_EMAIL
  const envEmails = process.env.ADMIN_NOTIFY_EMAILS || process.env.ADMIN_EMAIL || '';
  if (envEmails) {
    envEmails
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes('@'))
      .forEach((e) => recipients.add(e));
  }

  // 2. Add defaults
  DEFAULT_ADMIN_EMAILS.forEach((e) => recipients.add(e.toLowerCase()));

  // 3. Query any registered admins from MongoDB
  try {
    const dbAdmins = await Admin.find({}, 'email').lean();
    for (const admin of dbAdmins) {
      if (admin.email && admin.email.includes('@')) {
        recipients.add(admin.email.trim().toLowerCase());
      }
    }
  } catch (err: any) {
    // Non-blocking fallback
  }

  return Array.from(recipients);
};

/**
 * Checks if a phone number is a brand new user (never contacted or registered before)
 */
export const checkIfNewUser = async (cleanPhone: string): Promise<boolean> => {
  try {
    if (!cleanPhone || cleanPhone.length < 10) return false;
    const phone10 = cleanPhone.slice(-10);

    const [existingCustomer, existingLeadCount] = await Promise.all([
      Customer.findOne({ phone: { $regex: phone10 } }).lean(),
      Lead.countDocuments({ phone: { $regex: phone10 } }),
    ]);

    // If customer profile exists or more than 1 lead exists in history, they are a returning customer
    if (existingCustomer || existingLeadCount > 1) {
      return false;
    }
    return true;
  } catch (err: any) {
    return true; // Default to new user on lookup error to ensure alert is sent
  }
};

interface CallerAlertData {
  phone: string;
  direction?: 'inbound' | 'outbound' | string;
  callUUID?: string;
  isNewUser?: boolean;
}

/**
 * Notify admin when a customer call starts
 * Highlights whether the caller is a new first-time customer
 */
export const notifyAdminCallStarted = async (data: CallerAlertData): Promise<void> => {
  try {
    const rawPhone = data.phone || '';
    const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) return;

    const isNew = data.isNewUser !== undefined ? data.isNewUser : await checkIfNewUser(cleanPhone);
    const direction = (data.direction || 'inbound').toLowerCase();
    const isOutbound = direction === 'outbound';

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    const adminEmails = await getAdminRecipients();
    if (!adminEmails.length) return;

    const badgeColor = isNew ? '#10B981' : '#3B82F6';
    const badgeText = isNew ? '🌟 NEW CUSTOMER (First-Time Caller)' : '🔄 RETURNING CUSTOMER';
    const subject = isNew
      ? `🚨 [New User Call] +91 ${cleanPhone} connected to Priya (RepairCart AI)`
      : `📞 [Incoming Call] +91 ${cleanPhone} connected to RepairCart Hotline`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px; color: #1f2937; }
    .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb; }
    .header { background: linear-gradient(135deg, #1E3A8A 0%, #3B82F6 100%); color: white; padding: 24px; text-align: center; }
    .header h1 { margin: 0 0 6px 0; font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { margin: 0; font-size: 13px; opacity: 0.9; }
    .content { padding: 24px; }
    .badge { display: inline-block; background-color: ${badgeColor}; color: white; padding: 6px 14px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 16px; }
    .phone-box { background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 10px; padding: 16px; text-align: center; margin: 16px 0; }
    .phone-number { font-size: 24px; font-weight: 800; color: #0f172a; letter-spacing: 1px; }
    .meta-table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    .meta-table td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .meta-label { color: #64748b; font-weight: 600; width: 40%; }
    .meta-value { color: #0f172a; font-weight: 600; }
    .btn-container { text-align: center; margin-top: 24px; }
    .btn { display: inline-block; background: #2563EB; color: white !important; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 0 6px 10px 6px; }
    .btn-call { background: #059669; }
    .footer { background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>RepairCart Telephony Alert</h1>
      <p>Doorstep LED/Smart TV Repair Service Platform</p>
    </div>
    <div class="content">
      <div style="text-align: center;">
        <span class="badge">${badgeText}</span>
      </div>

      <div class="phone-box">
        <div style="font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600; margin-bottom: 4px;">Customer Phone Number</div>
        <div class="phone-number">+91 ${cleanPhone}</div>
      </div>

      <table class="meta-table">
        <tr>
          <td class="meta-label">Customer Type:</td>
          <td class="meta-value" style="color: ${badgeColor};">${isNew ? 'New User (First Time Caller)' : 'Existing / Returning Customer'}</td>
        </tr>
        <tr>
          <td class="meta-label">Call Type:</td>
          <td class="meta-value">${isOutbound ? 'Outbound Diagnostic Call' : 'Inbound Customer Call'}</td>
        </tr>
        <tr>
          <td class="meta-label">Hotline Virtual Number:</td>
          <td class="meta-value">+91 80 3177 5263</td>
        </tr>
        <tr>
          <td class="meta-label">Connected AI Agent:</td>
          <td class="meta-value">Priya (Hindi / Hinglish Customer Care Executive)</td>
        </tr>
        <tr>
          <td class="meta-label">Call Date & Time:</td>
          <td class="meta-value">${timestamp}</td>
        </tr>
        ${data.callUUID ? `<tr><td class="meta-label">Call UUID:</td><td class="meta-value" style="font-family: monospace; font-size: 11px;">${data.callUUID}</td></tr>` : ''}
      </table>

      <div class="btn-container">
        <a href="tel:+91${cleanPhone}" class="btn btn-call">📞 Call Customer Back</a>
        <a href="https://repaircart.co.in/admin/leads" class="btn">📊 View Leads in CRM</a>
      </div>
    </div>
    <div class="footer">
      This is an automated operational alert generated by RepairCart AI Telephony Gateway.<br>
      Inchell Corporation &copy; 2026. All rights reserved.
    </div>
  </div>
</body>
</html>
`;

    await sendEmail({
      email: adminEmails,
      subject,
      message: `RepairCart Call Alert: ${isNew ? 'NEW USER' : 'Returning'} customer +91 ${cleanPhone} connected at ${timestamp}.`,
      html,
    });

    console.log(`[AdminNotify] Call start email alert dispatched to ${adminEmails.length} admin(s) for caller: ${cleanPhone}`);
  } catch (err: any) {
    console.error('[AdminNotify] Failed to send call start alert to admin:', err.message);
  }
};

interface CallTranscriptData {
  phone: string;
  callUUID: string;
  transcript: string;
  duration?: number | string;
  bookingRequested?: boolean;
}

/**
 * Notify admin when a call finishes with the full conversation transcript and booking status
 */
export const notifyAdminCallTranscript = async (data: CallTranscriptData): Promise<void> => {
  try {
    const rawPhone = data.phone || '';
    const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) return;

    const transcriptText = (data.transcript || '').trim();
    if (!transcriptText) return;

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    const adminEmails = await getAdminRecipients();
    if (!adminEmails.length) return;

    // Detect if booking was discussed or agreed
    const hasBooking =
      data.bookingRequested ||
      /बुक|booking|visit|विजिट|शेड्यूल|schedule|send_booking_sms|link/i.test(transcriptText);

    // Format transcript lines into clean styled chat bubbles
    const lines = transcriptText.split('\n').filter((l) => l.trim().length > 0);
    const formattedTranscript = lines
      .map((line) => {
        const isPriya = line.startsWith('Priya:');
        const isCaller = line.startsWith('Caller:') || line.startsWith('Customer:');
        const speaker = isPriya ? 'Priya (RepairCart AI)' : isCaller ? `Caller (+91 ${cleanPhone})` : 'System';
        const text = line.replace(/^(Priya:|Caller:|Customer:)/, '').trim();

        const bg = isPriya ? '#F0FDF4' : '#EFF6FF';
        const border = isPriya ? '#BBF7D0' : '#BFDBFE';
        const speakerColor = isPriya ? '#166534' : '#1E40AF';

        return `
        <div style="margin-bottom: 12px; padding: 10px 14px; background: ${bg}; border-left: 4px solid ${border}; border-radius: 6px;">
          <div style="font-size: 11px; font-weight: 700; color: ${speakerColor}; text-transform: uppercase; margin-bottom: 3px;">${speaker}</div>
          <div style="font-size: 14px; color: #1F2937; line-height: 1.4;">${text}</div>
        </div>`;
      })
      .join('');

    const subject = hasBooking
      ? `⚡ [Booking Lead / Call Summary] +91 ${cleanPhone} - RepairCart AI Call`
      : `📋 [Call Transcript Summary] +91 ${cleanPhone} - RepairCart AI Call`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px; color: #1f2937; }
    .card { max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb; }
    .header { background: linear-gradient(135deg, #1E3A8A 0%, #0F172A 100%); color: white; padding: 22px; text-align: center; }
    .header h1 { margin: 0 0 6px 0; font-size: 19px; font-weight: 700; }
    .header p { margin: 0; font-size: 13px; opacity: 0.9; }
    .content { padding: 24px; }
    .status-banner { padding: 12px 16px; border-radius: 8px; margin-bottom: 18px; font-weight: 600; font-size: 13px; text-align: center; }
    .banner-booking { background: #DCFCE7; color: #166534; border: 1px solid #86EFAC; }
    .banner-inquiry { background: #F1F5F9; color: #334155; border: 1px solid #CBD5E1; }
    .section-title { font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin: 18px 0 10px 0; border-bottom: 2px solid #F1F5F9; padding-bottom: 6px; }
    .transcript-box { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px; max-height: 420px; overflow-y: auto; }
    .btn-container { text-align: center; margin-top: 24px; }
    .btn { display: inline-block; background: #2563EB; color: white !important; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 0 6px 10px 6px; }
    .btn-call { background: #059669; }
    .footer { background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>Call Completed & Full Transcript</h1>
      <p>Customer Interaction with AI Voice Assistant Priya</p>
    </div>
    <div class="content">
      <div class="status-banner ${hasBooking ? 'banner-booking' : 'banner-inquiry'}">
        ${hasBooking ? '⚡ Customer Inquired / Agreed to Doorstep Inspection Visit (Ticket Sent)' : 'ℹ️ General Service Inquiry / Diagnostic Conversation Completed'}
      </div>

      <div style="display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; color: #64748b;">
        <div><strong>Customer:</strong> +91 ${cleanPhone}</div>
        <div><strong>Time:</strong> ${timestamp}</div>
      </div>

      <div class="section-title">Full Call Conversation Transcript</div>
      <div class="transcript-box">
        ${formattedTranscript}
      </div>

      <div class="btn-container">
        <a href="tel:+91${cleanPhone}" class="btn btn-call">📞 Call Customer (+91 ${cleanPhone})</a>
        <a href="https://repaircart.co.in/admin/leads" class="btn">📊 Open Lead in CRM</a>
      </div>
    </div>
    <div class="footer">
      Automated Call Transcript provided by RepairCart AI Voice Engine.<br>
      Inchell Corporation &copy; 2026. All rights reserved.
    </div>
  </div>
</body>
</html>
`;

    await sendEmail({
      email: adminEmails,
      subject,
      message: `RepairCart Call Transcript for +91 ${cleanPhone}:\n\n${transcriptText}`,
      html,
    });

    console.log(`[AdminNotify] Call transcript email alert dispatched to ${adminEmails.length} admin(s) for caller: ${cleanPhone}`);
  } catch (err: any) {
    console.error('[AdminNotify] Failed to send call transcript alert to admin:', err.message);
  }
};

interface BookingSMSAlertData {
  phone: string;
  ticket?: string;
  url?: string;
}

/**
 * Notify admin immediately when a caller agrees to book and booking SMS is sent
 */
export const notifyAdminBookingSMS = async (data: BookingSMSAlertData): Promise<void> => {
  try {
    const rawPhone = data.phone || '';
    const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) return;

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    const adminEmails = await getAdminRecipients();
    if (!adminEmails.length) return;

    const ticket = data.ticket || 'RC-AI-BOOK';
    const bookingUrl = data.url || 'https://repaircart.co.in/book';
    const subject = `🔥 [Urgent Booking Request] Caller +91 ${cleanPhone} requested Doorstep TV Repair!`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px; color: #1f2937; }
    .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb; }
    .header { background: linear-gradient(135deg, #059669 0%, #10B981 100%); color: white; padding: 24px; text-align: center; }
    .header h1 { margin: 0 0 6px 0; font-size: 21px; font-weight: 700; }
    .content { padding: 24px; }
    .box { background: #f0fdf4; border: 2px solid #bbf7d0; border-radius: 10px; padding: 18px; margin: 16px 0; }
    .phone { font-size: 24px; font-weight: 800; color: #065f46; text-align: center; }
    .details { margin: 16px 0; font-size: 14px; line-height: 1.6; }
    .btn-container { text-align: center; margin-top: 24px; }
    .btn { display: inline-block; background: #059669; color: white !important; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 0 6px 10px 6px; }
    .footer { background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>New Doorstep Booking Request</h1>
      <p>Customer Confirmed Booking with AI Assistant Priya</p>
    </div>
    <div class="content">
      <div class="box">
        <div style="font-size: 12px; color: #047857; text-transform: uppercase; font-weight: 700; text-align: center; margin-bottom: 4px;">Customer Contact</div>
        <div class="phone">+91 ${cleanPhone}</div>
      </div>

      <div class="details">
        <p><strong>Action Taken:</strong> Booking confirmation SMS with link was automatically dispatched to the customer.</p>
        <p><strong>Booking Ticket:</strong> <code>${ticket}</code></p>
        <p><strong>Inspection Charge:</strong> ₹250 + GST (Adjusted in final repair invoice if approved)</p>
        <p><strong>Booking Link:</strong> <a href="${bookingUrl}">${bookingUrl}</a></p>
        <p><strong>Timestamp:</strong> ${timestamp}</p>
      </div>

      <div class="btn-container">
        <a href="tel:+91${cleanPhone}" class="btn">📞 Call Customer Now</a>
        <a href="https://repaircart.co.in/admin/leads" class="btn" style="background: #2563EB;">📊 Assign Technician in CRM</a>
      </div>
    </div>
    <div class="footer">
      RepairCart Real-Time Booking Alert &bull; Inchell Corporation
    </div>
  </div>
</body>
</html>
`;

    await sendEmail({
      email: adminEmails,
      subject,
      message: `Urgent RepairCart Booking: Caller +91 ${cleanPhone} requested doorstep TV visit at ${timestamp}.`,
      html,
    });

    console.log(`[AdminNotify] Booking SMS alert sent to ${adminEmails.length} admin(s) for caller: ${cleanPhone}`);
  } catch (err: any) {
    console.error('[AdminNotify] Failed to send booking SMS alert:', err.message);
  }
};

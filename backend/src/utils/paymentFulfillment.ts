import crypto from 'crypto';
import Payment from '../models/Payment';
import Ticket from '../models/Ticket';
import Notification from '../models/Notification';
import { sendBookingPaymentConfirm } from './sendSMS';
import { notifyCustomerStatusChange } from './sendNotification';
import { calculateTransportFeeRupees, getPaymentConfig } from './razorpay';

export interface CaptureResult {
  alreadyCaptured: boolean;
  payment: any;
  ticket: any;
}

/**
 * Idempotently marks a Payment as CAPTURED, updates the parent Ticket,
 * records statusHistory, sends customer notifications, and alerts Admin.
 */
export const finalizeCapturedPayment = async (params: {
  paymentId?: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  method?: string;
}): Promise<CaptureResult | null> => {
  const { paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method } = params;
  const finalPaymentId = razorpayPaymentId || `pay_${crypto.randomBytes(8).toString('hex')}`;

  const lookupFilter = paymentId ? { _id: paymentId } : { razorpayOrderId };
  const existing = await Payment.findOne(lookupFilter);
  if (!existing) {
    return null;
  }

  if (existing.status === 'CAPTURED') {
    const ticket = await Ticket.findOne({ ticketId: existing.ticketId });
    return { alreadyCaptured: true, payment: existing, ticket };
  }

  const updateFields: Record<string, any> = {
    status: 'CAPTURED',
    razorpayPaymentId: finalPaymentId,
    paidAt: new Date(),
  };
  if (razorpaySignature) updateFields.razorpaySignature = razorpaySignature;
  if (method) updateFields.method = method;

  // Atomic check prevents duplicate fulfillment if verify-payment & webhook race
  const captured = await Payment.findOneAndUpdate(
    { _id: existing._id, status: { $ne: 'CAPTURED' } },
    { $set: updateFields },
    { returnDocument: 'after' }
  );

  if (!captured) {
    const reloaded = await Payment.findById(existing._id);
    const ticket = reloaded ? await Ticket.findOne({ ticketId: reloaded.ticketId }) : null;
    return { alreadyCaptured: true, payment: reloaded, ticket };
  }

  const ticket = await Ticket.findOne({ ticketId: captured.ticketId });
  const sideEffects: Promise<any>[] = [];

  if (ticket) {
    const pType = captured.paymentType || 'VISIT_FEE';
    ticket.razorpayPaymentId = finalPaymentId;
    ticket.finalPaidAmount = (ticket.finalPaidAmount || 0) + captured.amount;

    if (pType === 'VISIT_FEE') {
      ticket.paymentStatus = 'paid';
      ticket.statusHistory.push({
        status: ticket.status,
        note: `Service visit fee (₹${captured.amount}) paid online via Razorpay (${finalPaymentId}).`,
      });
      await ticket.save();

      if (ticket.customerPhone) {
        sideEffects.push(
          sendBookingPaymentConfirm(ticket.customerPhone, {
            name: ticket.customerName,
            ticket: ticket.ticketId,
          }).catch((err: any) =>
            console.error(`Failed to send booking payment SMS for ${ticket.ticketId}:`, err.message)
          )
        );
      }
    } else if (pType === 'TRANSPORT_FEE') {
      ticket.transportPaymentStatus = 'paid';
      if (ticket.status === 'non_repairable') {
        ticket.status = 'transport_payment_received';
      }
      ticket.statusHistory.push({
        status: ticket.status,
        note: `Transport fee (₹${captured.amount}) paid online via Razorpay (${finalPaymentId}).`,
      });
      await ticket.save();

      sideEffects.push(
        notifyCustomerStatusChange(
          ticket,
          'Transport Payment Received',
          `Transport payment of ₹${captured.amount} received.`
        ).catch((err: any) =>
          console.error(`Failed to notify transport payment for ${ticket.ticketId}:`, err.message)
        )
      );
    } else {
      ticket.repairPaymentStatus = 'paid';
      ticket.paymentStatus = 'paid';
      if (ticket.status !== 'delivered' && ticket.status !== 'ready_for_delivery') {
        ticket.status = 'payment_received';
      }
      ticket.statusHistory.push({
        status: ticket.status,
        note: `${captured.description || 'Repair payment'} (₹${captured.amount}) paid online via Razorpay (${finalPaymentId}).`,
      });
      await ticket.save();

      sideEffects.push(
        notifyCustomerStatusChange(
          ticket,
          'Payment Received',
          `Payment of ₹${captured.amount} confirmed.`
        ).catch((err: any) =>
          console.error(`Failed to notify repair payment for ${ticket.ticketId}:`, err.message)
        )
      );
    }
  }

  sideEffects.push(
    Notification.create({
      title: 'Online Payment Received',
      message: `₹${captured.amount.toLocaleString('en-IN')} captured for ${captured.ticketId} (${captured.description || captured.paymentType || 'Payment'}).`,
      type: 'SUCCESS',
      link: '/admin/payments',
    }).catch((err: any) => console.error('Failed to create payment notification:', err.message))
  );

  // Await side effects so serverless runtimes (Vercel) do not terminate them before completion
  await Promise.allSettled(sideEffects);

  return { alreadyCaptured: false, payment: captured, ticket };
};

/**
 * Ensures a single up-to-date PENDING Payment document exists for a given ticket & paymentType.
 */
export const upsertPendingPayment = async (params: {
  ticketId: string;
  paymentType: 'VISIT_FEE' | 'REPAIR_ESTIMATE' | 'TRANSPORT_FEE' | 'INVOICE' | 'OTHER';
  amount: number;
  description: string;
}): Promise<any> => {
  const existing = await Payment.findOne({
    ticketId: params.ticketId,
    paymentType: params.paymentType,
    status: 'PENDING',
  });

  if (existing) {
    existing.amount = params.amount;
    existing.description = params.description;
    await existing.save();
    return existing;
  }

  return Payment.create({
    ticketId: params.ticketId,
    paymentType: params.paymentType,
    amount: params.amount,
    description: params.description,
    status: 'PENDING',
  });
};

/**
 * Ensures Payment records exist for unpaid ticket obligations (e.g. approved repair
 * estimate or non-repairable transport fee) for both new and existing tickets.
 */
export const syncPendingTicketPayments = async (ticket: any): Promise<any[]> => {
  if (!ticket?.ticketId) return [];

  const existing = await Payment.find({ ticketId: ticket.ticketId }).sort({ createdAt: -1 });
  const hasType = (type: string, statuses: string[]) =>
    existing.some((p) => (p.paymentType || 'VISIT_FEE') === type && statuses.includes(p.status));

  let changed = false;

  const estimateAmt = Number(ticket.adminEstimateAmount || ticket.estimateAmount || 0);
  if (
    ticket.estimateStatus === 'approved' &&
    ticket.repairPaymentStatus !== 'paid' &&
    estimateAmt > 0 &&
    !hasType('REPAIR_ESTIMATE', ['PENDING', 'FAILED', 'CAPTURED'])
  ) {
    await upsertPendingPayment({
      ticketId: ticket.ticketId,
      paymentType: 'REPAIR_ESTIMATE',
      amount: estimateAmt,
      description: 'Approved Repair Estimate',
    });
    if (ticket.repairPaymentStatus !== 'pending') {
      ticket.repairPaymentStatus = 'pending';
      await ticket.save();
    }
    changed = true;
  }

  if (
    (ticket.status === 'non_repairable' || ticket.transportPaymentStatus === 'pending') &&
    ticket.transportPaymentStatus !== 'paid' &&
    !hasType('TRANSPORT_FEE', ['PENDING', 'FAILED', 'CAPTURED'])
  ) {
    const config = await getPaymentConfig();
    const transportAmt = calculateTransportFeeRupees(ticket.tvSize, config);
    await upsertPendingPayment({
      ticketId: ticket.ticketId,
      paymentType: 'TRANSPORT_FEE',
      amount: transportAmt,
      description: 'Pickup & Drop Transport Fee (incl. GST)',
    });
    if (ticket.transportPaymentStatus !== 'pending') {
      ticket.transportPaymentStatus = 'pending';
      await ticket.save();
    }
    changed = true;
  }

  return changed
    ? Payment.find({ ticketId: ticket.ticketId }).sort({ createdAt: -1 })
    : existing;
};

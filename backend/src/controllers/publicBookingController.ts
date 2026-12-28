import { Request, Response } from 'express';
import Ticket from '../models/Ticket';
import Customer from '../models/Customer';
import Payment from '../models/Payment';
import Notification from '../models/Notification';
import { escapeRegex } from '../utils/escapeRegex';
import {
  sendBookingReceived,
  sendBookingPaymentConfirm,
  sendTicketStatusUpdate,
  sendEstimateApproved,
  sendEstimateCancelled,
} from '../utils/sendSMS';
import { scheduleOutboundCall } from '../utils/outboundScheduler';
import {
  calculateVisitFeeRupees,
  createRazorpayOrder,
  getPaymentConfig,
  getRazorpayKeyId,
  isRazorpayConfigured,
  verifyCheckoutSignature,
} from '../utils/razorpay';
import {
  finalizeCapturedPayment,
  syncPendingTicketPayments,
  upsertPendingPayment,
} from '../utils/paymentFulfillment';

// Helper to generate a unique ticket ID
const generateTicketId = () => {
  return `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
};

// @desc    Get public payment configuration (visit fee, GST, public Razorpay key ID)
// @route   GET /api/v1/public/payment-config
// @access  Public
export const getPublicPaymentConfig = async (_req: Request, res: Response): Promise<void> => {
  try {
    const config = await getPaymentConfig();
    const payableVisitFee = calculateVisitFeeRupees(config);
    res.json({
      success: true,
      data: {
        keyId: getRazorpayKeyId(),
        visitFee: config.visitFee,
        taxPercent: config.taxPercent,
        includeGstInVisitFee: config.includeGstInVisitFee,
        payableVisitFee,
        transportFeeSmall: config.transportFeeSmall,
        transportFeeLarge: config.transportFeeLarge,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Create a booking and initiate Razorpay order
// @route   POST /api/v1/public/bookings
// @access  Public
export const createBooking = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      phone,
      email,
      serviceType,
      preferredDate,
      preferredTime,
      issueDescription,
      tvBrand,
      tvSize,
      tvType,
      modelNumber,
      address,
      area,
      city,
      pincode,
      isPickup,
    } = req.body;

    const paymentConfig = await getPaymentConfig();
    const visitFeeRupees = calculateVisitFeeRupees(paymentConfig);

    // Create a new Ticket with paymentStatus 'pending'
    const ticket = await Ticket.create({
      ticketId: generateTicketId(),
      customerName: name,
      customerPhone: phone,
      customerEmail: email,
      serviceType,
      preferredDate,
      preferredTime,
      issueDescription,
      tvBrand,
      tvSize,
      tvType,
      modelNumber,
      address,
      area,
      city,
      pincode,
      isPickup,
      status: 'tv_received',
      statusHistory: [{ status: 'tv_received', note: 'Ticket created.' }],
      paymentStatus: 'pending',
    });

    let razorpayOrder;
    try {
      razorpayOrder = await createRazorpayOrder({
        amountInRupees: visitFeeRupees,
        receipt: ticket.ticketId,
        notes: {
          ticketId: ticket.ticketId,
          paymentType: 'VISIT_FEE',
        },
      });
    } catch (err: any) {
      await Ticket.deleteOne({ _id: ticket._id });
      console.error('Razorpay order creation failed:', err?.error?.description || err.message);
      res.status(502).json({
        success: false,
        message: 'Unable to create Razorpay payment order right now. Please try again.',
      });
      return;
    }

    ticket.razorpayOrderId = razorpayOrder.orderId;
    await ticket.save();

    await Payment.create({
      ticketId: ticket.ticketId,
      paymentType: 'VISIT_FEE',
      description: 'Service Visit & Inspection Fee',
      amount: visitFeeRupees,
      status: 'PENDING',
      razorpayOrderId: razorpayOrder.orderId,
    });

    // Send SMS Notification via MSG91 Flow: repaircart-booking-received
    if (phone) {
      const itemDescription =
        [ticket.tvBrand, ticket.tvSize, ticket.serviceType].filter(Boolean).join(' ') || ticket.serviceType;
      try {
        await sendBookingReceived(phone, {
          name: name || 'Customer',
          ticket: ticket.ticketId,
          item: itemDescription,
        });
      } catch (err: any) {
        console.error(`Failed to send booking SMS to ${phone}:`, err.message);
      }

      // Schedule 10-minute automated AI support call to verify exact TV issue
      scheduleOutboundCall({
        ticketId: ticket.ticketId,
        phone,
        customerName: name || 'Customer',
        callType: 'ticket_raised_support',
        delayMinutes: 10,
        contextNote: issueDescription || itemDescription,
      }).catch((err: any) =>
        console.error(`[Booking] Failed to schedule 10m support call for ${ticket.ticketId}:`, err.message)
      );
    }

    res.status(201).json({
      success: true,
      razorpayOrderId: razorpayOrder.orderId,
      bookingId: ticket._id,
      ticketId: ticket.ticketId,
      amount: razorpayOrder.amountInPaise,
      amountInRupees: visitFeeRupees,
      keyId: getRazorpayKeyId(),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Verify Razorpay booking payment
// @route   POST /api/v1/public/bookings/verify-payment
// @access  Public
export const verifyPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      res.status(400).json({ success: false, message: 'Invalid payment signature' });
      return;
    }

    const ticket = await Ticket.findById(bookingId);
    if (!ticket) {
      res.status(404).json({ success: false, message: 'Booking not found' });
      return;
    }

    const result = await finalizeCapturedPayment({
      razorpayOrderId: razorpay_order_id || ticket.razorpayOrderId || '',
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!result) {
      const config = await getPaymentConfig();
      const fallbackAmount = calculateVisitFeeRupees(config);
      await Payment.create({
        ticketId: ticket.ticketId,
        paymentType: 'VISIT_FEE',
        description: 'Service Visit & Inspection Fee',
        amount: fallbackAmount,
        status: 'PENDING',
        razorpayOrderId: razorpay_order_id || ticket.razorpayOrderId,
      });
      await finalizeCapturedPayment({
        razorpayOrderId: razorpay_order_id || ticket.razorpayOrderId || '',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
      });
    }

    res.json({
      success: true,
      ticketId: ticket.ticketId,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Resend Booking Confirmation SMS
// @route   POST /api/v1/public/bookings/:ticketId/resend-confirmation
// @access  Public
export const resendConfirmationSMS = async (req: Request, res: Response): Promise<void> => {
  try {
    const { ticketId } = req.params;
    const ticket = await Ticket.findOne({ ticketId });
    if (!ticket) {
      res.status(404).json({ success: false, message: 'Booking ticket not found' });
      return;
    }

    if (!ticket.customerPhone) {
      res.status(400).json({ success: false, message: 'No phone number attached to this ticket' });
      return;
    }

    const sent = await sendBookingPaymentConfirm(ticket.customerPhone, {
      name: ticket.customerName || 'Customer',
      ticket: ticket.ticketId,
    });

    res.json({
      success: true,
      message: 'Confirmation SMS dispatched successfully to ' + ticket.customerPhone,
      sent,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Track a ticket (includes pending & paid payments)
// @route   GET /api/v1/public/track/:ticketId
// @access  Public
export const trackTicket = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawParam = String(req.params.ticketId || '').trim();
    const digitsOnly = rawParam.replace(/\D/g, '').slice(-10);

    let ticket = await Ticket.findOne({ ticketId: rawParam.toUpperCase() });
    if (!ticket && /^[6-9]\d{9}$/.test(digitsOnly)) {
      ticket = await Ticket.findOne({
        customerPhone: { $regex: new RegExp(`${escapeRegex(digitsOnly)}$`) },
      }).sort({ createdAt: -1 });

      if (!ticket) {
        const customer = await Customer.findOne({
          phone: { $regex: new RegExp(`${escapeRegex(digitsOnly)}$`) },
        }).lean();
        if (customer) {
          const conds: any[] = [{ customerPhone: customer.phone }];
          if (customer.email) conds.push({ customerEmail: customer.email });
          ticket = await Ticket.findOne({ $or: conds }).sort({ createdAt: -1 });
        }
      }
    }

    if (!ticket) {
      res.status(404).json({ message: 'Ticket not found' });
      return;
    }

    const payments = await syncPendingTicketPayments(ticket);
    const pendingPayments = payments
      .filter((p) => p.status === 'PENDING' || p.status === 'FAILED')
      .map((p) => ({
        id: p.id,
        ticketId: p.ticketId,
        amount: p.amount,
        paymentType: p.paymentType || 'VISIT_FEE',
        description: p.description || 'Service Payment',
        status: p.status,
      }));
    const paidPayments = payments
      .filter((p) => p.status === 'CAPTURED')
      .map((p) => ({
        id: p.id,
        amount: p.amount,
        paymentType: p.paymentType || 'VISIT_FEE',
        description: p.description || 'Service Payment',
        razorpayPaymentId: p.razorpayPaymentId,
        paidAt: p.paidAt || p.updatedAt,
      }));

    res.json({
      success: true,
      data: {
        ticketId: ticket.ticketId,
        status: ticket.status,
        serviceType: ticket.serviceType,
        statusHistory: ticket.statusHistory,
        adminEstimateAmount: ticket.adminEstimateAmount,
        adminEstimateBreakdown: ticket.adminEstimateBreakdown,
        estimateStatus: ticket.estimateStatus,
        paymentStatus: ticket.paymentStatus,
        repairPaymentStatus: ticket.repairPaymentStatus,
        transportPaymentStatus: ticket.transportPaymentStatus,
        finalPaidAmount: ticket.finalPaidAmount || 0,
        pendingPayments,
        paidPayments,
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Respond to an estimate
// @route   POST /api/v1/public/track/:ticketId/estimate-response
// @access  Public
export const respondToEstimate = async (req: Request, res: Response): Promise<void> => {
  try {
    const ticketId = String(req.params.ticketId || '').trim().toUpperCase();
    const { status } = req.body; // 'approved' or 'rejected'

    if (status !== 'approved' && status !== 'rejected') {
      res.status(400).json({ message: 'Invalid status' });
      return;
    }

    const ticket = await Ticket.findOne({ ticketId });

    if (!ticket) {
      res.status(404).json({ message: 'Ticket not found' });
      return;
    }

    if (ticket.estimateStatus !== 'sent_to_customer') {
      res.status(409).json({
        message:
          ticket.estimateStatus === 'approved' || ticket.estimateStatus === 'rejected'
            ? `Estimate has already been ${ticket.estimateStatus}`
            : 'No estimate is awaiting your response for this ticket',
      });
      return;
    }

    ticket.estimateStatus = status;

    if (status === 'approved') {
      ticket.status = 'work_started';
      ticket.statusHistory.push({ status: 'work_started', note: 'Customer approved estimate.' });
      const estimateAmount = Number(ticket.adminEstimateAmount || ticket.estimateAmount || 0);
      if (estimateAmount > 0 && ticket.repairPaymentStatus !== 'paid') {
        ticket.repairPaymentStatus = 'pending';
        await upsertPendingPayment({
          ticketId: ticket.ticketId,
          paymentType: 'REPAIR_ESTIMATE',
          amount: estimateAmount,
          description: 'Approved Repair Estimate',
        });
      }
    } else if (status === 'rejected') {
      ticket.status = 'cancelled';
      ticket.statusHistory.push({ status: 'cancelled', note: 'Customer rejected estimate.' });
    }

    await ticket.save();

    await Notification.create({
      title: `Estimate ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Customer ${ticket.customerName} has ${status} the estimate for ticket ${ticket.ticketId}.`,
      type: status === 'approved' ? 'SUCCESS' : 'WARNING',
      link: `/admin/tickets?action=message&ticketId=${ticket.ticketId}`,
    });

    if (ticket.customerPhone) {
      try {
        const smsData = { name: ticket.customerName, ticket: ticket.ticketId };
        const sent =
          status === 'approved'
            ? await sendEstimateApproved(ticket.customerPhone, smsData)
            : await sendEstimateCancelled(ticket.customerPhone, smsData);

        if (!sent) {
          await sendTicketStatusUpdate(ticket.customerPhone, {
            ...smsData,
            status: status === 'approved' ? 'Work Started' : 'Cancelled',
            note: status === 'approved' ? 'Estimate approved by customer.' : 'Estimate declined by customer.',
          });
        }
      } catch (err: any) {
        console.error(`Failed to send estimate response SMS to ${ticket.customerPhone}:`, err.message);
      }
    }

    res.json({
      success: true,
      message: 'Estimate response recorded successfully',
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Create a Razorpay order from public /track page for a ticket's pending payment
// @route   POST /api/v1/public/track/:ticketId/payment-order
// @access  Public
export const createPublicTrackPaymentOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const ticketId = String(req.params.ticketId || '').trim().toUpperCase();
    const { paymentId } = req.body || {};

    const ticket = await Ticket.findOne({ ticketId });
    if (!ticket) {
      res.status(404).json({ success: false, message: 'Ticket not found' });
      return;
    }

    const payments = await syncPendingTicketPayments(ticket);
    const unpaid = payments.filter((p) => p.status === 'PENDING' || p.status === 'FAILED');

    const targetPayment = paymentId
      ? unpaid.find((p) => p.id === String(paymentId) || p._id.toString() === String(paymentId))
      : unpaid.find((p) => p.paymentType !== 'VISIT_FEE') || unpaid[0];

    if (!targetPayment) {
      res.status(400).json({ success: false, message: 'No pending payment found for this ticket' });
      return;
    }

    let razorpayOrder;
    try {
      razorpayOrder = await createRazorpayOrder({
        amountInRupees: targetPayment.amount,
        receipt: `${ticket.ticketId}-${targetPayment._id.toString().slice(-6)}`,
        notes: {
          ticketId: ticket.ticketId,
          paymentId: targetPayment._id.toString(),
          paymentType: targetPayment.paymentType || 'VISIT_FEE',
        },
      });
    } catch (err: any) {
      console.error('Razorpay track order creation failed:', err?.error?.description || err.message);
      res.status(502).json({
        success: false,
        message: 'Unable to initiate Razorpay payment. Please try again.',
      });
      return;
    }

    targetPayment.razorpayOrderId = razorpayOrder.orderId;
    targetPayment.status = 'PENDING';
    targetPayment.failureReason = undefined;
    await targetPayment.save();

    if ((targetPayment.paymentType || 'VISIT_FEE') === 'VISIT_FEE') {
      ticket.razorpayOrderId = razorpayOrder.orderId;
      await ticket.save();
    }

    res.json({
      success: true,
      data: {
        razorpayOrderId: razorpayOrder.orderId,
        amount: razorpayOrder.amountInPaise,
        amountInRupees: targetPayment.amount,
        keyId: getRazorpayKeyId(),
        paymentId: targetPayment.id,
        description: targetPayment.description || `Payment for ${ticket.ticketId}`,
        isMock: razorpayOrder.isMock && !isRazorpayConfigured(),
        customer: {
          name: ticket.customerName || 'Customer',
          email: ticket.customerEmail || '',
          contact: ticket.customerPhone || '',
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Verify Razorpay payment initiated from public /track page
// @route   POST /api/v1/public/track/:ticketId/verify-payment
// @access  Public
export const verifyPublicTrackPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const ticketId = String(req.params.ticketId || '').trim().toUpperCase();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      res.status(400).json({ success: false, message: 'Invalid payment signature' });
      return;
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, ticketId });
    if (!payment) {
      res.status(404).json({ success: false, message: 'Payment order not found for this ticket' });
      return;
    }

    const result = await finalizeCapturedPayment({
      paymentId: payment._id.toString(),
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    res.json({
      success: true,
      data: {
        success: true,
        ticketId,
        paymentType: result?.payment?.paymentType || payment.paymentType,
        amount: result?.payment?.amount || payment.amount,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

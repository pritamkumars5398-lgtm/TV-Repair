import { Request, Response } from 'express';
import { escapeRegex } from '../utils/escapeRegex';
import Customer from '../models/Customer';
import Ticket from '../models/Ticket';
import Lead from '../models/Lead';
import Payment from '../models/Payment';
import {
  createRazorpayOrder,
  getPaymentConfig,
  getRazorpayKeyId,
  verifyCheckoutSignature,
} from '../utils/razorpay';
import {
  finalizeCapturedPayment,
  syncPendingTicketPayments,
} from '../utils/paymentFulfillment';

const buildCustomerTicketQuery = (customer: any) => {
  const conditions: any[] = [];
  const digits = String(customer.phone || '').replace(/\D/g, '').slice(-10);
  if (digits.length === 10) {
    conditions.push({ customerPhone: { $regex: new RegExp(`${escapeRegex(digits)}$`) } });
  } else if (customer.phone) {
    conditions.push({ customerPhone: customer.phone });
  }
  if (customer.email && String(customer.email).trim()) {
    conditions.push({ customerEmail: String(customer.email).trim() });
  }
  return conditions.length > 0 ? { $or: conditions } : { _id: null };
};

// @desc    Get all customers
// @route   GET /api/v1/customers
// @access  Private/Admin
export const getCustomers = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (req.query.search) {
      const searchRegex = new RegExp(escapeRegex(String(req.query.search)), 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }, { phone: searchRegex }];
    }

    const items = await Customer.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Customer.countDocuments(query);

    const formattedItems = items.map((item: any) => {
      const customer = item.toObject();
      return {
        ...customer,
        id: customer.id || customer._id,
        totalRepairs: 0,
        totalSpent: 0,
      };
    });

    res.json({
      items: formattedItems,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Get customer dashboard metrics
// @route   GET /api/v1/customer/dashboard
// @access  Private (Customer)
export const getCustomerDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ message: 'Customer not found' });
      return;
    }

    const tickets = await Ticket.find(buildCustomerTicketQuery(customer));
    await Promise.all(tickets.map((t) => syncPendingTicketPayments(t)));

    const ticketIds = tickets.map((t) => t.ticketId);
    const payments = ticketIds.length
      ? await Payment.find({ ticketId: { $in: ticketIds } })
      : [];

    const activeTickets = tickets.filter(
      (t) => t.status !== 'delivered' && t.status !== 'cancelled'
    ).length;
    const completedRepairs = tickets.filter((t) => t.status === 'delivered').length;
    const pendingPayments = payments.filter(
      (p) => p.status === 'PENDING' || p.status === 'FAILED'
    ).length;
    const totalSpent = payments
      .filter((p) => p.status === 'CAPTURED')
      .reduce((sum, p) => sum + p.amount, 0);

    res.json({
      success: true,
      data: {
        activeTickets,
        completedRepairs,
        pendingPayments,
        totalSpent,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Get customer tickets list
// @route   GET /api/v1/customer/tickets
// @access  Private (Customer)
export const getCustomerTickets = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ message: 'Customer not found' });
      return;
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query: any = buildCustomerTicketQuery(customer);
    if (req.query.status === 'active') {
      query.status = { $nin: ['delivered', 'cancelled'] };
    } else if (req.query.status) {
      query.status = req.query.status;
    }

    const items = await Ticket.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Ticket.countDocuments(query);

    res.json({
      success: true,
      data: {
        items,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Get single customer ticket detail
// @route   GET /api/v1/customer/tickets/:ticketId
// @access  Private (Customer)
export const getCustomerTicketDetail = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const ticketId = String(req.params.ticketId || '').trim().toUpperCase();
    const ticket = await Ticket.findOne({
      $and: [{ ticketId }, buildCustomerTicketQuery(customer)],
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: 'Repair ticket not found' });
      return;
    }

    const payments = await syncPendingTicketPayments(ticket);
    const ticketObj: any = ticket.toObject();
    const pendingTotal = payments
      .filter((p) => p.status === 'PENDING' || p.status === 'FAILED')
      .reduce((sum, p) => sum + p.amount, 0);

    res.json({
      success: true,
      data: {
        ...ticketObj,
        id: ticketObj.id || ticketObj._id,
        device:
          ticketObj.device ||
          [ticketObj.tvBrand, ticketObj.tvSize, ticketObj.tvType].filter(Boolean).join(' ') ||
          ticketObj.serviceType,
        repairNotes: ticketObj.repairNotes || ticketObj.notes,
        invoiceAmount:
          ticketObj.adminEstimateAmount ||
          ticketObj.estimateAmount ||
          (pendingTotal > 0 ? pendingTotal : undefined),
        pendingPaymentAmount: pendingTotal,
        payments,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Get all payments for logged-in customer
// @route   GET /api/v1/customer/payments
// @access  Private (Customer)
export const getCustomerPayments = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const tickets = await Ticket.find(buildCustomerTicketQuery(customer));
    await Promise.all(tickets.map((t) => syncPendingTicketPayments(t)));

    const ticketIds = tickets.map((t) => t.ticketId);
    const payments = ticketIds.length
      ? await Payment.find({ ticketId: { $in: ticketIds } }).sort({ createdAt: -1 })
      : [];

    res.json({
      success: true,
      data: payments,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Create a Razorpay order for a customer's pending payment
// @route   POST /api/v1/customer/payments/order
// @access  Private (Customer)
export const createCustomerPaymentOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const ticketId = String(req.body?.ticketId || '').trim().toUpperCase();
    const paymentId = req.body?.paymentId ? String(req.body.paymentId) : undefined;

    if (!ticketId) {
      res.status(400).json({ success: false, message: 'ticketId is required' });
      return;
    }

    const ticket = await Ticket.findOne({
      $and: [{ ticketId }, buildCustomerTicketQuery(customer)],
    });
    if (!ticket) {
      res.status(404).json({ success: false, message: 'Ticket not found for this account' });
      return;
    }

    const payments = await syncPendingTicketPayments(ticket);
    const unpaid = payments.filter((p) => p.status === 'PENDING' || p.status === 'FAILED');

    const targetPayment = paymentId
      ? unpaid.find((p) => p.id === paymentId || p._id.toString() === paymentId)
      : unpaid.find((p) => p.paymentType !== 'VISIT_FEE') || unpaid[0];

    if (!targetPayment) {
      res.status(400).json({ success: false, message: 'No pending payment due for this ticket' });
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
      console.error('Razorpay customer portal order error:', err?.error?.description || err.message);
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
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Verify Razorpay payment from customer portal
// @route   POST /api/v1/customer/payments/verify
// @access  Private (Customer)
export const verifyCustomerPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      res.status(400).json({ success: false, message: 'Invalid payment signature' });
      return;
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      res.status(404).json({ success: false, message: 'Payment order not found' });
      return;
    }

    // Confirm the ticket belongs to the logged-in customer
    const ownedTicket = await Ticket.findOne({
      $and: [{ ticketId: payment.ticketId }, buildCustomerTicketQuery(customer)],
    });
    if (!ownedTicket) {
      res.status(403).json({ success: false, message: 'Not authorized for this payment' });
      return;
    }

    await finalizeCapturedPayment({
      paymentId: payment._id.toString(),
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    res.json({
      success: true,
      data: { success: true },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Get customer invoices derived from ticket payments
// @route   GET /api/v1/customer/invoices
// @access  Private (Customer)
export const getCustomerInvoices = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const [tickets, config] = await Promise.all([
      Ticket.find(buildCustomerTicketQuery(customer)),
      getPaymentConfig(),
    ]);
    const ticketIds = tickets.map((t) => t.ticketId);
    const payments = ticketIds.length
      ? await Payment.find({
          ticketId: { $in: ticketIds },
          status: { $in: ['CAPTURED', 'PENDING'] },
        }).sort({ createdAt: -1 })
      : [];

    const taxRate = (config.taxPercent || 18) / 100;
    const invoices = payments.map((p, index) => {
      const total = p.amount;
      const baseAmount = Math.round((total / (1 + taxRate)) * 100) / 100;
      const tax = Math.round((total - baseAmount) * 100) / 100;
      return {
        id: p.id,
        invoiceNumber: `INV-${p.ticketId.replace('TKT-', '')}-${String(payments.length - index).padStart(2, '0')}`,
        ticketId: p.ticketId,
        amount: baseAmount,
        tax,
        total,
        status: p.status === 'CAPTURED' ? 'PAID' : 'SENT',
        createdAt: p.paidAt || p.createdAt,
      };
    });

    res.json({
      success: true,
      data: invoices,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Get customer profile
// @route   GET /api/v1/customer/profile
// @access  Private (Customer)
export const getCustomerProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id).select('-password');
    if (!customer) {
      res.status(404).json({ message: 'Customer not found' });
      return;
    }
    res.json({
      success: true,
      data: customer,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Update customer profile
// @route   PUT /api/v1/customer/profile
// @access  Private (Customer)
export const updateCustomerProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ message: 'Customer not found' });
      return;
    }

    if (req.body.name !== undefined) customer.name = req.body.name;
    if (req.body.email !== undefined) customer.email = req.body.email;
    if (req.body.phone !== undefined) customer.phone = req.body.phone;
    if (req.body.address !== undefined) customer.address = req.body.address;
    if (req.body.city !== undefined) customer.city = req.body.city;
    if (req.body.state !== undefined) customer.state = req.body.state;
    if (req.body.pincode !== undefined) customer.pincode = req.body.pincode;

    const updated = await customer.save();

    res.json({
      success: true,
      data: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        address: updated.address,
        city: updated.city,
        state: updated.state,
        pincode: updated.pincode,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Create customer support query
// @route   POST /api/v1/customer/queries
// @access  Private (Customer)
export const createCustomerQuery = async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findById((req as any).user._id);
    if (!customer) {
      res.status(404).json({ message: 'Customer not found' });
      return;
    }

    const { subject, message } = req.body;

    const queryLead = await Lead.create({
      name: customer.name || 'Unknown',
      phone: customer.phone || 'Unknown',
      email: customer.email || '',
      source: 'CUSTOMER_PORTAL',
      serviceType: 'Support Enquiry',
      message: `Subject: ${subject}\n\n${message}`,
      status: 'NEW',
    });

    res.status(201).json({
      success: true,
      data: queryLead,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

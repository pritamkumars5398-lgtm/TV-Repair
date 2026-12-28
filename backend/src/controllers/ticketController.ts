import { Request, Response } from 'express';
import { escapeRegex } from '../utils/escapeRegex';
import Ticket from '../models/Ticket';
import { notifyCustomerStatusChange } from '../utils/sendNotification';
import { scheduleOutboundCall } from '../utils/outboundScheduler';
import { uploadToCloudinary } from '../utils/cloudinary';
import { calculateTransportFeeRupees, getPaymentConfig } from '../utils/razorpay';
import { upsertPendingPayment } from '../utils/paymentFulfillment';
import Payment from '../models/Payment';

const STATUS_LABELS: Record<string, string> = {
  tv_received: 'TV Received / Pickup',
  diagnosis_completed: 'Diagnosis & Estimate',
  hold_for_approval: 'Hold for Approval',
  hold_for_part_availability: 'Hold for Part Availability',
  parts_ordered: 'Spare Parts Ordered',
  repair_in_progress: 'Repair In Progress',
  quality_check: 'Under Testing',
  non_repairable: 'Non-Repairable',
  transport_payment_received: 'Transport Payment Received',
  payment_received: 'Payment Received',
  ready_for_delivery: 'Ready for Delivery',
  delivered: 'Delivered (Case Closed)',
};

// @desc    Get all tickets
// @route   GET /api/v1/tickets
// @access  Private/Admin
export const getTickets = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const query: any = {};
    
    if (req.query.status) {
      query.status = req.query.status;
    }
    
    if (req.query.search) {
      const searchRegex = new RegExp(escapeRegex(String(req.query.search)), 'i');
      query.$or = [
        { ticketId: searchRegex },
        { customerName: searchRegex },
        { customerPhone: searchRegex },
      ];
    }

    const items = await Ticket.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);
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

// @desc    Update ticket
// @route   PUT /api/v1/tickets/:id
// @access  Private/Admin
export const updateTicket = async (req: Request, res: Response): Promise<void> => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (ticket) {
      let statusChanged = false;
      let newStatus = '';
      
      if (req.body.status && req.body.status !== ticket.status) {
        statusChanged = true;
        newStatus = req.body.status;
        req.body.$push = {
          statusHistory: {
            status: req.body.status,
            note: req.body.notes || 'Status updated via admin panel.',
          },
        };
        if (newStatus === 'delivered') {
          req.body.deliveredAt = new Date();
        }
        if (newStatus === 'non_repairable' && ticket.transportPaymentStatus === 'not_applicable') {
          req.body.transportPaymentStatus = 'pending';
        }
        if (newStatus === 'transport_payment_received') {
          req.body.transportPaymentStatus = 'paid';
        }
        if (newStatus === 'payment_received') {
          req.body.repairPaymentStatus = 'paid';
          req.body.paymentStatus = 'paid';
        }
      }

      const updatedTicket = await Ticket.findByIdAndUpdate(req.params.id, req.body, {
        returnDocument: 'after',
        runValidators: true,
      });

      if (statusChanged && updatedTicket) {
        if (newStatus === 'non_repairable' && updatedTicket.transportPaymentStatus === 'pending') {
          const config = await getPaymentConfig();
          const transportFee = calculateTransportFeeRupees(updatedTicket.tvSize, config);
          await upsertPendingPayment({
            ticketId: updatedTicket.ticketId,
            paymentType: 'TRANSPORT_FEE',
            amount: transportFee,
            description: 'Pickup & Drop Transport Fee (incl. GST)',
          });
        }
        if (newStatus === 'transport_payment_received') {
          await Payment.updateMany(
            { ticketId: updatedTicket.ticketId, paymentType: 'TRANSPORT_FEE', status: { $in: ['PENDING', 'FAILED'] } },
            { $set: { status: 'CAPTURED', paidAt: new Date() } }
          );
        }
        if (newStatus === 'payment_received') {
          await Payment.updateMany(
            {
              ticketId: updatedTicket.ticketId,
              paymentType: { $in: ['REPAIR_ESTIMATE', 'INVOICE', 'OTHER'] },
              status: { $in: ['PENDING', 'FAILED'] },
            },
            { $set: { status: 'CAPTURED', paidAt: new Date() } }
          );
        }
      }

      // Stage-by-stage WhatsApp + SMS + Email fallback notification
      if (statusChanged && updatedTicket) {
        const statusLabel = STATUS_LABELS[newStatus] || newStatus;
        const note = req.body.notes || 'Status updated.';
        await notifyCustomerStatusChange(updatedTicket, statusLabel, note);

        // Schedule 48-hour post-delivery AI feedback call automatically
        if (newStatus === 'delivered' && updatedTicket.customerPhone) {
          scheduleOutboundCall({
            ticketId: updatedTicket.ticketId,
            phone: updatedTicket.customerPhone,
            customerName: updatedTicket.customerName,
            callType: 'post_delivery_feedback',
            delayMinutes: 48 * 60,
            contextNote: `Service: ${updatedTicket.serviceType || 'LED TV Repair'}`,
          }).catch((err: any) =>
            console.error(`[Ticket] Failed to schedule 48h feedback call for ${updatedTicket.ticketId}:`, err.message)
          );
        }
      }

      res.json({
        success: true,
        data: updatedTicket,
      });
    } else {
      res.status(404).json({ success: false, message: 'Ticket not found' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Upload pickup or delivery photo/video to a ticket
// @route   POST /api/v1/tickets/:id/media
// @access  Private/Admin
export const uploadTicketMedia = async (req: Request, res: Response): Promise<void> => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      res.status(404).json({ success: false, message: 'Ticket not found' });
      return;
    }

    const file = (req as any).file as Express.Multer.File | undefined;
    const category = req.body?.category === 'delivery' ? 'delivery' : 'pickup';
    if (!file) {
      res.status(400).json({ success: false, message: 'No media file provided' });
      return;
    }

    const folder = `repaircart/tickets/${ticket.ticketId}/${category}`;
    const url = await uploadToCloudinary(file.buffer, folder);
    const mediaType: 'image' | 'video' = file.mimetype?.startsWith('video/') ? 'video' : 'image';

    const entry = { url, type: mediaType, uploadedAt: new Date() };
    const field = category === 'delivery' ? 'deliveryMedia' : 'pickupMedia';

    const updatedTicket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { $push: { [field]: entry } },
      { returnDocument: 'after' }
    );

    res.json({ success: true, data: updatedTicket, media: entry });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Media upload failed' });
  }
};

// @desc    Delete a pickup or delivery media item from a ticket
// @route   DELETE /api/v1/tickets/:id/media
// @access  Private/Admin
export const deleteTicketMedia = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, url } = req.body || {};
    const field = category === 'delivery' ? 'deliveryMedia' : 'pickupMedia';
    const updatedTicket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { $pull: { [field]: { url } } },
      { returnDocument: 'after' }
    );
    if (!updatedTicket) {
      res.status(404).json({ success: false, message: 'Ticket not found' });
      return;
    }
    res.json({ success: true, data: updatedTicket });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to delete media' });
  }
};

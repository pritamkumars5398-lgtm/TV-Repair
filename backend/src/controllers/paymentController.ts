import { Request, Response } from 'express';
import Payment from '../models/Payment';
import { verifyWebhookSignature } from '../utils/razorpay';
import { finalizeCapturedPayment } from '../utils/paymentFulfillment';

// @desc    Get all payments
// @route   GET /api/v1/payments
// @access  Private/Admin
export const getPayments = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.paymentType) {
      query.paymentType = req.query.paymentType;
    }

    const [items, total, statusCountsAgg] = await Promise.all([
      Payment.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Payment.countDocuments(query),
      Payment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    const summary = {
      PENDING: 0,
      CAPTURED: 0,
      FAILED: 0,
      REFUNDED: 0,
      capturedRevenue: 0,
    };
    for (const row of statusCountsAgg) {
      if (row._id in summary) {
        (summary as any)[row._id] = row.count;
      }
      if (row._id === 'CAPTURED') {
        summary.capturedRevenue = row.amount;
      }
    }

    res.json({
      success: true,
      data: {
        items,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        summary,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

// @desc    Handle Razorpay webhooks
// @route   POST /api/v1/payments/webhook
// @access  Public (Razorpay signature verified)
export const handleRazorpayWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody: Buffer | string = (req as any).rawBody || JSON.stringify(req.body);

    if (!verifyWebhookSignature(rawBody, signature)) {
      res.status(400).json({ success: false, message: 'Invalid Razorpay webhook signature' });
      return;
    }

    const event = req.body?.event as string;
    const paymentEntity = req.body?.payload?.payment?.entity;
    const orderEntity = req.body?.payload?.order?.entity;
    const refundEntity = req.body?.payload?.refund?.entity;

    if (event === 'payment.captured' || event === 'order.paid') {
      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id;
      const method = paymentEntity?.method;

      if (orderId) {
        await finalizeCapturedPayment({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          method,
        });
      }
    } else if (event === 'payment.failed') {
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;
      const reason =
        paymentEntity?.error_description ||
        paymentEntity?.error_reason ||
        'Payment failed on Razorpay';

      if (orderId) {
        await Payment.findOneAndUpdate(
          { razorpayOrderId: orderId, status: 'PENDING' },
          {
            $set: {
              status: 'FAILED',
              ...(paymentId ? { razorpayPaymentId: paymentId } : {}),
              failureReason: reason,
            },
          }
        );
      }
    } else if (event === 'refund.processed') {
      const paymentId = refundEntity?.payment_id || paymentEntity?.id;
      if (paymentId) {
        await Payment.findOneAndUpdate(
          { razorpayPaymentId: paymentId },
          { $set: { status: 'REFUNDED' } }
        );
      }
    }

    res.json({ success: true, received: true });
  } catch (error: any) {
    console.error('[Razorpay Webhook] Error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Webhook error' });
  }
};

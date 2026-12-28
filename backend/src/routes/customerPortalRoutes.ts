import express from 'express';
import {
  getCustomerDashboard,
  getCustomerTickets,
  getCustomerTicketDetail,
  getCustomerPayments,
  createCustomerPaymentOrder,
  verifyCustomerPayment,
  getCustomerInvoices,
  getCustomerProfile,
  updateCustomerProfile,
  createCustomerQuery,
} from '../controllers/customerController';
import { protectCustomer } from '../middlewares/authMiddleware';

const router = express.Router();

router.get('/dashboard', protectCustomer, getCustomerDashboard);
router.get('/tickets', protectCustomer, getCustomerTickets);
router.get('/tickets/:ticketId', protectCustomer, getCustomerTicketDetail);

router.get('/payments', protectCustomer, getCustomerPayments);
router.post('/payments/order', protectCustomer, createCustomerPaymentOrder);
router.post('/payments/verify', protectCustomer, verifyCustomerPayment);
router.get('/invoices', protectCustomer, getCustomerInvoices);

router.route('/profile')
  .get(protectCustomer, getCustomerProfile)
  .put(protectCustomer, updateCustomerProfile);

router.post('/queries', protectCustomer, createCustomerQuery);

export default router;

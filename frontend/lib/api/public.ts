import { apiClient } from './axios';
import type {
  ApiResponse,
  BookingFormData,
  BookingResponse,
  BookingVerifyResponse,
  ContactFormData,
  PublicPaymentConfig,
  TrackTicketResponse,
} from '@/types';

export const publicApi = {
  getProducts: () =>
    apiClient.get('/products').then((r) => r.data),

  getPaymentConfig: () =>
    apiClient.get<ApiResponse<PublicPaymentConfig>>('/public/payment-config').then((r) => r.data),

  submitLead: (data: ContactFormData) =>
    apiClient.post<ApiResponse<{ leadId: string }>>('/public/leads', data).then((r) => r.data),

  submitInquiry: (data: ContactFormData & { productInterest: string }) =>
    apiClient.post<ApiResponse<{ inquiryId: string }>>('/public/inquiries', data).then((r) => r.data),

  createBooking: (data: BookingFormData) =>
    apiClient.post<BookingResponse>('/public/bookings', data).then((r) => r.data),

  verifyPayment: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    bookingId: string;
  }) =>
    apiClient
      .post<BookingVerifyResponse>('/public/bookings/verify-payment', payload)
      .then((r) => r.data),

  trackTicket: (ticketId: string) =>
    apiClient
      .get<ApiResponse<TrackTicketResponse>>(`/public/track/${ticketId}`)
      .then((r) => r.data),

  createTrackPaymentOrder: (ticketId: string, paymentId?: string) =>
    apiClient
      .post<
        ApiResponse<{
          razorpayOrderId: string;
          amount: number;
          amountInRupees: number;
          keyId: string;
          paymentId: string;
          description: string;
          customer: { name: string; email: string; contact: string };
        }>
      >(`/public/track/${ticketId}/payment-order`, { paymentId })
      .then((r) => r.data),

  verifyTrackPayment: (
    ticketId: string,
    payload: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ) =>
    apiClient
      .post<ApiResponse<{ success: boolean; ticketId: string }>>(`/public/track/${ticketId}/verify-payment`, payload)
      .then((r) => r.data),
      
  respondToEstimate: (ticketId: string, status: 'approved' | 'rejected') =>
    apiClient
      .post<ApiResponse<any>>(`/public/track/${ticketId}/estimate-response`, { status })
      .then((r) => r.data),

  resendBookingConfirmation: (ticketId: string) =>
    apiClient
      .post<ApiResponse<any>>(`/public/bookings/${ticketId}/resend-confirmation`)
      .then((r) => r.data),

  submitRating: (data: { ticketId: string; rating: number; comment?: string }) =>
    apiClient.post<ApiResponse<{ ratingId: string }>>('/public/ratings', data).then((r) => r.data),

  // Blogs
  getBlogs: () =>
    apiClient.get<any[]>('/blogs').then((r) => r.data),

  getBlogBySlug: (slug: string) =>
    apiClient.get<any>(`/blogs/slug/${slug}`).then((r) => r.data),

  // Feedbacks
  submitFeedback: (data: { name: string; email?: string; rating: number; message: string }) =>
    apiClient.post<ApiResponse<any>>('/feedbacks', data).then((r) => r.data),

  // Customer Auth
  sendCustomerAuthOTP: (data: { phone: string; name?: string; email?: string }) =>
    apiClient.post<any>('/customer-auth/send-auth-otp', data).then((r) => r.data),

  verifyCustomerAuthOTP: (data: { phone: string; otp: string }) =>
    apiClient.post<any>('/customer-auth/verify-auth-otp', data).then((r) => r.data),

  getCustomerProfile: () =>
    apiClient.get<any>('/customer-auth/profile').then((r) => r.data),
};

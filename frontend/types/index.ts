export type UserRole = 'customer' | 'technician' | 'manager' | 'admin';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export type ServiceType =
  | 'TV_REPAIR'
  | 'SPEAKER_REPAIR'
  | 'HOME_VISIT'
  | 'SPEAKER_INSTALL'
  | 'HOME_THEATER';

export type LeadSource =
  | 'WEBSITE'
  | 'WHATSAPP'
  | 'CHATBOT'
  | 'PHONE_CALL'
  | 'FACEBOOK'
  | 'GOOGLE'
  | 'REFERRAL';

export type TicketStatus =
  | 'tv_received'
  | 'diagnosis_completed'
  | 'hold_for_approval'
  | 'hold_for_part_availability'
  | 'parts_ordered'
  | 'repair_in_progress'
  | 'quality_check'
  | 'non_repairable'
  | 'transport_payment_received'
  | 'payment_received'
  | 'ready_for_delivery'
  | 'delivered';

export interface TicketMediaItem {
  url: string;
  type: 'image' | 'video';
  uploadedAt?: string;
}

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'INSPECTION_SCHEDULED'
  | 'TV_RECEIVED'
  | 'REPAIR_IN_PROGRESS'
  | 'QUALITY_CHECK'
  | 'READY'
  | 'DELIVERED'
  | 'CLOSED';

export type PaymentStatus = 'PENDING' | 'CAPTURED' | 'FAILED' | 'REFUNDED';
export type PaymentType = 'VISIT_FEE' | 'REPAIR_ESTIMATE' | 'TRANSPORT_FEE' | 'INVOICE' | 'OTHER';

export interface Ticket {
  id: string;
  ticketId: string;
  serviceType: ServiceType;
  status: TicketStatus;
  device: string;
  customerName: string;
  customerPhone: string;
  address: string;
  scheduledAt: string;
  preferredDate?: string;
  preferredTime?: string;
  createdAt: string;
  technicianName?: string;
  technicianPhone?: string;
  issueDescription?: string;
  repairNotes?: string;
  estimateAmount?: number;
  estimateBreakdown?: string;
  techAssessmentAmount?: number;
  techAssessmentBreakdown?: string;
  adminEstimateAmount?: number;
  adminEstimateBreakdown?: string;
  estimateStatus?: string;
  invoiceAmount?: number;
  paymentStatus?: string;
  repairPaymentStatus?: 'not_applicable' | 'pending' | 'paid';
  finalPaidAmount?: number;
  pendingPaymentAmount?: number;
  payments?: Payment[];
  pickupBy?: string;
  deliveredBy?: string;
  nonRepairableReason?: string;
  pickupMedia?: TicketMediaItem[];
  deliveryMedia?: TicketMediaItem[];
  transportPaymentStatus?: 'not_applicable' | 'pending' | 'paid';
  feedbackCallStatus?: string;
  supportCallStatus?: string;
}

export interface StatusHistoryEntry {
  status: TicketStatus;
  note?: string;
  createdAt: string;
}

export interface PublicTicketPendingPayment {
  id: string;
  ticketId: string;
  amount: number;
  paymentType: PaymentType;
  description: string;
  status: PaymentStatus;
}

export interface PublicTicketPaidPayment {
  id: string;
  amount: number;
  paymentType: PaymentType;
  description: string;
  razorpayPaymentId?: string;
  paidAt?: string;
}

export interface TrackTicketResponse {
  ticketId: string;
  serviceType: string;
  status: TicketStatus;
  statusHistory: StatusHistoryEntry[];
  adminEstimateAmount?: number;
  adminEstimateBreakdown?: string;
  estimateStatus?: string;
  paymentStatus?: string;
  repairPaymentStatus?: 'not_applicable' | 'pending' | 'paid';
  transportPaymentStatus?: 'not_applicable' | 'pending' | 'paid';
  finalPaidAmount?: number;
  pendingPayments?: PublicTicketPendingPayment[];
  paidPayments?: PublicTicketPaidPayment[];
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  source: LeadSource;
  status: LeadStatus;
  serviceType?: ServiceType;
  message?: string;
  assignedTo?: string;
  assignedToName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BookingFormData {
  name: string;
  phone: string;
  email: string;
  serviceType: ServiceType;
  preferredDate: string;
  preferredTime: string;
  issueDescription: string;
  tvBrand?: string;
  tvSize?: string;
  tvType?: string;
  modelNumber?: string;
  photos: File[];
  address: string;
  area: string;
  city: string;
  pincode: string;
  isPickup: boolean;
}

export interface ContactFormData {
  name: string;
  phone: string;
  email?: string;
  serviceType: string;
  message: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  specifications: string[];
  priceRange: string;
  imageUrl?: string;
}

export interface Testimonial {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  serviceType: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BookingResponse {
  success?: boolean;
  razorpayOrderId: string;
  bookingId: string;
  ticketId?: string;
  amount: number;
  amountInRupees?: number;
  keyId?: string;
}

export interface PublicPaymentConfig {
  keyId: string;
  visitFee: number;
  taxPercent: number;
  includeGstInVisitFee: boolean;
  payableVisitFee: number;
  transportFeeSmall: number;
  transportFeeLarge: number;
}

export interface BookingVerifyResponse {
  ticketId: string;
  success: boolean;
}

// Auth
export interface LoginPayload {
  phone: string;
  otp: string;
  role?: UserRole;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface OtpResponse {
  success: boolean;
  message: string;
}

// Customer Portal
export interface CustomerDashboardStats {
  activeTickets: number;
  completedRepairs: number;
  pendingPayments: number;
  totalSpent: number;
}

export interface Payment {
  id: string;
  ticketId: string;
  amount: number;
  paymentType?: PaymentType;
  description?: string;
  status: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paidAt?: string;
  failureReason?: string;
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  ticketId: string;
  amount: number;
  tax: number;
  total: number;
  status: 'DRAFT' | 'SENT' | 'PAID';
  createdAt: string;
  pdfUrl?: string;
}

export interface Query {
  id: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  replies: QueryReply[];
  createdAt: string;
}

export interface QueryReply {
  id: string;
  message: string;
  isStaff: boolean;
  createdAt: string;
}

// Admin
export interface AdminDashboardStats {
  newLeadsToday: number;
  activeTickets: number;
  techniciansOnField: number;
  revenueThisMonth: number;
  pendingPayments: number;
  completedJobsToday: number;
  weekly: { day: string; leads: number; completed: number }[];
  serviceBreakdown: { name: string; count: number; percentage: number }[];
}

export interface TechnicianReportRow {
  id: string;
  name: string;
  specialization: string;
  isActive: boolean;
  assigned: number;
  completed: number;
  cancelled: number;
  inProgress: number;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
}

export interface LeadSourceDataPoint {
  source: string;
  count: number;
}

export interface Technician {
  id: string;
  name: string;
  phone: string;
  email?: string;
  specialization: string;
  photo?: string;
  isActive: boolean;
  jobsCompleted: number;
  activeJobs?: number;
  rating?: number;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  totalRepairs: number;
  totalSpent: number;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  sku: string;
  quantity: number;
  reorderLevel: number;
  unitPrice: number;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  updatedAt: string;
}

// Technician
export interface TechnicianDashboardStats {
  todayJobs: number;
  pendingJobs: number;
  completedToday: number;
  rating: number;
}

export interface Job {
  id: string;
  ticketId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  serviceType: ServiceType;
  status: TicketStatus;
  scheduledAt: string;
  issueDescription?: string;
  repairNotes?: string;
  estimateAmount?: number;
  photos?: string[];
}

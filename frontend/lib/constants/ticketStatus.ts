import type { TicketStatus } from '@/types';

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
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
  delivered: 'Delivered',
};

export const TICKET_STATUS_COLORS: Record<TicketStatus, string> = {
  tv_received: 'bg-blue-50 text-blue-700 border border-blue-200',
  diagnosis_completed: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
  hold_for_approval: 'bg-amber-50 text-amber-800 border border-amber-200',
  hold_for_part_availability: 'bg-orange-50 text-orange-800 border border-orange-200',
  parts_ordered: 'bg-orange-50 text-orange-700 border border-orange-200',
  repair_in_progress: 'bg-yellow-50 text-yellow-800 border border-yellow-200',
  quality_check: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  non_repairable: 'bg-rose-50 text-rose-700 border border-rose-200',
  transport_payment_received: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  payment_received: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  ready_for_delivery: 'bg-teal-50 text-teal-700 border border-teal-200',
  delivered: 'bg-green-50 text-green-700 border border-green-200',
};

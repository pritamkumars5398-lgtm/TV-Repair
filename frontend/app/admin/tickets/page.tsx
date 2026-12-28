'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Loader2, ChevronLeft, ChevronRight, ChevronDown, Ticket as TicketIcon, MessageSquare, FileText, Camera, Upload, Trash2, IndianRupee } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminApi } from '@/lib/api/admin';
import { TICKET_STATUS_LABELS, TICKET_STATUS_COLORS } from '@/lib/constants/ticketStatus';
import type { Ticket, TicketStatus } from '@/types';

const STATUS_LABELS = TICKET_STATUS_LABELS;
const STATUS_COLORS = TICKET_STATUS_COLORS;
const ALL_STATUSES = Object.keys(STATUS_LABELS) as TicketStatus[];

const SERVICE_LABELS: Record<string, string> = {
  TV_REPAIR: 'TV Repair', SPEAKER_REPAIR: 'Speaker', HOME_VISIT: 'Home Visit',
  SPEAKER_INSTALL: 'Speaker Install', HOME_THEATER: 'Home Theater',
};

export default function AdminTicketsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  
  // Estimate Modal State
  const [selectedTicketForEstimate, setSelectedTicketForEstimate] = useState<Ticket | null>(null);
  const [adminEstimateAmount, setAdminEstimateAmount] = useState('');
  const [adminEstimateBreakdown, setAdminEstimateBreakdown] = useState('');

  // Message Modal State
  const [selectedTicketForMessage, setSelectedTicketForMessage] = useState<Ticket | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [expectedDate, setExpectedDate] = useState('');

  // Payment Request Modal State
  const [selectedTicketForPayment, setSelectedTicketForPayment] = useState<Ticket | null>(null);
  const [paymentRequestAmount, setPaymentRequestAmount] = useState('');
  const [paymentRequestType, setPaymentRequestType] = useState<'REPAIR_ESTIMATE' | 'TRANSPORT_FEE' | 'INVOICE' | 'OTHER'>('REPAIR_ESTIMATE');
  const [paymentRequestDesc, setPaymentRequestDesc] = useState('Repair Payment');

  // Details & Notes Modal State
  const [selectedTicketForDetails, setSelectedTicketForDetails] = useState<Ticket | null>(null);
  const [pickupByInput, setPickupByInput] = useState('');
  const [deliveredByInput, setDeliveredByInput] = useState('');
  const [nonRepairableReasonInput, setNonRepairableReasonInput] = useState('');
  const [uploadingCategory, setUploadingCategory] = useState<'pickup' | 'delivery' | null>(null);

  useEffect(() => {
    if (selectedTicketForDetails) {
      setPickupByInput(selectedTicketForDetails.pickupBy || '');
      setDeliveredByInput(selectedTicketForDetails.deliveredBy || '');
      setNonRepairableReasonInput(selectedTicketForDetails.nonRepairableReason || '');
    }
  }, [selectedTicketForDetails]);

  const saveLogisticsMutation = useMutation({
    mutationFn: () =>
      adminApi.updateTicket(selectedTicketForDetails!.id, {
        pickupBy: pickupByInput,
        deliveredBy: deliveredByInput,
        nonRepairableReason: nonRepairableReasonInput,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin-tickets'] });
      if (res?.data) setSelectedTicketForDetails(res.data);
      toast.success('Pickup & Delivery details saved');
    },
    onError: () => toast.error('Failed to save details'),
  });

  const handleMediaUpload = async (category: 'pickup' | 'delivery', file?: File | null) => {
    if (!file || !selectedTicketForDetails) return;
    setUploadingCategory(category);
    try {
      const res = await adminApi.uploadTicketMedia(selectedTicketForDetails.id, category, file);
      if (res?.data) setSelectedTicketForDetails(res.data);
      qc.invalidateQueries({ queryKey: ['admin-tickets'] });
      toast.success(`${category === 'pickup' ? 'Pickup' : 'Delivery'} media uploaded`);
    } catch {
      toast.error('Media upload failed');
    } finally {
      setUploadingCategory(null);
    }
  };

  const handleMediaDelete = async (category: 'pickup' | 'delivery', url: string) => {
    if (!selectedTicketForDetails) return;
    try {
      const res = await adminApi.deleteTicketMedia(selectedTicketForDetails.id, category, url);
      if (res?.data) setSelectedTicketForDetails(res.data);
      qc.invalidateQueries({ queryKey: ['admin-tickets'] });
      toast.success('Media removed');
    } catch {
      toast.error('Failed to remove media');
    }
  };

  const searchParams = useSearchParams();
  const router = useRouter();

  // Global header search links here as /admin/tickets?search=<ticketId>
  const searchFromUrl = searchParams.get('search');
  useEffect(() => {
    if (searchFromUrl) {
      setSearch(searchFromUrl);
      setPage(1);
    }
  }, [searchFromUrl]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-tickets', search, statusFilter, page],
    queryFn: () => adminApi.getTickets({ search: search || undefined, status: statusFilter || undefined, page, limit: 20 }),
  });

  const { data: techData } = useQuery({
    queryKey: ['admin-technicians'],
    queryFn: () => adminApi.getTechnicians({ limit: 100 }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminApi.updateTicket(id, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-tickets'] }); toast.success('Status updated'); },
    onError: () => toast.error('Update failed'),
  });

  const assignMutation = useMutation({
    mutationFn: ({ ticketId, technicianId }: { ticketId: string; technicianId: string }) => adminApi.assignTechnicianToTicket(ticketId, technicianId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-tickets'] }); toast.success('Technician assigned successfully'); },
    onError: () => toast.error('Failed to assign technician'),
  });

  const sendEstimateMutation = useMutation({
    mutationFn: () => adminApi.sendEstimateToCustomer(selectedTicketForEstimate!.ticketId, { amount: parseFloat(adminEstimateAmount), breakdown: adminEstimateBreakdown }),
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ['admin-tickets'] }); 
      toast.success('Estimate sent to customer!');
      setSelectedTicketForEstimate(null);
    },
    onError: () => toast.error('Failed to send estimate'),
  });

  const sendMessageMutation = useMutation({
    mutationFn: () => adminApi.sendMessageToCustomer(selectedTicketForMessage!.ticketId, { message: customMessage, date: expectedDate }),
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ['admin-tickets'] }); 
      toast.success('Message sent to customer!');
      setSelectedTicketForMessage(null);
      setCustomMessage('');
      setExpectedDate('');
      
      if (searchParams.get('action') === 'message') {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete('action');
        newUrl.searchParams.delete('ticketId');
        window.history.replaceState({ path: newUrl.href }, '', newUrl.href);
      }
    },
    onError: () => toast.error('Failed to send message'),
  });

  const requestPaymentMutation = useMutation({
    mutationFn: () =>
      adminApi.requestTicketPayment(selectedTicketForPayment!.ticketId, {
        amount: parseFloat(paymentRequestAmount),
        paymentType: paymentRequestType,
        description: paymentRequestDesc,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-tickets'] });
      toast.success('Payment request created & sent to customer!');
      setSelectedTicketForPayment(null);
      setPaymentRequestAmount('');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to create payment request'),
  });

  const paginatedData = data?.data;
  const tickets: Ticket[] = paginatedData?.items ?? [];
  const technicians = techData?.data?.items ?? [];
  const totalPages = paginatedData?.totalPages ?? 1;

  useEffect(() => {
    const action = searchParams.get('action');
    const ticketId = searchParams.get('ticketId');
    if (action === 'message' && ticketId && tickets.length > 0) {
      const ticket = tickets.find((t) => t.ticketId === ticketId);
      if (ticket && !selectedTicketForMessage) {
        setSelectedTicketForMessage(ticket);
      }
    }
  }, [searchParams, tickets, selectedTicketForMessage]);

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-primary-500 to-cyan-500 rounded-xl text-white shadow-sm shrink-0">
            <TicketIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">Support Tickets</h1>
            <p className="text-xs text-slate-400 font-semibold">{paginatedData?.total ?? 0} active tickets in system</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-xl border border-slate-200/80 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="Search by ticket ID or customer name..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200/80 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500/20 font-medium text-slate-700 placeholder:text-slate-400 transition-shadow" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200/80 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500/20 font-medium text-slate-700 w-full sm:w-48 cursor-pointer transition-shadow">
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 text-left">Ticket ID</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Service Type</th>
                <th className="px-4 py-3 text-left">Technician</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Scheduled</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={6} className="py-12 text-center"><Loader2 className="h-6 w-6 animate-spin text-cyan-500 mx-auto" /></td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400 font-semibold">No tickets found matching your criteria.</td></tr>
              ) : tickets.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-4 py-3">
                    <span className="font-mono text-[10px] font-bold text-cyan-700 bg-cyan-50 border border-cyan-150 px-2 py-1 rounded-md">{ticket.ticketId}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800 text-xs">{ticket.customerName}</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{ticket.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-500">{SERVICE_LABELS[ticket.serviceType] ?? ticket.serviceType}</td>
                  <td className="px-4 py-3 font-semibold text-slate-500">
                    <div className="relative inline-block w-full max-w-[150px]">
                      <select
                        value={(ticket as any).technicianId || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            assignMutation.mutate({ ticketId: ticket.ticketId, technicianId: e.target.value });
                          }
                        }}
                        className="w-full text-[10px] font-bold pl-2.5 pr-6 py-1 rounded border border-slate-200 bg-slate-50 cursor-pointer focus:ring-1 focus:ring-cyan-500/25 appearance-none text-slate-700 hover:bg-white transition-colors"
                      >
                        <option value="">Unassigned</option>
                        {technicians.map((tech) => (
                          <option key={tech.id} value={tech.id}>
                            {tech.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none opacity-50" />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative inline-block">
                      <select value={ticket.status}
                        onChange={(e) => updateMutation.mutate({ id: ticket.id, status: e.target.value })}
                        className={`text-[10px] font-bold pl-2.5 pr-6 py-0.5 rounded-full border border-transparent cursor-pointer focus:ring-1 focus:ring-cyan-500/25 appearance-none text-left ${STATUS_COLORS[ticket.status]}`}>
                        {ALL_STATUSES.map((s) => <option key={s} value={s} className="bg-white text-slate-800 font-normal">{STATUS_LABELS[s]}</option>)}
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none opacity-60" />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {ticket.scheduledAt ? (
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-800">
                          {new Date(ticket.scheduledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Scheduled</p>
                      </div>
                    ) : ticket.preferredDate ? (
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-700">
                          {ticket.preferredDate} at {ticket.preferredTime}
                        </p>
                        <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">Preferred Slot</p>
                      </div>
                    ) : (
                      <span className="text-slate-400 font-semibold">—</span>
                    )}
                    {ticket.address && (
                      <p className="text-[10px] text-slate-400 font-medium truncate max-w-[200px] mt-1" title={ticket.address}>
                        {ticket.address}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-col items-end gap-2">
                      {(ticket as any).estimateStatus === 'pending_admin_review' && (
                        <button 
                          onClick={() => {
                            setSelectedTicketForEstimate(ticket);
                            setAdminEstimateAmount(((ticket as any).techAssessmentAmount || '').toString());
                            setAdminEstimateBreakdown((ticket as any).techAssessmentBreakdown || '');
                          }}
                          className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-1 rounded hover:bg-amber-200 transition-colors"
                        >
                          Review Assessment
                        </button>
                      )}
                      {(ticket as any).estimateStatus === 'sent_to_customer' && (
                        <button 
                          onClick={() => {
                            setSelectedTicketForEstimate(ticket);
                            setAdminEstimateAmount(((ticket as any).adminEstimateAmount || (ticket as any).techAssessmentAmount || '').toString());
                            setAdminEstimateBreakdown((ticket as any).adminEstimateBreakdown || (ticket as any).techAssessmentBreakdown || '');
                          }}
                          className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded hover:bg-slate-200 transition-colors"
                        >
                          Edit Estimate
                        </button>
                      )}
                      {(ticket as any).estimateStatus === 'approved' && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-1 rounded">Approved</span>
                      )}
                      {(ticket as any).estimateStatus === 'rejected' && (
                        <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-1 rounded">Rejected</span>
                      )}
                      <button
                        onClick={() => setSelectedTicketForMessage(ticket)}
                        className="flex items-center gap-1 text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition-colors mt-1"
                      >
                        <MessageSquare className="h-3 w-3" /> Message
                      </button>
                      <button
                        onClick={() => setSelectedTicketForDetails(ticket)}
                        className="flex items-center gap-1 text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-1 rounded hover:bg-slate-200 transition-colors mt-0.5"
                        title="View Technician Notes & Photos"
                      >
                        <FileText className="h-3 w-3" /> Notes & Photos
                      </button>
                      <button
                        onClick={() => {
                          setSelectedTicketForPayment(ticket);
                          setPaymentRequestAmount(String((ticket as any).adminEstimateAmount || (ticket as any).estimateAmount || ''));
                          setPaymentRequestType(ticket.status === 'non_repairable' ? 'TRANSPORT_FEE' : 'REPAIR_ESTIMATE');
                          setPaymentRequestDesc(
                            ticket.status === 'non_repairable' ? 'Pickup & Drop Transport Fee' : 'Final Repair Payment'
                          );
                        }}
                        className="flex items-center gap-1 text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded hover:bg-emerald-200 transition-colors mt-0.5"
                        title="Send Razorpay Payment Request"
                      >
                        <IndianRupee className="h-3 w-3" /> Request Payment
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50">
            <p className="text-xs font-semibold text-slate-400">Showing page <span className="font-bold text-slate-600">{page}</span> of {totalPages}</p>
            <div className="flex gap-1.5">
              <button onClick={() => setPage((p) => p - 1)} disabled={page === 1} 
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition-all shadow-sm">
                <ChevronLeft className="h-4 w-4 text-slate-600" />
              </button>
              <button onClick={() => setPage((p) => p + 1)} disabled={page === totalPages} 
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition-all shadow-sm">
                <ChevronRight className="h-4 w-4 text-slate-600" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Send Estimate Modal */}
      {selectedTicketForEstimate && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800">Send Estimate to Customer</h2>
              <button onClick={() => setSelectedTicketForEstimate(null)} className="text-slate-400 hover:text-slate-600">
                &times;
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <p className="text-xs text-slate-500 font-semibold mb-1 uppercase tracking-wider">Technician's Assessment</p>
                <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{(selectedTicketForEstimate as any).techAssessmentBreakdown}</p>
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Final Amount to Charge (₹)</label>
                <input type="number" value={adminEstimateAmount} onChange={e => setAdminEstimateAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Problem Description & Cost Breakdown</label>
                <textarea rows={4} value={adminEstimateBreakdown} onChange={e => setAdminEstimateBreakdown(e.target.value)}
                  placeholder="e.g. Problem: Speaker blown. Breakdown: Speaker cost ₹500, Labor ₹200."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 resize-none" />
              </div>
              
              <button onClick={() => sendEstimateMutation.mutate()} disabled={sendEstimateMutation.isPending || !adminEstimateAmount}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-lg text-sm transition-colors flex justify-center items-center gap-2">
                {sendEstimateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Approve & Send to Customer
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Send Message Modal */}
      {selectedTicketForMessage && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800">Message Customer</h2>
              <button onClick={() => setSelectedTicketForMessage(null)} className="text-slate-400 hover:text-slate-600">
                &times;
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Update Message for {selectedTicketForMessage.customerName}</label>
                <textarea rows={4} value={customMessage} onChange={e => setCustomMessage(e.target.value)}
                  placeholder="e.g. Your repair has started. We are waiting for the spare parts..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Expected Delivery Date (Optional)</label>
                <input type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              </div>
              
              <button onClick={() => sendMessageMutation.mutate()} disabled={sendMessageMutation.isPending || !customMessage}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-colors flex justify-center items-center gap-2">
                {sendMessageMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Details / Notes & Photos Modal */}
      {selectedTicketForDetails && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="font-bold text-slate-800">Ticket: {selectedTicketForDetails.ticketId}</h2>
                <p className="text-xs text-slate-400 font-medium">{selectedTicketForDetails.customerName} ({selectedTicketForDetails.customerPhone})</p>
              </div>
              <button onClick={() => setSelectedTicketForDetails(null)} className="text-slate-400 hover:text-slate-600 text-2xl font-bold leading-none">
                &times;
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              {/* Technician & Status */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 flex justify-between items-center text-xs">
                <div>
                  <span className="text-slate-400 font-medium">Technician: </span>
                  <span className="font-bold text-slate-700">{selectedTicketForDetails.technicianName || 'Not Assigned'}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${STATUS_COLORS[selectedTicketForDetails.status]}`}>
                  {STATUS_LABELS[selectedTicketForDetails.status] || selectedTicketForDetails.status}
                </span>
              </div>

              {/* Technician Notes */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-blue-600" /> Technician Notes
                </h3>
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60 min-h-[60px] text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {(selectedTicketForDetails as any).notes ? (selectedTicketForDetails as any).notes : (
                    <span className="text-slate-400 italic">No notes added yet.</span>
                  )}
                </div>
              </div>

              {/* Assessment Breakdown */}
              {((selectedTicketForDetails as any).techAssessmentBreakdown || (selectedTicketForDetails as any).adminEstimateBreakdown) && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Repair Assessment / Breakdown
                  </h3>
                  <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200/60 text-xs text-amber-900 whitespace-pre-wrap leading-relaxed">
                    {(selectedTicketForDetails as any).techAssessmentBreakdown || (selectedTicketForDetails as any).adminEstimateBreakdown}
                  </div>
                </div>
              )}

              {/* Pickup & Delivery Engineer Accountability */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Pickup &amp; Delivery Accountability</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Pickup By (Engineer)</label>
                    <input
                      type="text"
                      value={pickupByInput}
                      onChange={(e) => setPickupByInput(e.target.value)}
                      placeholder="Engineer name"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Delivered By (Engineer)</label>
                    <input
                      type="text"
                      value={deliveredByInput}
                      onChange={(e) => setDeliveredByInput(e.target.value)}
                      placeholder="Engineer name"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
                {selectedTicketForDetails.status === 'non_repairable' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-rose-600 mb-1">Non-Repairable Reason</label>
                    <input
                      type="text"
                      value={nonRepairableReasonInput}
                      onChange={(e) => setNonRepairableReasonInput(e.target.value)}
                      placeholder="e.g. Panel fault / Spare part unavailable"
                      className="w-full px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                )}
                <button
                  onClick={() => saveLogisticsMutation.mutate()}
                  disabled={saveLogisticsMutation.isPending}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  {saveLogisticsMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Engineer Details
                </button>
              </div>

              {/* Pickup & Delivery Photos / Videos */}
              {(['pickup', 'delivery'] as const).map((category) => {
                const items = category === 'pickup' ? selectedTicketForDetails.pickupMedia : selectedTicketForDetails.deliveryMedia;
                const label = category === 'pickup' ? 'Pickup Photos / Videos' : 'Delivery Working-TV Photos / Videos';
                return (
                  <div key={category} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Camera className="h-3.5 w-3.5 text-blue-600" /> {label}
                      </h3>
                      <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold transition-colors">
                        {uploadingCategory === category ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                        Upload Photo/Video
                        <input
                          type="file"
                          accept="image/*,video/*"
                          className="hidden"
                          disabled={uploadingCategory !== null}
                          onChange={(e) => handleMediaUpload(category, e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    {items && items.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {items.map((m, idx) => (
                          <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                            {m.type === 'video' ? (
                              <video src={m.url} controls className="w-full h-full object-cover" />
                            ) : (
                              <a href={m.url} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                                <img src={m.url} alt={`${category} ${idx + 1}`} className="w-full h-full object-cover" />
                              </a>
                            )}
                            <button
                              onClick={() => handleMediaDelete(category, m.url)}
                              title="Remove media"
                              className="absolute top-1 right-1 p-1 rounded bg-black/65 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                        No {category} photos or videos uploaded yet.
                      </p>
                    )}
                  </div>
                );
              })}

              {/* Uploaded Photos */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-blue-600" /> Uploaded Photos
                </h3>
                {(selectedTicketForDetails as any).photos && (selectedTicketForDetails as any).photos.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {(selectedTicketForDetails as any).photos.map((url: string, i: number) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="aspect-square rounded-lg overflow-hidden border border-slate-200 hover:opacity-90 transition-opacity block relative group">
                        <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded">View Full</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-200/60">No photos uploaded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Payment Modal */}
      {selectedTicketForPayment && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800">Request Online Payment ({selectedTicketForPayment.ticketId})</h2>
              <button onClick={() => setSelectedTicketForPayment(null)} className="text-slate-400 hover:text-slate-600">
                &times;
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Type</label>
                <select
                  value={paymentRequestType}
                  onChange={(e) => setPaymentRequestType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="REPAIR_ESTIMATE">Repair Bill</option>
                  <option value="TRANSPORT_FEE">Transport Fee</option>
                  <option value="INVOICE">Final Invoice</option>
                  <option value="OTHER">Other Charge</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount to Collect (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={paymentRequestAmount}
                  onChange={(e) => setPaymentRequestAmount(e.target.value)}
                  placeholder="e.g. 1500"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <input
                  type="text"
                  value={paymentRequestDesc}
                  onChange={(e) => setPaymentRequestDesc(e.target.value)}
                  placeholder="e.g. Final Repair Bill (after ₹250 adjustment)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <button
                onClick={() => requestPaymentMutation.mutate()}
                disabled={requestPaymentMutation.isPending || !paymentRequestAmount || Number(paymentRequestAmount) <= 0}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-colors flex justify-center items-center gap-2"
              >
                {requestPaymentMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Send Payment Request to Customer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

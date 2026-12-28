'use client';

import { useState, useEffect } from 'react';
import { Save, Loader2, Bell, CreditCard, Globe, Shield, Plug, Settings, Mic } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '@/lib/api/admin';

const TABS = [
  { id: 'general',       label: 'General',       icon: Globe },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'payment',       label: 'Payment',        icon: CreditCard },
  { id: 'rbac',          label: 'Roles & Access', icon: Shield },
  { id: 'integrations',  label: 'Integrations',  icon: Plug },
] as const;

type TabId = typeof TABS[number]['id'];

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('general');
  const [saving, setSaving] = useState(false);

  const [general, setGeneral] = useState({
    businessName: 'RepairCart',
    phone: '+91 8586887887 / 8586807887',
    email: 'support@repaircart.co.in',
    address: '123 Service Street, Electronics Hub, Mumbai – 400001',
    workingHours: 'Mon–Sat: 9:00 AM – 7:00 PM',
    whatsappNumber: '918586887887',
  });

  const [notifications, setNotifications] = useState({
    smsEnabled: true,
    emailEnabled: true,
    whatsappEnabled: true,
    notifyOnNewLead: true,
    notifyOnStatusChange: true,
    notifyOnPayment: true,
  });

  const [payment, setPayment] = useState({
    visitFee: '250',
    taxPercent: '18',
    includeGstInVisitFee: false,
    transportFeeSmall: '450',
    transportFeeLarge: '750',
  });
  const [razorpayStatus, setRazorpayStatus] = useState<{
    isConfigured: boolean;
    webhookConfigured: boolean;
    keyIdMasked: string;
    mode: 'live' | 'test' | 'unconfigured';
  }>({
    isConfigured: false,
    webhookConfigured: false,
    keyIdMasked: '',
    mode: 'unconfigured',
  });

  const [voiceName, setVoiceName] = useState('Aoede');
  const [aiEnabled, setAiEnabled] = useState(true);
  const [availableVoices, setAvailableVoices] = useState<{ id: string; label: string }[]>([]);
  const [savingVoice, setSavingVoice] = useState(false);

  useEffect(() => {
    adminApi.getVoiceConfig()
      .then((res) => {
        if (res.voiceName) setVoiceName(res.voiceName);
        if (typeof res.aiEnabled === 'boolean') setAiEnabled(res.aiEnabled);
        if (res.availableVoices) setAvailableVoices(res.availableVoices);
      })
      .catch(() => {});

    adminApi.getSettings()
      .then((res) => {
        const s = res?.data;
        if (!s) return;
        if (s.general) setGeneral(s.general);
        if (s.notifications) setNotifications(s.notifications);
        if (s.payment) {
          setPayment({
            visitFee: String(s.payment.visitFee ?? 250),
            taxPercent: String(s.payment.taxPercent ?? 18),
            includeGstInVisitFee: Boolean(s.payment.includeGstInVisitFee),
            transportFeeSmall: String(s.payment.transportFeeSmall ?? 450),
            transportFeeLarge: String(s.payment.transportFeeLarge ?? 750),
          });
        }
        if (s.razorpayStatus) setRazorpayStatus(s.razorpayStatus);
      })
      .catch(() => {});
  }, []);

  async function handleSaveVoice(newVoice: string) {
    setVoiceName(newVoice);
    setSavingVoice(true);
    try {
      await adminApi.updateVoiceConfig({ voiceName: newVoice });
      toast.success(`AI Voice switched to ${newVoice}`);
    } catch {
      toast.error('Failed to update AI Voice');
    } finally {
      setSavingVoice(false);
    }
  }

  async function handleToggleAiEnabled(nextEnabled: boolean) {
    setAiEnabled(nextEnabled);
    setSavingVoice(true);
    try {
      await adminApi.updateVoiceConfig({ aiEnabled: nextEnabled });
      toast.success(
        nextEnabled
          ? 'AI Voice Agent turned ON — Priya will answer incoming calls'
          : 'AI Voice Agent turned OFF — calls will forward directly to manager'
      );
    } catch {
      setAiEnabled(!nextEnabled);
      toast.error('Failed to update AI Voice Agent status');
    } finally {
      setSavingVoice(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await adminApi.updateSettings({
        general,
        notifications,
        payment: {
          visitFee: Number(payment.visitFee) || 250,
          taxPercent: Number(payment.taxPercent) || 18,
          includeGstInVisitFee: payment.includeGstInVisitFee,
          transportFeeSmall: Number(payment.transportFeeSmall) || 450,
          transportFeeLarge: Number(payment.transportFeeLarge) || 750,
        },
      });
      if (res?.data?.razorpayStatus) setRazorpayStatus(res.data.razorpayStatus);
      toast.success('Settings saved');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-primary-500 to-cyan-500 rounded-xl text-white shadow-sm shrink-0">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">Settings</h1>
            <p className="text-xs text-slate-400 font-semibold">Configure your business, notifications, and integrations</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Tab list */}
        <nav className="flex lg:flex-col gap-1 w-full lg:w-48 shrink-0 bg-white p-2 rounded-xl border border-slate-200/80 shadow-sm overflow-x-auto lg:overflow-visible hide-scrollbar sticky top-5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold transition-all text-left whitespace-nowrap lg:whitespace-normal group ${
                activeTab === id
                  ? 'bg-gradient-to-r from-primary-600 to-cyan-600 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 shrink-0 ${activeTab === id ? 'text-white' : 'text-slate-450 group-hover:text-cyan-505'}`} />
              {label}
            </button>
          ))}
        </nav>

        {/* Tab content */}
        <div className="flex-1 w-full bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-6 animate-in slide-in-from-right-2 duration-200">

          {/* General */}
          {activeTab === 'general' && (
            <div className="animate-in fade-in duration-200 space-y-4">
              <h2 className="text-sm font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Business Information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {([
                  { key: 'businessName', label: 'Business Name' },
                  { key: 'phone',        label: 'Phone Number' },
                  { key: 'email',        label: 'Email Address' },
                  { key: 'whatsappNumber', label: 'WhatsApp Number' },
                ] as { key: keyof typeof general; label: string }[]).map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-xs font-bold text-slate-500 mb-1">{label}</label>
                    <input
                      type="text"
                      value={general[key]}
                      onChange={(e) => setGeneral((g) => ({ ...g, [key]: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-850"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-505 mb-1">Working Hours</label>
                <input
                  type="text"
                  value={general.workingHours}
                  onChange={(e) => setGeneral((g) => ({ ...g, workingHours: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-850"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-505 mb-1">Address</label>
                <textarea
                  rows={2}
                  value={general.address}
                  onChange={(e) => setGeneral((g) => ({ ...g, address: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-850 resize-none"
                />
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === 'notifications' && (
            <div className="animate-in fade-in duration-200 space-y-4">
              <h2 className="text-sm font-bold text-slate-850 border-b border-slate-100 pb-2">Notification Channels</h2>
              <div className="space-y-3">
                {([
                  { key: 'smsEnabled',             label: 'SMS Notifications',               desc: 'Send OTP and status updates via SMS' },
                  { key: 'emailEnabled',            label: 'Email Notifications',             desc: 'Send invoices and confirmations by email' },
                  { key: 'whatsappEnabled',         label: 'WhatsApp Notifications',          desc: 'Send booking and status updates via WhatsApp' },
                  { key: 'notifyOnNewLead',         label: 'Alert on new lead',               desc: 'Notify admin when a new lead is created' },
                  { key: 'notifyOnStatusChange',    label: 'Alert on ticket status change',   desc: 'Notify customer when repair status updates' },
                  { key: 'notifyOnPayment',         label: 'Alert on payment received',       desc: 'Notify admin when payment is captured' },
                ] as { key: keyof typeof notifications; label: string; desc: string }[]).map(({ key, label, desc }) => (
                  <label key={key} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200/60 cursor-pointer hover:border-cyan-200 transition-all group">
                    <div>
                      <p className="font-bold text-slate-700 text-xs group-hover:text-cyan-700 transition-colors">{label}</p>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{desc}</p>
                    </div>
                    <div className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications[key]}
                        onChange={(e) => setNotifications((n) => ({ ...n, [key]: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-350 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Payment */}
          {activeTab === 'payment' && (
            <div className="animate-in fade-in duration-200 space-y-4">
              <h2 className="text-sm font-bold text-slate-850 mb-4 border-b border-slate-100 pb-2">Payment Configuration</h2>

              <div className="p-3.5 rounded-lg border border-slate-200/80 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-800">Razorpay Gateway Credentials (Server .env)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {razorpayStatus.isConfigured
                      ? `Key ID: ${razorpayStatus.keyIdMasked} · Webhook: ${razorpayStatus.webhookConfigured ? 'Configured' : 'Not configured (RAZORPAY_WEBHOOK_SECRET)'}`
                      : 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env and NEXT_PUBLIC_RAZORPAY_KEY_ID to frontend/.env.local.'}
                  </p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border shrink-0 w-fit ${
                  razorpayStatus.isConfigured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {razorpayStatus.isConfigured ? `Connected (${razorpayStatus.mode})` : 'Not Configured'}
                </span>
              </div>

              <div className="pt-2 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-550 mb-1">Service Visit Fee (₹)</label>
                  <input type="number" min={0} value={payment.visitFee}
                    onChange={(e) => setPayment((p) => ({ ...p, visitFee: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-550 mb-1">GST / Tax (%)</label>
                  <input type="number" min={0} max={100} value={payment.taxPercent}
                    onChange={(e) => setPayment((p) => ({ ...p, taxPercent: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-850" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-550 mb-1">Transport Fee ≤ 55&quot; (₹)</label>
                  <input type="number" min={0} value={payment.transportFeeSmall}
                    onChange={(e) => setPayment((p) => ({ ...p, transportFeeSmall: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-550 mb-1">Transport Fee &gt; 55&quot; (₹)</label>
                  <input type="number" min={0} value={payment.transportFeeLarge}
                    onChange={(e) => setPayment((p) => ({ ...p, transportFeeLarge: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500/20 text-slate-800" />
                </div>
              </div>

              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200/60 cursor-pointer">
                <div>
                  <p className="font-bold text-slate-700 text-xs">Charge GST on Service Visit Fee at Checkout</p>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                    When enabled, /book checkout charges Visit Fee + {payment.taxPercent || 18}% GST (₹
                    {Math.round((Number(payment.visitFee) || 250) * (1 + (Number(payment.taxPercent) || 0) / 100))}).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={payment.includeGstInVisitFee}
                  onChange={(e) => setPayment((p) => ({ ...p, includeGstInVisitFee: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-cyan-600"
                />
              </label>
            </div>
          )}

          {/* RBAC */}
          {activeTab === 'rbac' && (
            <div className="animate-in fade-in duration-200 space-y-4">
              <h2 className="text-sm font-bold text-slate-850 border-b border-slate-100 pb-2">Roles & Permissions</h2>
              <div className="bg-slate-50 rounded-lg border border-slate-200/80 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3 text-left">Permission</th>
                        <th className="px-4 py-3 text-center">Admin</th>
                        <th className="px-4 py-3 text-center">Manager</th>
                        <th className="px-4 py-3 text-center">Technician</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        { perm: 'View Dashboard',      admin: true, manager: true,  tech: false },
                        { perm: 'Manage Leads',        admin: true, manager: true,  tech: false },
                        { perm: 'Manage Tickets',      admin: true, manager: true,  tech: true },
                        { perm: 'View Inventory',      admin: true, manager: false, tech: false },
                        { perm: 'Manage Payments',     admin: true, manager: false, tech: false },
                        { perm: 'View Reports',        admin: true, manager: true,  tech: false },
                        { perm: 'Edit Settings',       admin: true, manager: false, tech: false },
                        { perm: 'Manage Technicians',  admin: true, manager: false, tech: false },
                      ].map(({ perm, admin, manager, tech }) => (
                        <tr key={perm} className="hover:bg-white transition-colors">
                          <td className="px-4 py-3 text-slate-700 font-bold">{perm}</td>
                          {[admin, manager, tech].map((has, i) => (
                            <td key={i} className="px-4 py-3 text-center">
                              {has ? (
                                <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-150 mx-auto">
                                  <svg className="w-3.5 h-3.5 animate-in zoom-in-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                                </span>
                              ) : (
                                <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-slate-200 text-slate-400 mx-auto">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center pt-2">Role permissions are enforced on the backend. This is a reference view.</p>
            </div>
          )}

          {/* Integrations */}
          {activeTab === 'integrations' && (
            <div className="animate-in fade-in duration-200 space-y-5">
              {/* AI Voice Selector & ON/OFF Toggle */}
              <div className="p-4 rounded-xl border border-cyan-200/80 bg-cyan-50/40 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-cyan-600" />
                    <h3 className="text-xs font-bold text-slate-800">Priya AI Voice Agent (Live &amp; Outbound Calls)</h3>
                    {savingVoice && <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600" />}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleAiEnabled(!aiEnabled)}
                    disabled={savingVoice}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                      aiEnabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${aiEnabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {aiEnabled ? 'AI Agent: ON' : 'AI Agent: OFF (Direct Forward)'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  {aiEnabled
                    ? 'Priya (AI) answers incoming calls first. Turn OFF to forward incoming calls directly to the manager phone (+91 8586807887) like a normal call.'
                    : 'AI is currently OFF. Incoming calls skip Priya and ring directly on the manager phone (+91 8586807887).'}
                </p>
                <select
                  value={voiceName}
                  onChange={(e) => handleSaveVoice(e.target.value)}
                  className="w-full sm:w-80 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                >
                  {(availableVoices.length > 0
                    ? availableVoices
                    : [
                        { id: 'Aoede', label: 'Aoede (Priya — Warm Female, Default)' },
                        { id: 'Kore', label: 'Kore (Calm Female)' },
                        { id: 'Leda', label: 'Leda (Bright Female)' },
                        { id: 'Zephyr', label: 'Zephyr (Soft Neutral)' },
                        { id: 'Puck', label: 'Puck (Energetic Male)' },
                        { id: 'Charon', label: 'Charon (Deep Male)' },
                      ]
                  ).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <h2 className="text-sm font-bold text-slate-850 border-b border-slate-100 pb-2">Integrations</h2>
              <div className="space-y-3">
                {[
                  {
                    name: 'Razorpay',
                    desc: 'Payment gateway for bookings, repair bills, and transport fees',
                    status: razorpayStatus.isConfigured ? `Connected (${razorpayStatus.mode})` : 'Not configured',
                    color: razorpayStatus.isConfigured
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      : 'bg-amber-50 text-amber-700 border border-amber-250',
                  },
                  { name: 'WhatsApp Business API', desc: 'Automated notifications and chatbot', status: 'Not configured', color: 'bg-amber-50 text-amber-700 border border-amber-250' },
                  { name: 'Google Maps', desc: 'Address autocomplete and service area map', status: 'Not configured', color: 'bg-amber-50 text-amber-700 border border-amber-250' },
                  { name: 'Sentry', desc: 'Error monitoring and performance tracking', status: 'Not configured', color: 'bg-slate-50 text-slate-500 border border-slate-200' },
                ].map((item) => (
                  <div key={item.name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200/65 rounded-lg hover:border-cyan-200 hover:shadow-sm transition-all">
                    <div>
                      <p className="font-bold text-slate-800 text-xs">{item.name}</p>
                      <p className="text-[10px] font-semibold text-slate-450 mt-0.5">{item.desc}</p>
                    </div>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border shadow-sm w-fit shrink-0 ${item.color}`}>{item.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Save button */}
          {activeTab !== 'rbac' && activeTab !== 'integrations' && (
            <div className="pt-4 border-t border-slate-150 mt-4 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-primary-600 to-cyan-600 hover:from-primary-500 hover:to-cyan-500 text-white text-xs font-bold px-5 py-2.5 rounded-lg shadow-sm hover:shadow transition-all disabled:opacity-60 w-full sm:w-auto"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

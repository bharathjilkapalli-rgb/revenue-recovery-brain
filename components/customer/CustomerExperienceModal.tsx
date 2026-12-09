'use client';

import React, { useState } from 'react';
import {
  X,
  Lock,
  Zap,
  Smartphone,
  Check,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function CustomerExperienceModal() {
  const {
    customerExperienceCase,
    closeCustomerExperience,
    completeCustomerPayment,
  } = useRecovery();

  const [checkoutOpened, setCheckoutOpened] = useState(false);
  const [selectedPaymentRail, setSelectedPaymentRail] = useState<'UPI' | 'Card'>('UPI');
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  if (!customerExperienceCase) return null;

  const { payment, customer } = customerExperienceCase;
  const firstName = customer.name.split(' ')[0];
  const formattedAmount = `₹${payment.amount.toLocaleString('en-IN')}`;
  const shortId = (payment.id || payment.externalPaymentId || 'rec').replace('pay_', '');
  const linkUrl = `https://rzp.io/i/rec_${shortId}`;

  const handlePayNow = () => {
    setIsAuthorizing(true);
    window.setTimeout(() => {
      setIsAuthorizing(false);
      // Failure keeps the preview open instead of pretending payment settled.
      void completeCustomerPayment(customerExperienceCase.id).catch(() => {});
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#070e1a] border-2 border-blue-500/60 rounded-3xl max-w-4xl w-full p-6 shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh] animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                CUSTOMER END-USER RECOVERY EXPERIENCE
                <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono text-[10px]">
                  TEST SIMULATION
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Experience what the subscriber receives, tap the dynamic Razorpay link, and complete payment to settle funds
              </p>
            </div>
          </div>

          <button
            onClick={closeCustomerExperience}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dual Pane Layout: Phone Mockup on Left + Telemetry Context on Right */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-4 overflow-y-auto flex-1 p-2">
          {/* Smartphone Simulator */}
          <div className="flex justify-center items-center">
            <div className="w-[320px] bg-[#0b141f] border-4 border-slate-700 rounded-[38px] p-3.5 shadow-2xl relative overflow-hidden text-slate-100 flex flex-col justify-between h-[480px]">
              {/* Phone Speaker Notch */}
              <div className="w-24 h-4 bg-slate-800 rounded-full mx-auto mb-2 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-slate-700 mr-1" />
                <div className="w-8 h-1 bg-slate-700 rounded-full" />
              </div>

              {!checkoutOpened ? (
                /* WhatsApp Message View */
                <div className="flex-1 flex flex-col justify-between bg-[#06101c] rounded-2xl p-3 border border-slate-800">
                  {/* WhatsApp Top Bar */}
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800 text-xs">
                    <div className="w-7 h-7 rounded-full bg-razorpay-500 flex items-center justify-center font-bold text-[10px] text-white">
                      RZP
                    </div>
                    <div>
                      <div className="font-bold text-white text-xs">Acme Billing (via Razorpay)</div>
                      <div className="text-[9px] text-emerald-400">Verified Business Account</div>
                    </div>
                  </div>

                  {/* Chat Message Bubble */}
                  <div className="my-auto space-y-2">
                    <div className="bg-[#122238] rounded-2xl rounded-tl-sm p-3 text-[11px] leading-relaxed border border-slate-700 shadow-md">
                      <p className="text-slate-200">
                        Hi <strong className="text-white">{firstName}</strong>, your subscription payment of <strong className="text-emerald-400 font-mono">{formattedAmount}</strong> for {payment.planName || 'Enterprise'} could not be auto-debited by your bank.
                      </p>
                      <p className="text-slate-300 mt-1.5">
                        You can securely complete your payment in 1-click via {customer.preferredPaymentMethod} AutoPay below:
                      </p>

                      {/* Interactive Link Card */}
                      <div
                        onClick={() => setCheckoutOpened(true)}
                        className="mt-2.5 p-2 rounded-xl bg-blue-600/30 hover:bg-blue-600/40 border border-blue-500/50 cursor-pointer transition-all group"
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-blue-300 group-hover:text-white">
                          <span>Complete Payment ({formattedAmount})</span>
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <div className="text-[9px] text-blue-400/80 font-mono truncate mt-0.5">
                          {linkUrl}
                        </div>
                      </div>

                      <div className="text-[9px] text-slate-400 text-right mt-1 font-mono">
                        8:15 PM • Delivered
                      </div>
                    </div>
                  </div>

                  <div className="text-[9px] text-center text-slate-400">
                    Tap the blue card above to open Razorpay Checkout
                  </div>
                </div>
              ) : (
                /* Razorpay 1-Click Checkout Modal */
                <div className="flex-1 flex flex-col justify-between bg-gradient-to-b from-[#0e1f38] to-[#081222] rounded-2xl p-3.5 border-2 border-razorpay-500 shadow-2xl animate-slide-up">
                  <div>
                    {/* Checkout Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-700 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-razorpay-400" />
                        <span className="font-bold text-white text-xs">Razorpay Standard</span>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold text-xs">{formattedAmount}</span>
                    </div>

                    <div className="text-[10px] text-slate-300 mt-2 mb-3">
                      Secure Instant Checkout for <strong className="text-white">{customer.name}</strong>
                    </div>

                    {/* Payment Rails Selection */}
                    <div className="space-y-1.5">
                      <div
                        onClick={() => setSelectedPaymentRail('UPI')}
                        className={`p-2 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                          selectedPaymentRail === 'UPI'
                            ? 'bg-blue-950/60 border-blue-500 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[11px]">⚡ UPI 1-Click (GPay / PhonePe)</span>
                        </div>
                        {selectedPaymentRail === 'UPI' && <Check className="w-3.5 h-3.5 text-blue-400" />}
                      </div>

                      <div
                        onClick={() => setSelectedPaymentRail('Card')}
                        className={`p-2 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                          selectedPaymentRail === 'Card'
                            ? 'bg-blue-950/60 border-blue-500 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[11px]">💳 Credit / Debit Card (Update)</span>
                        </div>
                        {selectedPaymentRail === 'Card' && <Check className="w-3.5 h-3.5 text-blue-400" />}
                      </div>
                    </div>
                  </div>

                  {/* Pay Button */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <button
                      onClick={handlePayNow}
                      disabled={isAuthorizing}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:opacity-50 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-1.5 transition-all"
                    >
                      {isAuthorizing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Authorizing with Bank...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>Pay {formattedAmount} via {selectedPaymentRail}</span>
                        </>
                      )}
                    </button>
                    <div className="text-[8px] text-center text-slate-400 font-mono">
                      🔒 256-bit Encrypted • PCI-DSS Level 1
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Telemetry & Closed Loop Explanation */}
          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Why This Specific Experience?
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The **Customer Context Agent** identified that {customer.name} primarily uses UPI (94% success) and frequently transacts between 19:00 and 22:00 IST.
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Instead of triggering repeat bank auto-debits that irritate the subscriber, the system dispatched a non-intrusive 1-click payment link tailored to their active device.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/30 space-y-2">
                <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Real-Time Webhook Architecture
                </div>
                <div className="text-xs text-slate-300 font-mono space-y-1">
                  <div>1. Customer taps link on phone</div>
                  <div>2. Authorizes via GPay / PhonePe / Card</div>
                  <div>3. Razorpay emits `payment.captured` webhook</div>
                  <div>4. Brain settles funds & reinforces learning loop</div>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Target Customer LTV:</span>
              <span className="font-mono font-bold text-emerald-400">
                ₹{customer.lifetimeValue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-end">
          <button
            onClick={closeCustomerExperience}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Close Phone Preview
          </button>
        </div>
      </div>
    </div>
  );
}

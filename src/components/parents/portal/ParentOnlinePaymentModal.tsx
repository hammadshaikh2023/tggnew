/**
 * The Great Garden School OS - Phase 12D
 * Parent Online Checkout Modal
 * Multi-gateway support (JazzCash, EasyPaisa, Cards, 1Bill, Bank Slip Upload & Dev Simulator)
 */

import React, { useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Radio,
  Building,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Copy,
  Check,
  Download,
  Printer,
  Upload,
  FileCheck,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { FeeInvoice, PaymentProvider } from '../../../types/finance';
import { paymentProviderService } from '../../../services/finance/paymentProviderService';
import { invoiceService } from '../../../services/finance/invoiceService';
import { paymentService } from '../../../services/finance/paymentService';
import { Modal } from '../../ui/Modal';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { MoneyUtil } from '../../../utils/money';

interface ParentOnlinePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: FeeInvoice;
  parentName?: string;
  parentEmail?: string;
  onPaymentSuccess?: () => void;
}

type CheckoutMethod = 'card' | 'wallet' | 'onebill' | 'bank_transfer' | 'dev_simulator';

export const ParentOnlinePaymentModal: React.FC<ParentOnlinePaymentModalProps> = ({
  isOpen,
  onClose,
  invoice,
  parentName = 'Parent / Guardian',
  parentEmail = 'parent@example.com',
  onPaymentSuccess,
}) => {
  // Step: 1 = choose amount & method, 2 = gateway interaction, 3 = confirmation success
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Payment amount: full or partial
  const [paymentType, setPaymentType] = useState<'full' | 'partial'>('full');
  const [customAmountRs, setCustomAmountRs] = useState<string>(
    String(invoice.remainingBalanceMinor / 100)
  );

  // Selected payment method
  const [selectedMethod, setSelectedMethod] = useState<CheckoutMethod>('wallet');
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider>('jazzcash');

  // Form states for methods
  const [walletPhone, setWalletPhone] = useState('03001234567');
  const [walletCnic, setWalletCnic] = useState('35201-1234567-1');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('123');
  const [cardHolder, setCardHolder] = useState(parentName);

  // Bank transfer slip upload
  const [depositSlipNumber, setDepositSlipNumber] = useState(`SLIP-${Math.floor(100000 + Math.random() * 900000)}`);
  const [bankName, setBankName] = useState('Faysal Bank Limited');
  const [slipFileUploaded, setSlipFileUploaded] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>(`slip_${invoice.invoiceNumber}.pdf`);

  // Processing & result state
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentResult, setPaymentResult] = useState<{
    paymentNumber?: string;
    receiptNumber?: string;
    message?: string;
  } | null>(null);

  const [copied1Bill, setCopied1Bill] = useState(false);

  const currentPayMinor =
    paymentType === 'full'
      ? invoice.remainingBalanceMinor
      : Math.min(invoice.remainingBalanceMinor, Math.max(10000, Math.round(Number(customAmountRs || 0) * 100)));

  // 1Bill Consumer Number
  const oneBillConsumerNumber = `10042${invoice.invoiceNumber.replace(/[^0-9]/g, '').slice(-10) || '9928172819'}`;

  const handleCopy1Bill = () => {
    navigator.clipboard.writeText(oneBillConsumerNumber);
    setCopied1Bill(true);
    setTimeout(() => setCopied1Bill(false), 2000);
  };

  const handleStartPayment = async () => {
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      if (selectedMethod === 'bank_transfer') {
        // Upload offline bank deposit slip
        paymentProviderService.submitBankTransferProof({
          organizationId: 'org_tgg',
          campusId: 'campus_main',
          studentId: invoice.studentId,
          studentName: invoice.studentName || 'Enrolled Student',
          admissionNumber: invoice.studentId,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          amountMinor: currentPayMinor,
          currency: invoice.currency,
          bankName,
          accountNumberMasked: '••• 8492',
          depositSlipNumber,
          transactionDate: new Date().toISOString().split('T')[0],
          proofDocumentUrl: '/docs/sample_deposit_slip.pdf',
          proofDocumentName: uploadedFileName,
          proofDocumentSize: 204800,
          proofDocumentType: 'application/pdf',
          submittedByParentId: 'usr_parent_portal',
          submittedByParentName: parentName,
        });

        setPaymentResult({
          paymentNumber: `PENDING-REV-${Math.floor(1000 + Math.random() * 9000)}`,
          receiptNumber: 'Awaiting Bank Clearance',
          message: 'Bank transfer receipt submitted successfully. The school accounts office will verify against the bank statement within 24 business hours.',
        });
        setStep(3);
        if (onPaymentSuccess) onPaymentSuccess();
        return;
      }

      // Online Gateway Payment via PaymentIntent
      const targetProvider =
        selectedMethod === 'wallet'
          ? selectedProvider
          : selectedMethod === 'card'
          ? 'stripe'
          : selectedMethod === 'onebill'
          ? 'onebill'
          : 'dev_provider';

      const intent = await paymentProviderService.createPaymentIntent({
        organizationId: 'org_tgg',
        campusId: 'campus_main',
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        studentId: invoice.studentId,
        amountMinor: currentPayMinor,
        currency: invoice.currency,
        provider: targetProvider,
        payerEmail: parentEmail,
        payerName: parentName,
      });

      // Simulate payment verification call
      const verifyRes = await paymentProviderService.verifyAndConfirmPaymentIntent(intent.id, {
        method: selectedMethod,
        cardLast4: '4242',
      });

      if (verifyRes.success) {
        setPaymentResult({
          paymentNumber: verifyRes.paymentNumber,
          receiptNumber: verifyRes.receiptNumber,
          message: verifyRes.message,
        });
        setStep(3);
        if (onPaymentSuccess) onPaymentSuccess();
      } else {
        setErrorMessage(verifyRes.message);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment initiation failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setErrorMessage(null);
    setPaymentResult(null);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Secure Online School Fee Payment"
      description={`Tuition Settlement for ${invoice.studentName} (${invoice.invoiceNumber})`}
      size="lg"
    >
      <div className="space-y-5 text-xs">
        {/* Step 1 & 2: Payment Configuration & Method Entry */}
        {step < 3 && (
          <>
            {/* Invoice Summary Box */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{invoice.invoiceNumber}</span>
                  <Badge variant="amber" size="sm">
                    Due {invoice.dueDate}
                  </Badge>
                </div>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Student: <strong>{invoice.studentName}</strong> • {invoice.academicTerm}
                </p>
              </div>

              <div className="text-right">
                <span className="text-[11px] text-slate-500 block">Total Due Balance</span>
                <span className="text-xl font-black text-slate-900 font-mono">
                  {MoneyUtil.format(invoice.remainingBalanceMinor, invoice.currency)}
                </span>
              </div>
            </div>

            {/* Payment Amount Choice */}
            <div className="space-y-2">
              <label className="font-bold text-slate-700 block">Select Settlement Amount</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentType('full')}
                  className={`p-3 rounded-xl border text-left flex items-start justify-between ${
                    paymentType === 'full'
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <div>
                    <span className="font-bold block text-xs">Full Remaining Balance</span>
                    <span className="text-[11px] text-slate-500">Pay complete invoice in 1 step</span>
                  </div>
                  <span className="font-mono font-bold text-xs text-emerald-700">
                    {MoneyUtil.format(invoice.remainingBalanceMinor, invoice.currency)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('partial')}
                  className={`p-3 rounded-xl border text-left flex items-start justify-between ${
                    paymentType === 'partial'
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <div>
                    <span className="font-bold block text-xs">Custom Partial Payment</span>
                    <span className="text-[11px] text-slate-500">Enter custom amount</span>
                  </div>
                </button>
              </div>

              {paymentType === 'partial' && (
                <div className="pt-2">
                  <label className="text-[11px] font-semibold text-slate-600">Enter Partial Amount (PKR)</label>
                  <input
                    type="number"
                    value={customAmountRs}
                    onChange={(e) => setCustomAmountRs(e.target.value)}
                    max={invoice.remainingBalanceMinor / 100}
                    min={100}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg font-mono mt-1"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Remaining balance after this payment:{' '}
                    <strong>
                      {MoneyUtil.format(
                        Math.max(0, invoice.remainingBalanceMinor - currentPayMinor),
                        invoice.currency
                      )}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {/* Payment Gateway Channels */}
            <div className="space-y-2">
              <label className="font-bold text-slate-700 block">Choose Payment Method</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* Mobile Wallets */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMethod('wallet');
                    setSelectedProvider('jazzcash');
                  }}
                  className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedMethod === 'wallet'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Smartphone className="w-5 h-5 text-amber-600" />
                  <span className="text-xs">JazzCash / EasyPaisa</span>
                </button>

                {/* Cards */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMethod('card');
                    setSelectedProvider('stripe');
                  }}
                  className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedMethod === 'card'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                  <span className="text-xs">Debit / Credit Card</span>
                </button>

                {/* 1Bill */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMethod('onebill');
                    setSelectedProvider('onebill');
                  }}
                  className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedMethod === 'onebill'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Radio className="w-5 h-5 text-emerald-600" />
                  <span className="text-xs">1Bill (1Link ATM/App)</span>
                </button>

                {/* Bank Slip Upload */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMethod('bank_transfer');
                    setSelectedProvider('bank');
                  }}
                  className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedMethod === 'bank_transfer'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Building className="w-5 h-5 text-teal-600" />
                  <span className="text-xs">Bank Deposit Slip</span>
                </button>
              </div>
            </div>

            {/* Method Details Pane */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              {/* Wallet Options */}
              {selectedMethod === 'wallet' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProvider('jazzcash')}
                      className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-semibold ${
                        selectedProvider === 'jazzcash'
                          ? 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      JazzCash Mobile Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedProvider('easypaisa')}
                      className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-semibold ${
                        selectedProvider === 'easypaisa'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      Easypaisa Wallet
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700">Mobile Account Number</label>
                      <input
                        type="text"
                        value={walletPhone}
                        onChange={(e) => setWalletPhone(e.target.value)}
                        placeholder="03001234567"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mt-1 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700">CNIC (Last 6 Digits / Full)</label>
                      <input
                        type="text"
                        value={walletCnic}
                        onChange={(e) => setWalletCnic(e.target.value)}
                        placeholder="35201-1234567-1"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mt-1 font-mono"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    A USSD prompt or push notification will be sent to your mobile phone to enter your MPIN.
                  </p>
                </div>
              )}

              {/* Card Options */}
              {selectedMethod === 'card' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">Cardholder Name</label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">Card Number</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">Exp / CVC</label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-14 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono text-center"
                        />
                        <input
                          type="password"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          className="w-12 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono text-center"
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>256-bit SSL encrypted. 3D Secure OTP verification enabled.</span>
                  </p>
                </div>
              )}

              {/* 1Bill Instructions */}
              {selectedMethod === 'onebill' && (
                <div className="space-y-3">
                  <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 text-[11px]">1Bill Consumer Number:</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopy1Bill}
                        className="text-xs h-7"
                      >
                        {copied1Bill ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 mr-1" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 mr-1" />
                            <span>Copy</span>
                          </>
                        )}
                      </Button>
                    </div>
                    <span className="font-mono text-base font-black text-slate-900 tracking-wider block">
                      {oneBillConsumerNumber}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Pay through any ATM, Internet Banking app (HBL, Meezan, Alfalah, Standard Chartered), or JazzCash/Easypaisa bill payment section by selecting <strong>1Bill / 1Link Invoices</strong>.
                  </p>
                </div>
              )}

              {/* Bank Transfer Upload */}
              {selectedMethod === 'bank_transfer' && (
                <div className="space-y-3">
                  <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl space-y-1 text-teal-900">
                    <p className="font-bold text-xs">Official School Account for Direct Deposit</p>
                    <p className="text-[11px]">
                      Bank: <strong>Faysal Bank Limited</strong> (Gulberg Branch)
                    </p>
                    <p className="text-[11px] font-mono">
                      Title: <strong>The Great Garden School Accounts</strong>
                    </p>
                    <p className="text-[11px] font-mono">
                      IBAN: <strong>PK36FAYS0001928471928301</strong>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700">Deposit Slip / Ref #</label>
                      <input
                        type="text"
                        value={depositSlipNumber}
                        onChange={(e) => setDepositSlipNumber(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mt-1 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700">Your Bank Name</label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mt-1"
                      />
                    </div>
                  </div>

                  {/* Drag-and-Drop or File Pick */}
                  <div
                    onClick={() => setSlipFileUploaded(true)}
                    className={`p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                      slipFileUploaded
                        ? 'border-emerald-500 bg-emerald-50/50 text-emerald-900'
                        : 'border-slate-300 bg-white hover:border-slate-400 text-slate-600'
                    }`}
                  >
                    <Upload className="w-5 h-5 mx-auto mb-1 text-slate-400" />
                    <p className="font-semibold text-xs">
                      {slipFileUploaded
                        ? 'Deposit Slip Attached: slip_receipt_faysal.jpg'
                        : 'Click to attach Deposit Slip / Transfer Screenshot'}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, or PDF up to 5MB</p>
                  </div>
                </div>
              )}
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-900">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-xs">{errorMessage}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                Total Payable:{' '}
                <strong className="text-slate-900 font-mono text-sm">
                  {MoneyUtil.format(currentPayMinor, invoice.currency)}
                </strong>
              </span>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleStartPayment}
                  disabled={isProcessing}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {selectedMethod === 'bank_transfer'
                          ? 'Submit Deposit Slip'
                          : `Pay ${MoneyUtil.format(currentPayMinor, invoice.currency)}`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Step 3: Success Confirmation Screen */}
        {step === 3 && paymentResult && (
          <div className="py-4 space-y-4 text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">Payment Submitted Successfully</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {paymentResult.message}
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left max-w-md mx-auto space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="text-slate-500">Invoice Number:</span>
                <span className="font-mono font-bold text-slate-800">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="text-slate-500">Payment Reference:</span>
                <span className="font-mono font-bold text-slate-800">{paymentResult.paymentNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="text-slate-500">Receipt Number:</span>
                <span className="font-mono font-bold text-emerald-700">{paymentResult.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid:</span>
                <span className="font-mono font-black text-slate-900">
                  {MoneyUtil.format(currentPayMinor, invoice.currency)}
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.print();
                }}
              >
                <Printer className="w-3.5 h-3.5 mr-1" />
                <span>Print Official Receipt</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={onClose}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

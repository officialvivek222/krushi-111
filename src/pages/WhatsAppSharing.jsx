import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  MessageCircle,
  FileText,
  Image as ImageIcon,
  Eye,
  ZoomIn,
  ZoomOut,
  Leaf,
  Phone,
  MapPin,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate } from '../utils/formatters';
import { downloadSalesBillPdf } from '../utils/pdf';

export default function WhatsAppSharing() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const bill = useLiveQuery(async () => {
    if (id) {
      const found = await db.bills.get(Number(id));
      if (found) return found;
    }
    const all = await db.bills.orderBy('id').reverse().toArray();
    return all[0] || null;
  }, [id]);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [templateLang, setTemplateLang] = useState('mr');
  const [message, setMessage] = useState('');
  const [sendPdf, setSendPdf] = useState(true);
  const [sendImage, setSendImage] = useState(false);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    if (customers.length > 0 && !selectedCustomerId) {
      const match = bill?.customerId
        ? customers.find((c) => c.id === bill.customerId)
        : customers[0];
      if (match) setSelectedCustomerId(String(match.id));
    }
  }, [customers, bill, selectedCustomerId]);

  const activeCustomer = useMemo(
    () => customers.find((c) => String(c.id) === String(selectedCustomerId)) || customers[0] || null,
    [customers, selectedCustomerId]
  );

  useEffect(() => {
    if (!activeCustomer || !bill) return;
    if (templateLang === 'mr') {
      setMessage(
        `नमस्कार श्री. ${activeCustomer.name},\n\nआपल्या खरेदीचे बिल (Bill No: ${bill.billNo}) सोबत पाठवत आहोत.\n\nएकूण रक्कम: ${formatINR(bill.totalAmount, 2)}\nउधारी शिल्लक: ${formatINR(activeCustomer.udhariBalance || 0, 2)}\n\nधन्यवाद,\nNisarg Agro\nKrushi Seva Kendra, Bhadgaon`
      );
    } else {
      setMessage(
        `Hello ${activeCustomer.name},\n\nPlease find your Sales Bill (${bill.billNo}) from Nisarg Agro.\n\nBill Amount: ${formatINR(bill.totalAmount, 2)}\nPending Udhari: ${formatINR(activeCustomer.udhariBalance || 0, 2)}\n\nThank you!\nNisarg Agro, Bhadgaon`
      );
    }
  }, [activeCustomer, bill, templateLang]);

  const generatePdfFile = async () => {
    if (!bill) return;
    await downloadSalesBillPdf(bill, { customerName: activeCustomer?.name });
    addToast(`Downloaded ${bill.billNo}.pdf`);
  };

  const handleSendWhatsApp = async () => {
    if (sendPdf) await generatePdfFile();
    const phone = (activeCustomer?.mobile || '').replace(/\D/g, '');
    const waPhone = phone.length === 10 ? `91${phone}` : phone;
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    addToast(`Opening WhatsApp for ${activeCustomer?.name || 'Customer'}`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => navigate('/new-bill')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1B5E32] mb-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>New Bill</span>
          <span className="text-slate-400">&gt;</span>
          <span className="text-slate-900">Share on WhatsApp</span>
        </button>
        <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">
          Share Bill on WhatsApp
        </h1>
        <p className="text-xs text-slate-600 font-medium">
          Send Non-GST Sales Bill to customer instantly via WhatsApp with bill PDF.
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Bill Preview */}
        <div className="lg:col-span-7 bg-[#EBF3ED] rounded-2xl border border-[#DCE8DF] p-5 flex flex-col items-center gap-4">
          <div
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            className="bg-white rounded-xl border border-[#DCE8DF] shadow-md p-6 w-full max-w-[540px] transition-transform"
          >
            <div className="flex items-start justify-between border-b border-emerald-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#1B5E32] text-white flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-lime-300" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-[#19542E]">Nisarg Agro</h2>
                  <p className="text-xs font-bold text-[#2E6F44]">Krushi Seva Kendra</p>
                  <p className="text-[11px] text-slate-500">Bhadgaon, Dist. Jalgaon - 424101</p>
                </div>
              </div>
              <div className="text-right text-[10px] text-slate-500">
                <div>Seeds Lic: RJ-12345</div>
                <div>Fert. Lic: F-67890</div>
              </div>
            </div>

            <div className="bg-[#E5F3E8] text-[#1B5E32] text-center font-extrabold text-xs py-1.5 rounded-lg my-3 tracking-wider">
              SALES BILL (NON-GST)
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="space-y-0.5">
                <div className="text-slate-500">Bill To:</div>
                <div className="font-bold text-slate-900">
                  {activeCustomer?.name || bill?.customerName || 'Walk-in Customer'}
                </div>
                <div className="text-slate-600 flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <span>{activeCustomer?.mobile || '—'}</span>
                </div>
                <div className="text-slate-600 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>{activeCustomer?.village || 'Bhadgaon'}, Jalgaon</span>
                </div>
              </div>
              <div className="space-y-0.5 text-right">
                <div>
                  Bill No.: <strong>{bill?.billNo || 'NSAG-2025-01058'}</strong>
                </div>
                <div>Date: {formatDisplayDate(bill?.date)}</div>
                <div>
                  Mode:{' '}
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                    {bill?.paymentMode || 'Cash'}
                  </span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs border border-emerald-100 rounded-lg overflow-hidden">
              <thead className="bg-[#E5F3E8] text-[#112A1B]">
                <tr>
                  <th className="py-1.5 px-2.5">#</th>
                  <th className="py-1.5 px-2.5">Item Name</th>
                  <th className="py-1.5 px-2.5 text-center">Qty</th>
                  <th className="py-1.5 px-2.5 text-right">Rate (₹)</th>
                  <th className="py-1.5 px-2.5 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(bill?.items || []).map((it, i) => (
                  <tr key={i}>
                    <td className="py-1.5 px-2.5 text-slate-500">{i + 1}</td>
                    <td className="py-1.5 px-2.5 font-semibold">{it.name}</td>
                    <td className="py-1.5 px-2.5 text-center">
                      {it.qty} {it.unit}
                    </td>
                    <td className="py-1.5 px-2.5 text-right">{it.rate}</td>
                    <td className="py-1.5 px-2.5 text-right font-bold">{formatINR(it.amount, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <div className="mt-3 flex justify-end">
              <div className="w-56 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Sub Total</span>
                  <span className="font-semibold">{formatINR(bill?.subtotal || 0, 2)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatINR(bill?.discount || 0, 2)}</span>
                </div>
                <div className="flex justify-between bg-[#E5F3E8] px-2.5 py-1 rounded font-extrabold text-[#112A1B]">
                  <span>Total Amount</span>
                  <span>{formatINR(bill?.totalAmount || 0, 2)}</span>
                </div>
                <div className="flex justify-between bg-red-50 px-2.5 py-1 rounded font-bold text-red-600">
                  <span>Udhari Balance</span>
                  <span>{formatINR(activeCustomer?.udhariBalance || 0, 2)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
              <span className="italic font-semibold text-[#1B5E32]">Thank You!</span>
              <span>उत्तम शेतीसाठी, विश्वासार्ह सेवा !</span>
            </div>
          </div>

          {/* Zoom Bar */}
          <div className="flex items-center gap-2 bg-white border border-[#DCE8DF] rounded-xl px-3 py-1.5 text-xs shadow-2xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(75, z - 10))}
              className="p-1 hover:bg-emerald-50 rounded cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold px-2">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(120, z + 10))}
              className="p-1 hover:bg-emerald-50 rounded cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Send via WhatsApp Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE8DF] p-5 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-[#112A1B]">Send via WhatsApp</h2>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Select Customer <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold focus:outline-none focus:border-[#1B5E32]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.mobile})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700">Message (Editable)</label>
              <select
                value={templateLang}
                onChange={(e) => setTemplateLang(e.target.value)}
                className="px-2.5 py-1 border border-[#D7E4DB] rounded-lg bg-emerald-50 text-[#1B5E32] font-bold text-[11px] cursor-pointer"
              >
                <option value="mr">Template: मराठी</option>
                <option value="en">Template: English</option>
              </select>
            </div>
            <textarea
              rows={8}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 border border-emerald-300 bg-[#F7FCF8] rounded-xl text-xs leading-relaxed focus:outline-none focus:border-[#1B5E32]"
            />
            <div className="text-right text-[11px] text-slate-400 mt-0.5">
              {message.length} / 500
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-slate-800">Share Options</div>
            <label className="flex items-center gap-3 p-2.5 rounded-xl border border-[#DCE8DF] cursor-pointer hover:bg-emerald-50/40">
              <input
                type="checkbox"
                checked={sendPdf}
                onChange={(e) => setSendPdf(e.target.checked)}
                className="w-4 h-4 accent-[#1B5E32]"
              />
              <FileText className="w-5 h-5 text-red-600" />
              <div className="flex-1">
                <div className="font-bold text-slate-900">Send Bill PDF</div>
                <div className="text-[11px] text-slate-500">Bill ({bill?.billNo || 'SalesBill'}.pdf)</div>
              </div>
            </label>
            <label className="flex items-center gap-3 p-2.5 rounded-xl border border-[#DCE8DF] cursor-pointer hover:bg-emerald-50/40">
              <input
                type="checkbox"
                checked={sendImage}
                onChange={(e) => setSendImage(e.target.checked)}
                className="w-4 h-4 accent-[#1B5E32]"
              />
              <ImageIcon className="w-5 h-5 text-emerald-600" />
              <div className="flex-1">
                <div className="font-bold text-slate-900">Send Bill Image</div>
                <div className="text-[11px] text-slate-500">(JPG/PNG)</div>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={generatePdfFile}
              className="py-2.5 px-4 border border-[#D7E4DB] hover:bg-emerald-50 rounded-xl font-bold text-[#1B5E32] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview PDF</span>
            </button>
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="py-2.5 px-4 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send on WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

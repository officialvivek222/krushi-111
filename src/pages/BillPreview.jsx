import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CheckCircle2,
  Printer,
  FileDown,
  X,
  FileText,
  Receipt,
  Globe,
  Leaf,
  MapPin,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate, numberToIndianWords } from '../utils/formatters';
import { downloadSalesBillPdf } from '../utils/pdf';

export default function BillPreview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const bill = useLiveQuery(async () => {
    if (id) {
      const found = await db.bills.get(Number(id));
      if (found) return found;
    }
    const all = await db.bills.orderBy('id').reverse().toArray();
    return all[0] || null;
  }, [id]);

  const [printType, setPrintType] = useState('a4'); // 'a4' | 'thermal'
  const [billLang, setBillLang] = useState('en'); // 'en' | 'mr'
  const [orientation, setOrientation] = useState('portrait');
  const [saveAsPdfOpt, setSaveAsPdfOpt] = useState(true);
  const [autoPrintOpt, setAutoPrintOpt] = useState(false);

  const handleSavePdf = useCallback(async () => {
    if (!bill) return;
    await downloadSalesBillPdf(bill, { orientation });
    addToast(`Saved ${bill.billNo}.pdf`);
  }, [bill, orientation, addToast]);

  const handlePrint = useCallback(() => {
    if (saveAsPdfOpt) {
      // Trigger browser print dialog cleanly
      window.print();
    } else {
      window.print();
    }
  }, [saveAsPdfOpt]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'F5') {
        e.preventDefault();
        handlePrint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrint]);

  if (!bill) {
    return (
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-10 text-center">
        <p className="text-slate-600 font-medium">No bill found.</p>
        <button
          type="button"
          onClick={() => navigate('/new-bill')}
          className="mt-4 px-5 py-2 bg-[#1B5E32] text-white rounded-lg text-sm font-bold cursor-pointer"
        >
          Go to New Bill
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Success Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#112A1B]">
              {billLang === 'mr' ? 'बिल यशस्वीरित्या तयार झाले!' : 'Bill Generated Successfully!'}
            </h1>
            <p className="text-xs text-slate-600 font-medium">
              Bill No. : <strong className="text-slate-900">{bill.billNo}</strong> &nbsp;|&nbsp; Date :{' '}
              {formatDisplayDate(bill.date)} &nbsp;|&nbsp; Time : {bill.time || '11:32 AM'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/whatsapp-share/${bill.id}`)}
            className="px-4 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#1B5E32]" />
            <span>Print Bill</span>
          </button>
          <button
            type="button"
            onClick={handleSavePdf}
            className="px-4 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-[#1B5E32]" />
            <span>Save as PDF</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/new-bill')}
            className="px-4 py-2 bg-white hover:bg-red-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-600" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Printable Bill Area */}
        <div className="lg:col-span-8 flex justify-center">
          <div
            className={`print-only-container bg-white rounded-2xl border border-[#DCE8DF] shadow-md p-6 w-full transition-all ${
              printType === 'thermal' ? 'max-w-[360px] print-thermal' : 'max-w-full'
            }`}
          >
            {/* Shop Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE8DF] pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-[#1B5E32] text-white flex flex-col items-center justify-center relative shrink-0">
                  <Leaf className="w-4 h-4 text-lime-300 absolute top-1.5" />
                  <span className="text-2xl font-extrabold mt-2">NA</span>
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-[#19542E] leading-tight">
                    {billLang === 'mr' ? 'निसर्ग अ‍ॅग्रो' : 'Nisarg Agro'}
                  </h2>
                  <p className="text-sm font-bold text-[#2E6F44]">
                    {billLang === 'mr' ? 'कृषी सेवा केंद्र' : 'Krushi Seva Kendra'}
                  </p>
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-[#1B5E32]" />
                    <span>Bhadgaon, Jalgaon, Maharashtra - 424101</span>
                  </p>
                </div>
              </div>

              {printType === 'a4' && (
                <div className="text-right text-[11px] text-slate-600 space-y-0.5">
                  <div>
                    Licence No. (Seeds) : <strong className="text-slate-900">RJ-12345</strong>
                  </div>
                  <div>
                    Licence No. (Fertilizer) : <strong className="text-slate-900">F-67890</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="text-center my-2.5">
              <div className="text-xs font-semibold text-slate-600 mb-1.5">
                {billLang === 'mr' ? 'बियाणे  |  खते  |  कीटकनाशके' : 'Seeds  |  Fertilizers  |  Pesticides'}
              </div>
              <span className="inline-block bg-[#1B5E32] text-white text-sm font-extrabold px-10 py-1 rounded-full tracking-wider">
                {billLang === 'mr' ? 'विक्री बिल (SALES BILL)' : 'SALES BILL'}
              </span>
            </div>

            {/* Bill & Customer Meta */}
            <div className="grid grid-cols-2 gap-3 text-xs py-3 border-b border-slate-100">
              <div className="space-y-1">
                <div>
                  <span className="text-slate-500 inline-block w-16">Bill No.</span>
                  <strong className="text-slate-900">: {bill.billNo}</strong>
                </div>
                <div>
                  <span className="text-slate-500 inline-block w-16">Date</span>
                  <span className="text-slate-800">: {formatDisplayDate(bill.date)}</span>
                </div>
                <div>
                  <span className="text-slate-500 inline-block w-16">Time</span>
                  <span className="text-slate-800">: {bill.time || '11:32 AM'}</span>
                </div>
              </div>
              <div className="space-y-1">
                <div>
                  <span className="text-slate-500 inline-block w-20">Customer</span>
                  <strong className="text-slate-900">: {bill.customerName || 'Walk-in Customer'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 inline-block w-20">Mobile</span>
                  <span className="text-slate-800">: {bill.customerMobile || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 inline-block w-20">Payment</span>
                  <span className="text-slate-800 font-semibold">: {bill.paymentMode}</span>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="my-3 overflow-hidden rounded-lg border border-[#DCE8DF]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#1B5E32] text-white">
                  <tr>
                    <th className="py-2 px-3 w-10">#</th>
                    <th className="py-2 px-3">{billLang === 'mr' ? 'वस्तूचे नाव' : 'Item Name'}</th>
                    <th className="py-2 px-3 text-center">{billLang === 'mr' ? 'नग' : 'Qty'}</th>
                    <th className="py-2 px-3 text-right">{billLang === 'mr' ? 'दर (₹)' : 'Rate (₹)'}</th>
                    <th className="py-2 px-3 text-right">{billLang === 'mr' ? 'रक्कम (₹)' : 'Amount (₹)'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(bill.items || []).map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 text-slate-600">{idx + 1}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {billLang === 'mr'
                          ? `${item.marathiName || item.name} (${item.name})`
                          : `${item.name}${item.marathiName ? ` (${item.marathiName})` : ''}`}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {item.qty} {item.unit}
                      </td>
                      <td className="py-2 px-3 text-right">{item.rate}</td>
                      <td className="py-2 px-3 text-right font-bold">{item.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Section */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch pt-2">
              <div className="sm:col-span-5 bg-[#F2F8F4] border border-[#DCE8DF] rounded-xl p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">Discount</span>
                  <span>: {formatINR(bill.discount || 0, 2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">Concession</span>
                  <span>: {formatINR(bill.concession || 0, 2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">Round Off</span>
                  <span>: {formatINR(bill.roundOff || 0, 2)}</span>
                </div>
              </div>

              <div className="sm:col-span-7 flex flex-col justify-between">
                <div className="bg-[#1B5E32] text-white rounded-xl px-4 py-2.5 flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {billLang === 'mr' ? 'एकूण रक्कम' : 'Total Amount'}
                  </span>
                  <span className="text-2xl font-extrabold">{formatINR(bill.totalAmount)}</span>
                </div>
                <div className="text-[11px] text-slate-600 text-center mt-1.5 font-medium">
                  ({numberToIndianWords(bill.totalAmount)})
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-5 pt-3 border-t border-slate-200 text-center space-y-2">
              <p className="text-xs italic font-semibold text-slate-700">
                {billLang === 'mr' ? 'खरेदी केल्याबद्दल धन्यवाद!' : 'Thank you for shopping with us!'}
              </p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <Leaf className="w-3 h-3 text-[#1B5E32]" />
                  Nisarg Agro &nbsp;|&nbsp; Bhadgaon, Jalgaon
                </span>
                <span>Powered by Rootmile Technologies</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Print Options Panel */}
        <div className="no-print lg:col-span-4 space-y-3">
          <div className="bg-white rounded-2xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
            <div className="bg-[#1B5E32] text-white px-4 py-2.5 font-bold text-sm">
              Print Options
            </div>
            <div className="p-4 space-y-4 text-xs">
              {/* Print Type */}
              <div>
                <div className="font-bold text-slate-800 mb-2">Select Print Type</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPrintType('a4')}
                    className={`p-3 rounded-xl border text-center cursor-pointer transition-all ${
                      printType === 'a4'
                        ? 'border-[#1B5E32] bg-emerald-50 text-[#1B5E32] font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <FileText className="w-6 h-6 mx-auto mb-1" />
                    <div>A4 Print</div>
                    <div className="text-[10px] font-normal text-slate-500">(Plain Paper)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintType('thermal')}
                    className={`p-3 rounded-xl border text-center cursor-pointer transition-all ${
                      printType === 'thermal'
                        ? 'border-[#1B5E32] bg-emerald-50 text-[#1B5E32] font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Receipt className="w-6 h-6 mx-auto mb-1" />
                    <div>Thermal Print</div>
                    <div className="text-[10px] font-normal text-slate-500">(80mm)</div>
                  </button>
                </div>
              </div>

              {/* Bill Language */}
              <div>
                <div className="font-bold text-slate-800 mb-2">Bill Language</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setBillLang('en')}
                    className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
                      billLang === 'en'
                        ? 'border-[#1B5E32] bg-emerald-50 text-[#1B5E32] font-bold'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>English</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillLang('mr')}
                    className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
                      billLang === 'mr'
                        ? 'border-[#1B5E32] bg-emerald-50 text-[#1B5E32] font-bold'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <span>मराठी</span>
                    <span>Marathi</span>
                  </button>
                </div>
              </div>

              {/* Paper Orientation */}
              <div>
                <div className="font-bold text-slate-800 mb-2">Paper Orientation</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {['portrait', 'landscape'].map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => setOrientation(ori)}
                      className={`py-2 px-3 rounded-xl border capitalize cursor-pointer ${
                        orientation === ori
                          ? 'border-[#1B5E32] bg-emerald-50 text-[#1B5E32] font-bold'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional Options */}
              <div className="space-y-2 pt-1">
                <div className="font-bold text-slate-800">Additional Options</div>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={saveAsPdfOpt}
                    onChange={(e) => setSaveAsPdfOpt(e.target.checked)}
                    className="w-4 h-4 accent-[#1B5E32] rounded"
                  />
                  <span>Save Bill as PDF</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoPrintOpt}
                    onChange={(e) => setAutoPrintOpt(e.target.checked)}
                    className="w-4 h-4 accent-[#1B5E32] rounded"
                  />
                  <span>Auto Print After Save</span>
                </label>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/whatsapp-share/${bill.id}`)}
            className="px-4 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="w-full py-3.5 bg-[#1B5E32] hover:bg-[#144726] text-white font-extrabold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Now (F5)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

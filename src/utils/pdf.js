import { formatDisplayDate, numberToIndianWords } from './formatters';

/**
 * On-demand Non-GST Sales Bill PDF generator (loads jsPDF & autotable only when invoked)
 */
export async function downloadSalesBillPdf(bill, { orientation = 'portrait', customerName } = {}) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({
    orientation: orientation === 'landscape' ? 'l' : 'p',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFillColor(27, 94, 50);
  doc.rect(14, 12, 182, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Nisarg Agro - Krushi Seva Kendra', 20, 21);
  doc.setFontSize(9);
  doc.text('Bhadgaon, Jalgaon, Maharashtra - 424101 | Non-GST Sales Bill', 20, 27);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(`Bill No: ${bill.billNo}`, 14, 38);
  doc.text(`Date: ${formatDisplayDate(bill.date)}  Time: ${bill.time || '11:30 AM'}`, 14, 44);
  doc.text(`Customer: ${customerName || bill.customerName || 'Walk-in Customer'}`, 120, 38);
  doc.text(`Mobile: ${bill.customerMobile || '—'}`, 120, 44);
  doc.text(`Payment Mode: ${bill.paymentMode}`, 120, 50);

  autoTable(doc, {
    startY: 56,
    head: [['#', 'Item Name', 'Qty', 'Rate (Rs.)', 'Amount (Rs.)']],
    body: (bill.items || []).map((item, i) => [
      i + 1,
      item.name,
      `${item.qty} ${item.unit || ''}`,
      item.rate,
      item.amount,
    ]),
    headStyles: { fillColor: [27, 94, 50] },
  });

  const finalY = doc.lastAutoTable.finalY + 8;
  doc.setFontSize(10);
  doc.text(`Discount: Rs. ${bill.discount || 0}`, 14, finalY);
  doc.text(`Concession: Rs. ${bill.concession || 0}`, 14, finalY + 6);
  doc.text(`Round Off: Rs. ${bill.roundOff || 0}`, 14, finalY + 12);
  doc.setFontSize(13);
  doc.text(`Total Amount: Rs. ${bill.totalAmount}`, 130, finalY + 4);
  doc.setFontSize(9);
  doc.text(`(${numberToIndianWords(bill.totalAmount)})`, 14, finalY + 20);
  doc.text('Thank you for shopping with us! | Powered by Rootmile Technologies', 14, finalY + 30);

  doc.save(`${bill.billNo || 'SalesBill'}.pdf`);
}

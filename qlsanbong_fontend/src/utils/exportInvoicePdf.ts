export interface InvoicePdfOrder {
  id: number;
  ma_don?: string;
  ten_co_so?: string;
  dia_chi_co_so?: string;
  ten_san?: string;
  ten_loai?: string;
  ngay_da?: string;
  gio_bat_dau?: string;
  gio_ket_thuc?: string;
  ghi_chu?: string;
  ten_khach_hang?: string;
  so_dien_thoai?: string;
  email?: string;
  trang_thai?: string;
  phuong_thuc?: string;
  tien_san?: number;
  tien_giam_gia?: number;
  ma_voucher?: string;
  tong_tien?: number;
  tien_coc?: number;
  tien_da_nhan?: number;
  tien_thieu?: number;
  dich_vu_list?: Array<{
    ten_dich_vu?: string;
    so_luong?: number;
    don_gia?: number;
    thanh_tien?: number;
  }>;
}

const fmtCurrency = (val?: number) =>
  `${Number(val || 0).toLocaleString('vi-VN')} đ`;

const fmtDate = (val?: string) => {
  if (!val) return '-';
  const clean = String(val).substring(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return clean;
};

const fmtStatus = (status?: string) => {
  const s = (status || '').toUpperCase();
  if (s === 'DA_THANH_TOAN' || s === 'HOAN_THANH' || s === 'KET_THUC') return 'Đã thanh toán';
  if (s === 'DA_COC') return 'Đã đặt cọc';
  if (s === 'DA_HUY' || s === 'DA_HUY_DON') return 'Đã hủy';
  if (s === 'DANG_DA') return 'Đang thi đấu';
  return 'Chưa thanh toán';
};

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function buildPdfFromJpeg(jpegBytes: Uint8Array, imgWidth: number, imgHeight: number): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;
  const offsets: number[] = [0];

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  offsets.push(offset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(offset);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page (A4: 595.28 x 841.89 pt)
  offsets.push(offset);
  pushStr(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
  );

  // 4: Image XObject
  offsets.push(offset);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  const contentStream = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n';
  offsets.push(offset);
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // Cross-reference table
  const xrefOffset = offset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const merged = new Uint8Array(totalLength);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return new Blob([merged], { type: 'application/pdf' });
}

export function downloadOrderInvoicePdf(order: InvoicePdfOrder): void {
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const maDon = order.ma_don || `DDS-${order.id}`;
  const isFullyPaid =
    order.trang_thai === 'DA_THANH_TOAN' ||
    order.trang_thai === 'HOAN_THANH' ||
    order.trang_thai === 'KET_THUC';
  const tongTien = Number(order.tong_tien || 0);
  const daNhan = isFullyPaid ? tongTien : Number(order.tien_da_nhan || 0);
  const conThieu = isFullyPaid ? 0 : Number(order.tien_thieu ?? Math.max(0, tongTien - daNhan));
  const tienCoc = Number(order.tien_coc ?? Math.round(tongTien * 0.3));
  const dichVuList = Array.isArray(order.dich_vu_list) ? order.dich_vu_list : [];
  const tongDichVu = dichVuList.reduce(
    (s, dv) => s + Number(dv.thanh_tien ?? Number(dv.so_luong || 0) * Number(dv.don_gia || 0)),
    0
  );
  const giamGia = Number(order.tien_giam_gia || 0);
  const tienSan = Number(order.tien_san ?? Math.max(0, tongTien + giamGia - tongDichVu));

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Top Accent Bar
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, width, 24);

  const padX = 84;
  const rightX = width - padX;
  let y = 96;

  // Brand + Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SPORT247', padX, y);

  ctx.fillStyle = '#059669';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('HỆ THỐNG ĐẶT SÂN THỂ THAO 24/7', padX, y + 34);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('HÓA ĐƠN ĐẶT SÂN', rightX, y);
  ctx.fillStyle = '#475569';
  ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Mã đơn: ${maDon}`, rightX, y + 36);
  ctx.fillText(`Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, rightX, y + 66);
  ctx.textAlign = 'left';

  y += 108;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(rightX, y);
  ctx.stroke();

  // Section 1: Match & Facility Info
  y += 42;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX, y, rightX - padX, 270, 18);
  ctx.fill();
  ctx.stroke();

  let boxY = y + 44;
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('THÔNG TIN SÂN & CƠ SỞ', padX + 28, boxY);

  boxY += 42;
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(order.ten_co_so || 'Cơ sở Sport247', padX + 28, boxY);

  boxY += 32;
  ctx.fillStyle = '#475569';
  ctx.font = '500 20px "Segoe UI", Arial, sans-serif';
  boxY = drawWrappedText(ctx, `Địa chỉ: ${order.dia_chi_co_so || 'Đang cập nhật'}`, padX + 28, boxY, rightX - padX - 56, 28);

  boxY += 14;
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Sân: ${order.ten_san || '-'}${order.ten_loai ? ` (${order.ten_loai})` : ''}`, padX + 28, boxY);
  ctx.fillText(`Ngày: ${fmtDate(order.ngay_da)}`, padX + 540, boxY);

  boxY += 36;
  const gbd = (order.gio_bat_dau || '').substring(0, 5);
  const gkt = (order.gio_ket_thuc || '').substring(0, 5);
  ctx.fillText(`Khung giờ: ${gbd} - ${gkt}`, padX + 28, boxY);
  ctx.fillText(`Trạng thái: ${fmtStatus(order.trang_thai)}`, padX + 540, boxY);

  // Section 2: Customer Info
  y += 305;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(padX, y, rightX - padX, 175, 18);
  ctx.fill();
  ctx.stroke();

  let custY = y + 44;
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('THÔNG TIN KHÁCH HÀNG', padX + 28, custY);

  custY += 42;
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Khách hàng: ${order.ten_khach_hang || 'Khách hàng'}`, padX + 28, custY);
  ctx.fillText(`Số điện thoại: ${order.so_dien_thoai || '-'}`, padX + 540, custY);

  custY += 38;
  ctx.fillText(`Email: ${order.email || '-'}`, padX + 28, custY);
  if (order.ghi_chu) {
    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`Ghi chú: ${String(order.ghi_chu).substring(0, 48)}`, padX + 540, custY);
  }

  // Section 3: Line Items Table
  y += 215;
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CHI TIẾT THANH TOÁN', padX, y);

  y += 22;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(padX, y, rightX - padX, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('HẠNG MỤC', padX + 24, y + 31);
  ctx.textAlign = 'center';
  ctx.fillText('SỐ LƯỢNG', padX + 680, y + 31);
  ctx.textAlign = 'right';
  ctx.fillText('THÀNH TIỀN', rightX - 24, y + 31);
  ctx.textAlign = 'left';

  y += 48;
  const rows: Array<{ name: string; qty: string; amount: string }> = [
    {
      name: `Tiền thuê sân (${order.ten_san || 'Sân'} • ${gbd} - ${gkt})`,
      qty: '1',
      amount: fmtCurrency(tienSan),
    },
  ];

  dichVuList.forEach((dv) => {
    const qty = Number(dv.so_luong || 1);
    const total = Number(dv.thanh_tien ?? qty * Number(dv.don_gia || 0));
    rows.push({
      name: `Dịch vụ: ${dv.ten_dich_vu || 'Dịch vụ kèm theo'}`,
      qty: String(qty),
      amount: fmtCurrency(total),
    });
  });

  if (giamGia > 0) {
    rows.push({
      name: `Ưu đãi / Voucher${order.ma_voucher ? ` (${order.ma_voucher})` : ''}`,
      qty: '1',
      amount: `- ${fmtCurrency(giamGia)}`,
    });
  }

  rows.forEach((row, index) => {
    ctx.fillStyle = index % 2 === 0 ? '#ffffff' : '#f8fafc';
    ctx.fillRect(padX, y, rightX - padX, 54);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, y + 54);
    ctx.lineTo(rightX, y + 54);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 21px "Segoe UI", Arial, sans-serif';
    ctx.fillText(row.name.substring(0, 56), padX + 24, y + 35);
    ctx.textAlign = 'center';
    ctx.fillText(row.qty, padX + 680, y + 35);
    ctx.textAlign = 'right';
    ctx.fillText(row.amount, rightX - 24, y + 35);
    ctx.textAlign = 'left';
    y += 54;
  });

  // Summary Box
  y += 36;
  const sumX = padX + 460;
  const sumHeight = conThieu > 0 ? 210 : 166;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sumX, y, rightX - sumX, sumHeight, 16);
  ctx.fill();
  ctx.stroke();

  let sy = y + 44;
  const drawSummaryRow = (label: string, value: string, color = '#0f172a', bold = false) => {
    ctx.fillStyle = '#475569';
    ctx.font = bold ? 'bold 24px "Segoe UI", Arial, sans-serif' : '600 21px "Segoe UI", Arial, sans-serif';
    ctx.fillText(label, sumX + 24, sy);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = bold ? 'bold 26px "Segoe UI", Arial, sans-serif' : 'bold 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText(value, rightX - 24, sy);
    ctx.textAlign = 'left';
    sy += 44;
  };

  drawSummaryRow('Tổng tiền thanh toán:', fmtCurrency(tongTien), '#059669', true);
  drawSummaryRow('Tiền cọc quy định:', fmtCurrency(tienCoc), '#0f766e');
  drawSummaryRow('Đã thanh toán:', fmtCurrency(daNhan), '#059669');
  if (conThieu > 0) {
    drawSummaryRow('Còn thiếu:', fmtCurrency(conThieu), '#d97706');
  }

  // Footer
  const footerY = height - 120;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 30);
  ctx.lineTo(rightX, footerY - 30);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Cảm ơn quý khách đã tin tưởng và đặt sân tại Sport247!', width / 2, footerY + 10);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Hóa đơn điện tử được xuất trực tiếp từ hệ thống quản lý sân thể thao Sport247.', width / 2, footerY + 44);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const jpegBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    jpegBytes[i] = binary.charCodeAt(i);
  }

  const pdfBlob = buildPdfFromJpeg(jpegBytes, width, height);
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HoaDon_${maDon}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

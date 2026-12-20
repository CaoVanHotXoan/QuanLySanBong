import nodemailer from 'nodemailer';
import memoryCache from './cacheService';
import { sql, poolPromise } from '../config/db';

export interface ContactEmailPayload {
  ho_ten: string;
  email?: string | null;
  so_dien_thoai: string;
  tieu_de?: string | null;
  noi_dung: string;
}

export interface ContactReplyPayload {
  toEmail?: string | null;
  customerName: string;
  customerPhone?: string | null;
  originalSubject?: string | null;
  originalMessage: string;
  replySubject?: string | null;
  replyMessage: string;
}

/**
 * Khởi tạo Transporter gửi mail qua SMTP Gmail
 */
const createTransporter = () => {
  const host = process.env.MAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.MAIL_PORT || '587', 10);
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASSWORD;

  if (!user || !pass) {
    console.warn('⚠️ Cảnh báo: MAIL_USER hoặc MAIL_PASSWORD chưa được cấu hình trong .env!');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true cho port 465, false cho 587
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

/**
 * Kiểm tra trạng thái Bật / Tắt dịch vụ gửi Gmail SMTP
 * 1. Kiểm tra biến môi trường .env (Kill-switch khẩn cấp)
 * 2. Kiểm tra Cache RAM (60s)
 * 3. Truy vấn Stored Procedure sp_LayGiaTriCauHinh từ CSDL
 */
export const isMailServiceEnabled = async (): Promise<boolean> => {
  // 1. Kiểm tra biến .env trước (Kill-Switch khẩn cấp)
  if (process.env.MAIL_ENABLED === 'false' || process.env.MAIL_ENABLED === '0') {
    return false;
  }

  // 2. Kiểm tra Cache RAM (60s)
  const cached = memoryCache.get<boolean>('GMAIL_SMTP_ENABLED');
  if (cached !== null && cached !== undefined) {
    return cached;
  }

  // 3. Truy vấn Stored Procedure sp_LayGiaTriCauHinh
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('ma_cau_hinh', sql.VarChar(50), 'GMAIL_SMTP_ENABLED')
      .execute('sp_LayGiaTriCauHinh');

    const row = result.recordset && result.recordset[0];
    const isEnabled = row ? (row.gia_tri === '1' || row.gia_tri === 'true') : true;

    // Lưu vào cache 60 giây
    memoryCache.set('GMAIL_SMTP_ENABLED', isEnabled, 60);
    return isEnabled;
  } catch (err: any) {
    console.warn('⚠️ Lỗi kiểm tra cấu hình mail từ DB, mặc định fallback sang .env:', err.message);
    return process.env.MAIL_ENABLED !== 'false';
  }
};

/**
 * Gửi email thông báo liên hệ mới tới Quản trị viên (Gmail)
 */
export const sendContactEmailToAdmin = async (payload: ContactEmailPayload): Promise<boolean> => {
  try {
    const mailEnabled = await isMailServiceEnabled();
    if (!mailEnabled) {
      console.log(`ℹ️ [MAIL SERVICE TẮT] Bỏ qua gửi email thông báo liên hệ tới Admin.`);
      return true;
    }

    const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.MAIL_USER || 'xoancao2.0@gmail.com';
    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const transporter = createTransporter();

    const formattedTime = new Date().toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    const subject = `⚽ [Sport247] Liên hệ mới từ: ${payload.ho_ten} - ${payload.tieu_de || 'Đặt sân / Góp ý'}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 28px 24px; text-align: center; border-bottom: 4px solid #10b981; }
          .logo { font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: 1px; }
          .logo span { color: #10b981; }
          .subtitle { color: #94a3b8; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 1.5px; }
          .body { padding: 28px 24px; }
          .badge { display: inline-block; background-color: #d1fae5; color: #065f46; font-size: 12px; font-weight: bold; padding: 4px 12px; border-radius: 20px; margin-bottom: 16px; }
          .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .info-table td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
          .info-table td.label { font-weight: bold; color: #64748b; width: 35%; }
          .info-table td.value { color: #0f172a; font-weight: 600; }
          .content-box { background: #f8fafc; border-left: 4px solid #10b981; border-radius: 8px; padding: 16px; font-size: 14px; line-height: 1.6; color: #334155; margin-top: 16px; word-break: break-word; }
          .action-btn { display: inline-block; background-color: #10b981; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 14px; margin-top: 24px; }
          .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">SPORT<span>247</span></div>
            <div class="subtitle">Hệ Thống Quản Lý Đặt Sân Thể Thao</div>
          </div>
          <div class="body">
            <div class="badge">📩 LIÊN HỆ & YÊU CẦU MỚI</div>
            <h2 style="margin: 0 0 16px 0; font-size: 20px; color: #0f172a;">Có khách hàng vừa gửi thông tin liên hệ:</h2>
            
            <table class="info-table">
              <tr>
                <td class="label">👤 Họ và tên:</td>
                <td class="value">${payload.ho_ten}</td>
              </tr>
              <tr>
                <td class="label">📞 Số điện thoại:</td>
                <td class="value"><a href="tel:${payload.so_dien_thoai}" style="color: #10b981; text-decoration: none;">${payload.so_dien_thoai}</a></td>
              </tr>
              <tr>
                <td class="label">✉️ Email:</td>
                <td class="value">${payload.email ? `<a href="mailto:${payload.email}" style="color: #2563eb; text-decoration: none;">${payload.email}</a>` : '<em>(Không cung cấp)</em>'}</td>
              </tr>
              <tr>
                <td class="label">📌 Chủ đề:</td>
                <td class="value">${payload.tieu_de || 'Đặt sân sự kiện / Giải đấu'}</td>
              </tr>
              <tr>
                <td class="label">⏰ Thời gian gửi:</td>
                <td class="value">${formattedTime}</td>
              </tr>
            </table>

            <div style="font-weight: bold; font-size: 14px; color: #0f172a; margin-top: 16px;">📝 Nội dung chi tiết:</div>
            <div class="content-box">
              ${payload.noi_dung.replace(/\n/g, '<br/>')}
            </div>

            <div style="text-align: center;">
              <a href="tel:${payload.so_dien_thoai}" class="action-btn">📞 Gọi Điện Tư Vấn Ngay</a>
            </div>
          </div>
          <div class="footer">
            Email tự động được gửi từ hệ thống Sport247 • Biên Hòa - Đồng Nai<br/>
            Vui lòng đăng nhập trang Dashboard Quản trị để theo dõi & cập nhật trạng thái xử lý.
          </div>
        </div>
      </body>
      </html>
    `;

    const info = await transporter.sendMail({
      from: mailFrom,
      to: adminEmail,
      subject,
      html: htmlContent,
    });

    console.log(`✅ Đã gửi email thông báo liên hệ tới Admin (${adminEmail}): messageId = ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error('❌ Lỗi khi gửi email qua Gmail SMTP:', error.message);
    return false;
  }
};

/**
 * Gửi email phản hồi cho khách hàng. Nếu gửi thất bại (email không tồn tại), tự động gửi bản sao về Gmail của Admin.
 */
export const sendContactReplyEmail = async (payload: ContactReplyPayload): Promise<{
  success: boolean;
  sentToCustomer: boolean;
  sentToAdminFallback: boolean;
  message: string;
}> => {
  const mailEnabled = await isMailServiceEnabled();
  if (!mailEnabled) {
    console.log(`ℹ️ [MAIL SERVICE TẮT] Bỏ qua gửi email phản hồi tới khách (${payload.toEmail || 'Không có email'})`);
    return {
      success: true,
      sentToCustomer: false,
      sentToAdminFallback: false,
      message: 'Đã lưu phản hồi thành công (Dịch vụ gửi Gmail đang tạm tắt theo cấu hình).'
    };
  }

  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.MAIL_USER || 'xoancao2.0@gmail.com';
  const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
  const transporter = createTransporter();

  const formattedTime = new Date().toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  const subject = payload.replySubject || `⚽ [Sport247] Phản hồi yêu cầu: ${payload.originalSubject || 'Liên hệ tư vấn đặt sân'}`;

  // Kiểm tra nếu khách hàng có email hợp lệ
  const customerEmail = payload.toEmail ? payload.toEmail.trim() : '';
  const hasValidEmailFormat = customerEmail && customerEmail.includes('@') && customerEmail.includes('.');

  if (hasValidEmailFormat) {
    try {
      const customerHtml = `
        <!DOCTYPE html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
            .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 28px 24px; text-align: center; border-bottom: 4px solid #10b981; }
            .logo { font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: 1px; }
            .logo span { color: #10b981; }
            .subtitle { color: #94a3b8; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 1.5px; }
            .body { padding: 28px 24px; }
            .greeting { font-size: 16px; font-weight: bold; color: #0f172a; margin-bottom: 16px; }
            .reply-box { background: #f0fdf4; border-left: 4px solid #10b981; border-radius: 8px; padding: 18px; font-size: 15px; line-height: 1.7; color: #064e3b; margin: 16px 0; word-break: break-word; font-weight: 500; }
            .quote-box { background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 14px; font-size: 13px; color: #64748b; margin-top: 20px; line-height: 1.5; }
            .action-btn { display: inline-block; background-color: #10b981; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 14px; margin-top: 20px; }
            .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; line-height: 1.6; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">SPORT<span>247</span></div>
              <div class="subtitle">Ban Quản Lý Trung Tâm Thể Thao Sport247</div>
            </div>
            <div class="body">
              <div class="greeting">Kính gửi quý khách ${payload.customerName},</div>
              <p style="font-size: 14px; color: #334155; line-height: 1.6;">
                Cảm ơn quý khách đã gửi thông tin liên hệ và quan tâm đến dịch vụ sân bóng của Sport247. Ban quản lý xin gửi phản hồi giải đáp yêu cầu của quý khách như sau:
              </p>

              <div class="reply-box">
                ${payload.replyMessage.replace(/\n/g, '<br/>')}
              </div>

              <p style="font-size: 14px; color: #334155; line-height: 1.6;">
                Nếu quý khách cần hỗ trợ thêm thông tin hoặc muốn giữ sân thi đấu trực tiếp, vui lòng liên hệ trực tiếp với chúng tôi qua Hotline hoặc truy cập website Sport247.
              </p>

              <div style="text-align: center;">
                <a href="https://sport247.vn" class="action-btn">⚽ Truy Cập Đặt Sân Online</a>
              </div>

              <div class="quote-box">
                <strong>📌 Trích dẫn nội dung thư của quý khách:</strong><br/>
                <em>"${payload.originalMessage}"</em>
              </div>
            </div>
            <div class="footer">
              <strong>Trung Tâm Thể Thao Sport247</strong><br/>
              📍 Địa chỉ: Biên Hòa - Đồng Nai • 📞 Hotline: 0816344504 • ✉️ Email: sinhvienxoan@gmail.com<br/>
              Hệ thống quản lý đặt sân thể thao tự động 24/7
            </div>
          </div>
        </body>
        </html>
      `;

      const info = await transporter.sendMail({
        from: mailFrom,
        to: customerEmail,
        subject,
        html: customerHtml,
      });

      console.log(`✅ Đã gửi email phản hồi tới khách hàng (${customerEmail}): messageId = ${info.messageId}`);
      return {
        success: true,
        sentToCustomer: true,
        sentToAdminFallback: false,
        message: `Đã gửi email phản hồi thành công đến hòm thư của khách hàng (${customerEmail})!`
      };
    } catch (sendError: any) {
      console.warn(`⚠️ Gửi tới khách hàng (${customerEmail}) thất bại: ${sendError.message}. Đang gửi bản sao về Gmail của Admin...`);
    }
  }

  // --- TRƯỜNG HỢP GỬI CHO KHÁCH THẤT BẠI HOẶC KHÔNG CÓ EMAIL: GỬI VỀ CHO ADMIN ---
  try {
    const adminFallbackSubject = `⚠️ [Sport247 - Bản sao phản hồi] Không gửi được đến khách: ${payload.customerName} (${payload.toEmail || 'Không có email'})`;
    
    const adminFallbackHtml = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #fff1f2; margin: 0; padding: 20px; color: #1e293b; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #fecdd3; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #be123c 0%, #881337 100%); padding: 24px; text-align: center; border-bottom: 4px solid #f43f5e; color: #ffffff; }
          .header h2 { margin: 0; font-size: 20px; }
          .body { padding: 28px 24px; }
          .alert-box { background: #ffe4e6; border-left: 4px solid #f43f5e; border-radius: 8px; padding: 14px; font-size: 13px; color: #9f1239; margin-bottom: 20px; font-weight: 600; }
          .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .info-table td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
          .info-table td.label { font-weight: bold; color: #64748b; width: 35%; }
          .info-table td.value { color: #0f172a; font-weight: 600; }
          .reply-box { background: #f8fafc; border-left: 4px solid #0284c7; border-radius: 8px; padding: 16px; font-size: 14px; line-height: 1.6; color: #0f172a; margin: 16px 0; word-break: break-word; }
          .action-btn { display: inline-block; background-color: #059669; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 14px; margin-top: 16px; }
          .footer { background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2>⚠️ THÔNG BÁO GỬI PHẢN HỒI THẤT BẠI</h2>
            <div style="font-size: 13px; opacity: 0.9; margin-top: 4px;">Hệ Thống Quản Trị Sport247</div>
          </div>
          <div class="body">
            <div class="alert-box">
              ⚠️ Không thể gửi email đến khách hàng: <strong>${payload.toEmail || '(Khách không cung cấp email)'}</strong> (Địa chỉ email có thể không tồn tại hoặc bị lỗi hòm thư).<br/>
              Hệ thống đã tự động chuyển tiếp nội dung phản hồi về Gmail của bạn để bạn có thể gọi điện thoại trực tiếp cho khách!
            </div>

            <table class="info-table">
              <tr>
                <td class="label">👤 Khách hàng:</td>
                <td class="value">${payload.customerName}</td>
              </tr>
              <tr>
                <td class="label">📞 Số điện thoại:</td>
                <td class="value"><a href="tel:${payload.customerPhone}" style="color: #059669; font-size: 16px;">${payload.customerPhone || '---'}</a></td>
              </tr>
              <tr>
                <td class="label">✉️ Email khách:</td>
                <td class="value">${payload.toEmail || '(Không có)'}</td>
              </tr>
              <tr>
                <td class="label">📌 Tiêu đề yêu cầu:</td>
                <td class="value">${payload.originalSubject || '---'}</td>
              </tr>
              <tr>
                <td class="label">⏰ Thời gian xử lý:</td>
                <td class="value">${formattedTime}</td>
              </tr>
            </table>

            <div style="font-weight: bold; font-size: 14px; color: #0f172a;">💬 Nội dung phản hồi bạn vừa soạn:</div>
            <div class="reply-box">
              ${payload.replyMessage.replace(/\n/g, '<br/>')}
            </div>

            <div style="font-weight: bold; font-size: 13px; color: #64748b; margin-top: 12px;">📝 Nội dung yêu cầu gốc của khách:</div>
            <div style="background: #f1f5f9; padding: 12px; border-radius: 8px; font-size: 13px; color: #475569; margin-top: 6px;">
              ${payload.originalMessage}
            </div>

            ${payload.customerPhone ? `
              <div style="text-align: center; margin-top: 20px;">
                <a href="tel:${payload.customerPhone}" class="action-btn">📞 Gọi Điện Ngay Cho Khách Hàng (${payload.customerPhone})</a>
              </div>
            ` : ''}
          </div>
          <div class="footer">
            Bản sao tự động gửi tới Quản trị viên (${adminEmail}) khi hòm thư khách hàng không thể nhận mail.
          </div>
        </div>
      </body>
      </html>
    `;

    await transporter.sendMail({
      from: mailFrom,
      to: adminEmail,
      subject: adminFallbackSubject,
      html: adminFallbackHtml,
    });

    console.log(`ℹ️ Đã gửi bản sao phản hồi về Gmail của Admin (${adminEmail}) vì không gửi được tới khách.`);
    return {
      success: true,
      sentToCustomer: false,
      sentToAdminFallback: true,
      message: `Địa chỉ email của khách (${payload.toEmail || 'trống'}) không thể nhận thư. Hệ thống đã tự động lưu nội dung và gửi bản sao về Gmail của bạn (${adminEmail}) để bạn tiện gọi điện hỗ trợ khách!`
    };
  } catch (adminError: any) {
    console.error('❌ Lỗi khi gửi fallback email tới Admin:', adminError.message);
    return {
      success: true,
      sentToCustomer: false,
      sentToAdminFallback: false,
      message: 'Đã lưu nội dung phản hồi vào hệ thống CSDL thành công!'
    };
  }
};

/**
 * Giao diện và hàm Gửi mã OTP xác thực qua Gmail (Đăng ký, Đổi mật khẩu, Cập nhật Email)
 */
export interface OtpEmailPayload {
  toEmail: string;
  otpCode: string;
  purpose: 'DANG_KY' | 'DOI_MAT_KHAU' | 'QUEN_MAT_KHAU' | 'CAP_NHAT_EMAIL';
  userName?: string;
}

export const sendOtpEmail = async (payload: OtpEmailPayload): Promise<boolean> => {
  try {
    const mailEnabled = await isMailServiceEnabled();
    if (!mailEnabled) {
      console.log(`🔑 [MAIL SERVICE TẮT] Không gửi qua Gmail SMTP. Mã OTP cho ${payload.toEmail} là: ${payload.otpCode}`);
      return true;
    }

    const transporter = createTransporter();
    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';

    let purposeTitle = 'Xác thực tài khoản';
    let purposeDesc = 'xác thực tài khoản tại hệ thống đặt sân Sport247';
    let actionName = 'xác nhận đăng ký tài khoản mới';

    if (payload.purpose === 'DANG_KY') {
      purposeTitle = 'Xác Thực Đăng Ký Tài Khoản';
      purposeDesc = 'hoàn tất quá trình tạo tài khoản thành viên mới tại Sport247';
      actionName = 'đăng ký tài khoản';
    } else if (payload.purpose === 'DOI_MAT_KHAU') {
      purposeTitle = 'Xác Thực Đổi Mật Khẩu';
      purposeDesc = 'yêu cầu thay đổi mật khẩu bảo mật tài khoản tại Sport247';
      actionName = 'đổi mật khẩu';
    } else if (payload.purpose === 'QUEN_MAT_KHAU') {
      purposeTitle = 'Khôi Phục Mật Khẩu (Quên Mật Khẩu)';
      purposeDesc = 'yêu cầu khôi phục và đặt lại mật khẩu mới cho tài khoản tại Sport247';
      actionName = 'khôi phục mật khẩu';
    } else if (payload.purpose === 'CAP_NHAT_EMAIL') {
      purposeTitle = 'Xác Thực Cập Nhật Gmail';
      purposeDesc = 'xác thực địa chỉ hòm thư Gmail mới cho tài khoản của bạn tại Sport247';
      actionName = 'cập nhật Gmail';
    }

    const subject = `⚽ [Sport247] ${payload.otpCode} là mã OTP ${purposeTitle} của bạn`;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 30px 24px; text-align: center; border-bottom: 4px solid #10b981; }
          .logo { font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: 1px; }
          .logo span { color: #10b981; }
          .subtitle { color: #94a3b8; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 1.5px; }
          .body { padding: 32px 28px; text-align: center; }
          .greeting { font-size: 18px; font-weight: bold; color: #0f172a; margin-bottom: 12px; }
          .desc { font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 24px; }
          .otp-badge-box { background: #f0fdf4; border: 2px dashed #10b981; border-radius: 12px; padding: 20px 10px; margin: 20px auto; max-width: 360px; }
          .otp-label { font-size: 13px; font-weight: bold; color: #047857; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
          .otp-code { font-size: 34px; font-weight: 900; color: #065f46; letter-spacing: 8px; font-family: 'Courier New', monospace; }
          .expiry-note { font-size: 13px; color: #e11d48; margin-top: 14px; font-weight: 600; }
          .warning-box { background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 14px; font-size: 13px; color: #92400e; text-align: left; margin-top: 24px; line-height: 1.5; }
          .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">SPORT<span>247</span></div>
            <div class="subtitle">Bảo Mật Hệ Thống & Quản Lý Đặt Sân Thể Thao</div>
          </div>
          <div class="body">
            <div class="greeting">Xin chào ${payload.userName || 'Quý khách'},</div>
            <div class="desc">
              Bạn hoặc ai đó vừa gửi yêu cầu <strong>${actionName}</strong> trên hệ thống của <strong>Sport247</strong>. Dưới đây là mã xác thực OTP dùng một lần của bạn:
            </div>

            <div class="otp-badge-box">
              <div class="otp-label">MÃ XÁC THỰC OTP CỦA BẠN</div>
              <div class="otp-code">${payload.otpCode}</div>
            </div>

            <div class="expiry-note">
              ⏰ Mã OTP này có hiệu lực trong vòng <strong>5 phút</strong> kể từ thời điểm gửi.
            </div>

            <div class="warning-box">
              🛡️ <strong>Lưu ý bảo mật:</strong> Tuyệt đối không chia sẻ mã OTP này cho bất kỳ ai, kể cả nhân viên tự xưng là ban quản lý Sport247. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.
            </div>
          </div>
          <div class="footer">
            Email tự động được gửi từ hệ thống Sport247 • Bảo vệ quyền riêng tư & bảo mật khách hàng.<br/>
            Hotline hỗ trợ kỹ thuật: <strong>0816.344.504</strong>
          </div>
        </div>
      </body>
      </html>
    `;

    const info = await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject,
      html: htmlContent,
    });

    console.log(`✅ [OTP Gmail] Đã gửi mã OTP (${payload.otpCode}) tới: ${payload.toEmail} (messageId: ${info.messageId})`);
    return true;
  } catch (error: any) {
    console.error(`❌ [OTP Gmail] Lỗi gửi mã OTP tới ${payload.toEmail}:`, error.message);
    return false;
  }
};

export interface OwnerAccountCredentialsEmailPayload {
  toEmail: string;
  ownerName: string;
  username: string;
  temporaryPassword: string;
  packageName: string;
  trialDays: number | null;
}

const escapeEmailHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return entities[character];
  });

export const sendOwnerAccountCredentialsEmail = async (
  payload: OwnerAccountCredentialsEmailPayload
): Promise<boolean> => {
  try {
    if (!(await isMailServiceEnabled())) {
      console.error('Không gửi được thông tin tài khoản chủ sân vì dịch vụ email đang tắt.');
      return false;
    }

    const transporter = createTransporter();
    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const ownerName = escapeEmailHtml(payload.ownerName);
    const username = escapeEmailHtml(payload.username);
    const temporaryPassword = escapeEmailHtml(payload.temporaryPassword);
    const packageDescription = payload.trialDays
      ? `${payload.packageName} dùng thử miễn phí ${payload.trialDays} ngày`
      : `${payload.packageName} đã được kích hoạt`;
    const safePackageDescription = escapeEmailHtml(packageDescription);

    await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject: '[Sport247] Tài khoản quản lý sân của bạn đã sẵn sàng',
      text: [
        `Xin chào ${payload.ownerName},`,
        'Yêu cầu nhận quản lý sân của bạn đã được duyệt.',
        `${packageDescription}.`,
        `Tên đăng nhập: ${payload.username}`,
        `Mật khẩu tạm thời: ${payload.temporaryPassword}`,
        'Hãy đăng nhập vào Sport247 và đổi mật khẩu ngay sau lần đăng nhập đầu tiên.'
      ].join('\n'),
      html: `
        <!DOCTYPE html>
        <html lang="vi">
        <head><meta charset="utf-8"></head>
        <body style="font-family:Arial,sans-serif;color:#1e293b;line-height:1.6">
          <h2>Sport247 - Tài khoản chủ sân</h2>
          <p>Xin chào <strong>${ownerName}</strong>,</p>
          <p>Yêu cầu nhận quản lý sân của bạn đã được duyệt. <strong>${safePackageDescription}</strong>.</p>
          <p><strong>Tên đăng nhập:</strong> ${username}<br>
          <strong>Mật khẩu tạm thời:</strong> ${temporaryPassword}</p>
          <p>Hãy đăng nhập vào Sport247 và đổi mật khẩu ngay sau lần đăng nhập đầu tiên.</p>
        </body>
        </html>
      `
    });

    console.log(`Đã gửi thông tin tài khoản chủ sân tới ${payload.toEmail}.`);
    return true;
  } catch (error: any) {
    console.error(`Lỗi gửi thông tin tài khoản chủ sân tới ${payload.toEmail}:`, error.message);
    return false;
  }
};

export interface ConciergeApprovedEmailPayload {
  toEmail: string;
  customerName: string;
  facilityName: string;
  facilityAddress?: string | null;
  bookingDate: string;
  startTime: string;
  durationMinutes: number;
}

export const sendConciergeApprovedEmail = async (
  payload: ConciergeApprovedEmailPayload
): Promise<boolean> => {
  try {
    if (!payload.toEmail || !(await isMailServiceEnabled())) {
      return false;
    }

    const transporter = createTransporter();
    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const customerName = escapeEmailHtml(payload.customerName || 'Quý khách');
    const facilityName = escapeEmailHtml(payload.facilityName);
    const facilityAddress = escapeEmailHtml(payload.facilityAddress || '');
    const bookingDate = escapeEmailHtml(payload.bookingDate);
    const timeText = escapeEmailHtml(`${payload.startTime} (${payload.durationMinutes} phút)`);

    await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject: `[Sport247] Xác nhận đặt hộ sân thành công - ${payload.facilityName}`,
      text: [
        `Xin chào ${payload.customerName || 'Quý khách'},`,
        `Yêu cầu đặt hộ sân của bạn đã được xác nhận thành công:`,
        `- Tên cơ sở: ${payload.facilityName}`,
        payload.facilityAddress ? `- Địa chỉ: ${payload.facilityAddress}` : '',
        `- Ngày đặt sân: ${payload.bookingDate}`,
        `- Thời gian đặt sân: ${payload.startTime} (${payload.durationMinutes} phút)`,
        `- Hình thức thanh toán: Quý khách vui lòng đến trực tiếp sân và thanh toán trực tiếp với chủ sân.`,
        `Trân trọng, Sport247.`
      ].filter(Boolean).join('\n'),
      html: `
        <!DOCTYPE html>
        <html lang="vi">
        <head><meta charset="utf-8"></head>
        <body style="font-family:Arial,sans-serif;color:#1e293b;line-height:1.6">
          <h2 style="color:#059669">Sport247 - Xác nhận đặt hộ sân thành công</h2>
          <p>Xin chào <strong>${customerName}</strong>,</p>
          <p>Yêu cầu đặt hộ sân của bạn đã được xác nhận với thông tin chi tiết:</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 18px;margin:12px 0">
            <p style="margin:4px 0"><strong>Tên cơ sở:</strong> ${facilityName}</p>
            ${facilityAddress ? `<p style="margin:4px 0"><strong>Địa chỉ:</strong> ${facilityAddress}</p>` : ''}
            <p style="margin:4px 0"><strong>Ngày đặt sân:</strong> ${bookingDate}</p>
            <p style="margin:4px 0"><strong>Thời gian đặt sân:</strong> ${timeText}</p>
          </div>
          <p style="color:#0f172a"><strong>Lưu ý thanh toán:</strong> Quý khách vui lòng đến sân đúng giờ và <strong>thanh toán trực tiếp với chủ sân</strong>.</p>
          <p style="color:#64748b;font-size:13px">Bạn cũng có thể xem lại thông tin này tại mục <strong>Lịch sử đặt sân → Yêu cầu đặt hộ</strong> trên website Sport247.</p>
        </body>
        </html>
      `
    });

    console.log(`Đã gửi email xác nhận đặt hộ tới ${payload.toEmail}.`);
    return true;
  } catch (error: any) {
    console.error(`Lỗi gửi email xác nhận đặt hộ tới ${payload.toEmail}:`, error.message);
    return false;
  }
};

export interface NewFacilityApprovalEmailPayload {
  toEmail: string;
  ownerName: string;
  facilityName: string;
  purchaseUrl: string | null;
  trialDays: number | null;
}

export const sendNewFacilityApprovalEmail = async (
  payload: NewFacilityApprovalEmailPayload
): Promise<boolean> => {
  try {
    if (!(await isMailServiceEnabled())) {
      console.error('Không gửi được thông báo duyệt cơ sở vì dịch vụ email đang tắt.');
      return false;
    }

    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const transporter = createTransporter();
    const ownerName = escapeEmailHtml(payload.ownerName);
    const facilityName = escapeEmailHtml(payload.facilityName);
    const purchaseUrl = payload.purchaseUrl ? escapeEmailHtml(payload.purchaseUrl) : null;
    const nextStep = payload.trialDays
      ? `Cơ sở đã được duyệt. Quản trị viên sẽ tiếp tục xét duyệt yêu cầu dùng thử ${payload.trialDays} ngày và gửi thông tin tài khoản sau khi hoàn tất.`
      : 'Cơ sở đã được duyệt. Hãy quay lại trang đăng ký để chọn gói và thanh toán qua PayOS của Sport247.';

    await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject: '[Sport247] Cơ sở của bạn đã được duyệt',
      text: [
        `Xin chào ${payload.ownerName},`,
        `Cơ sở ${payload.facilityName} đã được duyệt.`,
        nextStep,
        ...(purchaseUrl ? [`Tiếp tục đăng ký tại: ${payload.purchaseUrl}`] : [])
      ].join('\n'),
      html: `
        <!DOCTYPE html>
        <html lang="vi">
        <head><meta charset="utf-8"></head>
        <body style="font-family:Arial,sans-serif;color:#1e293b;line-height:1.6">
          <h2>Sport247 - Cơ sở đã được duyệt</h2>
          <p>Xin chào <strong>${ownerName}</strong>,</p>
          <p>Cơ sở <strong>${facilityName}</strong> đã được duyệt.</p>
          <p>${escapeEmailHtml(nextStep)}</p>
          ${purchaseUrl ? `<p><a href="${purchaseUrl}" style="display:inline-block;padding:12px 20px;background:#059669;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold">Chọn gói và thanh toán</a></p>` : ''}
        </body>
        </html>
      `
    });

    return true;
  } catch (error: any) {
    console.error(`Lỗi gửi email duyệt cơ sở tới ${payload.toEmail}:`, error.message);
    return false;
  }
};

export interface CancelBookingEmailPayload {
  toEmail?: string | null;
  customerName: string;
  bookingId: number;
  pitchName?: string;
  playDate?: string;
  startTime?: string;
  endTime?: string;
  totalPaid?: number;
  refundRate?: number;
  refundAmount?: number;
  bankName?: string | null;
  bankAccount?: string | null;
  accountHolder?: string | null;
  cancelReason?: string | null;
}

/**
 * Gửi email xác nhận hủy đơn đặt sân tới khách hàng
 */
export const sendCancelBookingEmail = async (payload: CancelBookingEmailPayload): Promise<boolean> => {
  try {
    if (!payload.toEmail || !payload.toEmail.includes('@')) {
      return false;
    }

    const mailEnabled = await isMailServiceEnabled();
    if (!mailEnabled) {
      console.log(`ℹ️ [MAIL SERVICE TẮT] Bỏ qua gửi email xác nhận hủy đơn tới ${payload.toEmail}.`);
      return true;
    }

    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const transporter = createTransporter();

    const formatVND = (n?: number) => (n ? n.toLocaleString('vi-VN') + ' đ' : '0 đ');

    const subject = `⚽ [Sport247] Xác nhận yêu cầu hủy đơn đặt sân #${payload.bookingId}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 28px 24px; text-align: center; border-bottom: 4px solid #f59e0b; }
          .logo { font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: 1px; }
          .logo span { color: #10b981; }
          .subtitle { color: #94a3b8; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 1.5px; }
          .body { padding: 28px 24px; }
          .badge { display: inline-block; background-color: #fef3c7; color: #92400e; font-size: 13px; font-weight: bold; padding: 6px 14px; border-radius: 20px; margin-bottom: 16px; }
          .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .info-table td { padding: 10px 12px; font-size: 14px; border-bottom: 1px solid #f1f5f9; }
          .info-table td.label { color: #64748b; font-weight: 600; width: 40%; }
          .info-table td.value { color: #0f172a; font-weight: 700; }
          .refund-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 16px; margin: 16px 0; }
          .refund-amount { font-size: 22px; font-weight: 900; color: #d97706; }
          .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">SPORT<span>247</span></div>
            <div class="subtitle">Thông Báo Hủy Đặt Sân & Hoàn Tiền</div>
          </div>
          <div class="body">
            <div class="badge">⏳ YÊU CẦU HỦY ĐƠN ĐÃ ĐƯỢC TIẾP NHẬN</div>
            <p>Xin chào <strong>${payload.customerName}</strong>,</p>
            <p>Hệ thống Sport247 đã tiếp nhận yêu cầu hủy đơn đặt sân <strong>#${payload.bookingId}</strong> của bạn.</p>

            <table class="info-table">
              <tr>
                <td class="label">Mã đơn đặt:</td>
                <td class="value">#${payload.bookingId}</td>
              </tr>
              ${payload.pitchName ? `<tr><td class="label">Sân bóng:</td><td class="value">${payload.pitchName}</td></tr>` : ''}
              ${payload.playDate ? `<tr><td class="label">Ngày đá:</td><td class="value">${payload.playDate}</td></tr>` : ''}
              ${payload.startTime ? `<tr><td class="label">Giờ đá:</td><td class="value">${payload.startTime} - ${payload.endTime || ''}</td></tr>` : ''}
              <tr>
                <td class="label">Số tiền đã trả:</td>
                <td class="value">${formatVND(payload.totalPaid)}</td>
              </tr>
              <tr>
                <td class="label">Tỷ lệ hoàn tiền:</td>
                <td class="value" style="color: #059669;">${payload.refundRate || 0}%</td>
              </tr>
              ${payload.cancelReason ? `<tr><td class="label">Lý do hủy:</td><td class="value">${payload.cancelReason}</td></tr>` : ''}
            </table>

            <div class="refund-box">
              <div style="font-size: 13px; color: #92400e; font-weight: 600;">SỐ TIỀN HOÀN DỰ KIẾN:</div>
              <div class="refund-amount">${formatVND(payload.refundAmount)}</div>
              ${payload.bankAccount ? `
                <div style="margin-top: 10px; font-size: 13px; color: #78350f;">
                  <strong>Ngân hàng thụ hưởng:</strong> ${payload.bankName || 'Ngân hàng'}<br/>
                  <strong>Số tài khoản:</strong> ${payload.bankAccount}<br/>
                  <strong>Chủ tài khoản:</strong> ${payload.accountHolder || payload.customerName}
                </div>
              ` : ''}
              <div style="margin-top: 8px; font-size: 12px; color: #b45309;">
                Quản trị viên đang xử lý chuyển khoản hoàn tiền. Tiền sẽ về tài khoản của bạn trong vòng 15-30 phút (hoặc tối đa 24h).
              </div>
            </div>
          </div>
          <div class="footer">
            Cảm ơn bạn đã tin tưởng Sport247. Mọi thắc mắc vui lòng liên hệ hotline: <strong>0816.344.504</strong>
          </div>
        </div>
      </body>
      </html>
    `;

    await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject,
      html: htmlContent
    });

    console.log(`✅ [Hủy Đơn Email] Đã gửi xác nhận hủy đơn #${payload.bookingId} tới: ${payload.toEmail}`);
    return true;
  } catch (error: any) {
    console.error(`❌ [Hủy Đơn Email] Lỗi gửi email hủy đơn tới ${payload.toEmail}:`, error.message);
    return false;
  }
};

export interface RefundSuccessEmailPayload {
  toEmail?: string | null;
  customerName: string;
  bookingId: number;
  pitchName?: string;
  playDate?: string;
  playTime?: string;
  cancelReason?: string | null;
  refundAmount?: number;
  bankName?: string | null;
  bankAccount?: string | null;
  accountHolder?: string | null;
  adminNote?: string | null;
}

/**
 * Gửi email thông báo hoàn tiền thành công tới khách hàng
 */
export const sendRefundSuccessEmail = async (payload: RefundSuccessEmailPayload): Promise<boolean> => {
  try {
    if (!payload.toEmail || !payload.toEmail.includes('@')) {
      return false;
    }

    const mailEnabled = await isMailServiceEnabled();
    if (!mailEnabled) {
      console.log(`ℹ️ [MAIL SERVICE TẮT] Bỏ qua gửi email hoàn tiền thành công tới ${payload.toEmail}.`);
      return true;
    }

    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const transporter = createTransporter();

    const formatVND = (n?: number) => (n ? n.toLocaleString('vi-VN') + ' đ' : '0 đ');

    const subject = `⚽ [Sport247] Hoàn tiền thành công cho đơn đặt sân #${payload.bookingId}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 28px 24px; text-align: center; border-bottom: 4px solid #10b981; }
          .logo { font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: 1px; }
          .logo span { color: #10b981; }
          .subtitle { color: #94a3b8; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 1.5px; }
          .body { padding: 28px 24px; }
          .badge { display: inline-block; background-color: #d1fae5; color: #065f46; font-size: 13px; font-weight: bold; padding: 6px 14px; border-radius: 20px; margin-bottom: 16px; }
          .success-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px; margin: 16px 0; text-align: center; }
          .amount { font-size: 26px; font-weight: 900; color: #15803d; }
          .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">SPORT<span>247</span></div>
            <div class="subtitle">Hoàn Tiền Thành Công</div>
          </div>
          <div class="body">
            <div class="badge">✅ ĐÃ HOÀN TIỀN THÀNH CÔNG</div>
            <p>Xin chào <strong>${payload.customerName}</strong>,</p>
            <p>Ban quản lý Sport247 đã hoàn tất chuyển khoản tiền hoàn cho đơn đặt sân <strong>#${payload.bookingId}</strong>.</p>

            <div class="success-box">
              <div style="font-size: 13px; color: #166534; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Số tiền đã chuyển khoản:</div>
              <div class="amount">${formatVND(payload.refundAmount)}</div>
              ${payload.bankAccount ? `
                <div style="margin-top: 12px; font-size: 13px; color: #14532d;">
                  Tới tài khoản: <strong>${payload.bankAccount}</strong> (${payload.bankName || 'Ngân hàng'})<br/>
                  Chủ thẻ: <strong>${payload.accountHolder || payload.customerName}</strong>
                </div>
              ` : ''}
            </div>

            <!-- THÔNG TIN CHI TIẾT ĐƠN HỦY SÂN & HOÀN TIỀN -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin: 18px 0; font-size: 13px; color: #334155; line-height: 1.8;">
              <div style="font-size: 14px; font-weight: 800; color: #0f172a; margin-bottom: 10px; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px;">
                📋 CHI TIẾT ĐƠN HỦY & HOÀN TIỀN
              </div>
              <div style="margin-bottom: 4px;">🏟️ <strong>Tên sân:</strong> <span style="color: #0f172a; font-weight: 700;">${payload.pitchName || 'Sân bóng Sport247'}</span></div>
              <div style="margin-bottom: 4px;">⏰ <strong>Thời gian sử dụng:</strong> <span style="color: #0f172a; font-weight: 700;">${payload.playDate || ''}${payload.playTime ? ` (${payload.playTime})` : ''}</span></div>
              ${payload.cancelReason ? `<div>❌ <strong>Lý do hủy sân:</strong> <span style="color: #dc2626; font-weight: 700;">${payload.cancelReason}</span></div>` : ''}
            </div>

            <p style="font-size: 14px; color: #475569;">
              Quý khách vui lòng kiểm tra biến động số dư tài khoản ngân hàng. Rất mong được phục vụ quý khách trong các trận đấu tiếp theo!
            </p>
          </div>
          <div class="footer">
            Sport247 cảm ơn sự đồng hành của quý khách • Hotline: <strong>0816.344.504</strong>
          </div>
        </div>
      </body>
      </html>
    `;

    await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject,
      html: htmlContent
    });

    console.log(`✅ [Hoàn Tiền Email] Đã gửi thông báo hoàn tiền #${payload.bookingId} tới: ${payload.toEmail}`);
    return true;
  } catch (error: any) {
    console.error(`❌ [Hoàn Tiền Email] Lỗi gửi thông báo hoàn tiền tới ${payload.toEmail}:`, error.message);
    return false;
  }
};

export interface BookingReminderEmailPayload {
  toEmail: string;
  customerName: string;
  bookingId: number;
  pitchName: string;
  pitchCategory?: string;
  playDate: string; // DD/MM/YYYY
  startTime: string; // HH:mm
  endTime?: string; // HH:mm
  totalAmount?: number;
  minutesRemaining?: number;
}

/**
 * Gửi email nhắc nhở khách hàng trước 1 tiếng khi thời gian sử dụng sân bắt đầu
 */
export const sendBookingReminderEmail = async (payload: BookingReminderEmailPayload): Promise<boolean> => {
  try {
    if (!payload.toEmail || !payload.toEmail.includes('@')) {
      return false;
    }

    const mailEnabled = await isMailServiceEnabled();
    if (!mailEnabled) {
      console.log(`ℹ️ [MAIL SERVICE TẮT] Bỏ qua gửi email nhắc lịch thi đấu tới ${payload.toEmail}.`);
      return true;
    }

    const mailFrom = process.env.MAIL_FROM || process.env.MAIL_USER || 'Sport247 <no-reply@sport247.vn>';
    const transporter = createTransporter();

    const subject = `⏰ [Sport247] Nhắc lịch đá bóng: Sân ${payload.pitchName} lúc ${payload.startTime} hôm nay!`;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 20px; color: #1e293b; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px rgba(0,0,0,0.15); }
          .header { background: linear-gradient(135deg, #064e3b 0%, #047857 50%, #10b981 100%); padding: 32px 24px; text-align: center; color: white; }
          .logo { font-size: 28px; font-weight: 900; letter-spacing: 1px; }
          .logo span { color: #facc15; }
          .subtitle { color: #a7f3d0; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 2px; font-weight: 700; }
          .body { padding: 30px 24px; }
          .badge { display: inline-block; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; font-size: 13px; font-weight: 900; padding: 8px 18px; border-radius: 30px; margin-bottom: 20px; }
          .alert-box { background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 12px; padding: 14px 18px; margin: 20px 0; color: #92400e; font-size: 13px; line-height: 1.6; }
          .info-table { width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0; }
          .info-table td { padding: 12px 16px; font-size: 14px; border-bottom: 1px solid #edf2f7; }
          .info-table tr:last-child td { border-bottom: none; }
          .info-table td.label { color: #64748b; font-weight: 600; width: 38%; }
          .info-table td.value { color: #0f172a; font-weight: 800; }
          .guideline { background: #f0fdf4; border: 1px dashed #34d399; border-radius: 14px; padding: 16px 20px; margin: 22px 0; }
          .guideline-title { font-weight: 800; color: #065f46; font-size: 14px; margin-bottom: 8px; display: flex; items-center; }
          .guideline-item { font-size: 13px; color: #166534; margin: 4px 0; }
          .footer { background: #f8fafc; padding: 22px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">⚽ SPORT<span>247</span></div>
            <div class="subtitle">THÔNG BÁO NHẮC LỊCH SỬ DỤNG SÂN</div>
          </div>
          <div class="body">
            <div class="badge">⏰ CÒN 1 TIẾNG NỮA SẼ ĐẾN GIỜ THI ĐẤU</div>
            <p style="font-size: 16px; margin-top: 0;">Xin chào <strong>${payload.customerName}</strong>,</p>
            <p style="font-size: 14px; color: #334155; line-height: 1.6;">
              Hệ thống <strong>Sport247</strong> xin nhắc bạn có lịch thi đấu bóng đá sắp bắt đầu vào lúc 
              <strong style="color: #059669; font-size: 16px;">${payload.startTime}</strong> hôm nay.
            </p>

            <table class="info-table">
              <tr>
                <td class="label">Mã đơn đặt:</td>
                <td class="value">#${payload.bookingId}</td>
              </tr>
              <tr>
                <td class="label">🏟️ Tên sân:</td>
                <td class="value" style="color: #047857; font-size: 15px;">${payload.pitchName} ${payload.pitchCategory ? `(${payload.pitchCategory})` : ''}</td>
              </tr>
              <tr>
                <td class="label">📅 Ngày đá:</td>
                <td class="value">${payload.playDate}</td>
              </tr>
              <tr>
                <td class="label">⏰ Khung giờ:</td>
                <td class="value" style="color: #059669;">${payload.startTime} - ${payload.endTime || ''}</td>
              </tr>
              <tr>
                <td class="label">📍 Địa chỉ trung tâm:</td>
                <td class="value">Biên Hòa - Đồng Nai</td>
              </tr>
              <tr>
                <td class="label">📞 Hotline hỗ trợ:</td>
                <td class="value"><a href="tel:0816344504" style="color: #059669; text-decoration: none;">0816.344.504</a></td>
              </tr>
            </table>

            <div class="guideline">
              <div class="guideline-title">📌 LƯU Ý KHI ĐẾN NHẬN SÂN:</div>
              <div class="guideline-item">• Quý khách vui lòng có mặt tại sân trước <strong>10 - 15 phút</strong> để khởi động và làm thủ tục nhận sân.</div>
              <div class="guideline-item">• Xuất trình mã đơn <strong>#${payload.bookingId}</strong> hoặc Số điện thoại đăng ký tại quầy lễ tân / POS.</div>
              <div class="guideline-item">• Trung tâm có sẵn dịch vụ nước uống, đồ ăn nhẹ và cho thuê trang phục, bóng thi đấu.</div>
            </div>

            <p style="font-size: 14px; color: #475569; text-align: center; margin-top: 24px; font-weight: 600;">
              Chúc bạn và đồng đội có một trận đấu thật bùng nổ, vui vẻ và fairplay! 🔥⚽
            </p>
          </div>
          <div class="footer">
            Sport247 • Sân Thể Thao 24/7 • Hotline: <strong>0816.344.504</strong>
          </div>
        </div>
      </body>
      </html>
    `;

    await transporter.sendMail({
      from: mailFrom,
      to: payload.toEmail,
      subject,
      html: htmlContent
    });

    console.log(`✅ [Nhắc Lịch Thi Đấu] Đã gửi email nhắc trước 1 tiếng cho đơn #${payload.bookingId} tới: ${payload.toEmail}`);
    return true;
  } catch (error: any) {
    console.error(`❌ [Nhắc Lịch Thi Đấu] Lỗi gửi email nhắc nhở đơn #${payload.bookingId} tới ${payload.toEmail}:`, error.message);
    return false;
  }
};


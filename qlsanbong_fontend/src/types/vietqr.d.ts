declare module 'vietqr' {
  interface QRCodeGenerationResponse {
    data: {
      code: string;
      desc: string;
      data?: {
        qrDataURL?: string | null;
      };
    };
  }

  interface QRCodeGenerationOptions {
    bank: string;
    accountName: string;
    accountNumber: string;
    amount: string;
    memo: string;
    media?: 'png' | 'jpg' | 'svg';
  }

  export class VietQR {
    genQRCodeBase64(options: QRCodeGenerationOptions): Promise<QRCodeGenerationResponse>;
  }
}

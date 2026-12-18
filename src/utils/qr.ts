import QRCode from 'qrcode';

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 2,
    color: {
      dark: '#080808',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

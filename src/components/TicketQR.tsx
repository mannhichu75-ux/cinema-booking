import React, { useEffect, useState } from 'react';
import { generateQrDataUrl } from '../utils/qr';

interface TicketQRProps {
  payload: string;
  size?: number;
  label?: string;
}

export const TicketQR: React.FC<TicketQRProps> = ({ payload, size = 156, label }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    generateQrDataUrl(payload)
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payload]);

  return (
    <div className="inline-flex flex-col items-center gap-2 bg-white p-3 rounded-lg">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label || 'Mã QR vé điện tử'}
          width={size}
          height={size}
          className="block rounded-sm"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="bg-zinc-200 animate-pulse rounded-sm"
        />
      )}
      {label && (
        <span className="text-[11px] font-mono-num font-bold tracking-wider text-zinc-900">
          {label}
        </span>
      )}
    </div>
  );
};

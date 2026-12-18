import React from 'react';
import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[75vh] pt-24 pb-16 flex flex-col items-center justify-center text-center px-4 space-y-4">
      <Film className="h-12 w-12 text-[#E50914]" />
      <h1 className="font-display text-6xl text-white">404</h1>
      <p className="text-sm text-zinc-400 max-w-md">
        Trang bạn yêu cầu không tồn tại hoặc đã bị di dời. Vui lòng quay lại trang chủ để
        tiếp tục đặt vé.
      </p>
      <Link
        to="/"
        className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
      >
        Về trang chủ
      </Link>
    </div>
  );
};

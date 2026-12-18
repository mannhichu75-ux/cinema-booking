import React, { createContext, useContext, useState } from 'react';

interface BookingContextValue {
  activeBookingId: string | null;
  setActiveBookingId: (id: string | null) => void;
  preferredCity: string;
  setPreferredCity: (city: string) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export const BookingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [preferredCity, setPreferredCity] = useState<string>('TP. Hồ Chí Minh');

  return (
    <BookingContext.Provider
      value={{
        activeBookingId,
        setActiveBookingId,
        preferredCity,
        setPreferredCity,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export function useBookingContext() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBookingContext must be used within BookingProvider');
  return ctx;
}

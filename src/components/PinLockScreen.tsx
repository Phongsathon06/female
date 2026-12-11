import React, { useState } from 'react';
import { Delete, Lock } from 'lucide-react';

interface PinLockScreenProps {
  expectedPin: string;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  expectedPin,
  onUnlock,
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (digit: string) => {
    if (entered.length >= 4) return;
    const next = entered + digit;
    setEntered(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setEntered('');
        }, 450);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF8F7] px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#E84A69]">
        <Lock className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-lg font-bold text-[#231B20]">ใส่รหัส PIN</h1>
      <p className="mt-1 text-xs text-[#6E5F66]">
        {error ? 'รหัสไม่ถูกต้อง' : 'รหัส 4 หลัก'}
      </p>

      <div className="mt-6 flex items-center gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <span
            key={idx}
            className={`h-3.5 w-3.5 rounded-full transition-colors ${
              idx < entered.length
                ? error
                  ? 'bg-[#B91C47]'
                  : 'bg-[#E84A69]'
                : 'bg-[#DFD6D4]'
            }`}
          />
        ))}
      </div>

      <div className="mt-8 grid w-full max-w-[260px] grid-cols-3 gap-3.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => handleDigit(digit)}
            className="flex h-16 items-center justify-center rounded-2xl border border-[#EDE7E5] bg-white text-xl font-bold text-[#231B20] active:bg-[#F5F0EE] tabular-nums"
          >
            {digit}
          </button>
        ))}
        <div />
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="flex h-16 items-center justify-center rounded-2xl border border-[#EDE7E5] bg-white text-xl font-bold text-[#231B20] active:bg-[#F5F0EE] tabular-nums"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => {
            setEntered(entered.slice(0, -1));
            setError(false);
          }}
          aria-label="ลบตัวเลข"
          className="flex h-16 items-center justify-center rounded-2xl text-[#6E5F66] active:bg-[#F2ECEA]"
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

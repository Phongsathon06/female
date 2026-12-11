import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'primary' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'compact'
            ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#E84A69] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#D43558] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E84A69] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#D43558] whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>ติดตั้งแอพ</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuideModal(true)}
        className={
          variant === 'compact'
            ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E6DCD9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#231B20] transition-colors hover:bg-[#F5F0EE] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#E6DCD9] bg-white px-5 py-3 text-sm font-semibold text-[#231B20] transition-colors hover:bg-[#F5F0EE] whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="h-4 w-4 text-[#E84A69] shrink-0" />
        <span>ติดตั้งแอพ</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-[#231B20]">
                {isIOS ? 'ติดตั้งลง iPhone' : 'ติดตั้งลง Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="ปิด"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#6E5F66] hover:bg-[#F5F0EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 rounded-2xl bg-[#FAF8F7] p-4 text-xs text-[#231B20]">
                <li>
                  1. แตะ <Share className="mx-0.5 inline h-3.5 w-3.5 text-[#E84A69]" /> <strong>Share</strong> ใน Safari
                </li>
                <li>2. เลือก <strong>Add to Home Screen</strong></li>
                <li>3. แตะ <strong>Add</strong></li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 rounded-2xl bg-[#FAF8F7] p-4 text-xs text-[#231B20]">
                <li>1. เปิดใน <strong>Google Chrome</strong></li>
                <li>2. แตะเมนู <strong>⋮</strong> มุมขวาบน</li>
                <li>3. เลือก <strong>ติดตั้งแอพ (Install app)</strong></li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 min-h-[44px] w-full rounded-2xl bg-[#231B20] py-2.5 text-xs font-semibold text-white"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </>
  );
};

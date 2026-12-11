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
            ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#E05A7A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#CE4969] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E05A7A] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#CE4969] whitespace-nowrap shrink-0'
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
            ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#EFE2E6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3A2933] transition-colors hover:bg-[#FAF3F5] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#EFE2E6] bg-[#FAF3F5] px-5 py-3 text-sm font-semibold text-[#3A2933] transition-colors hover:bg-[#F5E9ED] whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="h-4 w-4 text-[#E05A7A] shrink-0" />
        <span>ติดตั้งแอพ</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#3A2933]/35 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-[#3A2933]">
                {isIOS ? 'ติดตั้งลง iPhone' : 'ติดตั้งลงมือถือ'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="ปิด"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#7C6570] hover:bg-[#FAF3F5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 rounded-2xl bg-[#FAF3F5] p-4 text-xs text-[#3A2933]">
                <li>
                  1. แตะ <Share className="mx-0.5 inline h-3.5 w-3.5 text-[#E05A7A]" /> <strong>Share</strong> ใน Safari
                </li>
                <li>2. เลือก <strong>Add to Home Screen</strong></li>
                <li>3. แตะ <strong>Add</strong></li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 rounded-2xl bg-[#FAF3F5] p-4 text-xs text-[#3A2933]">
                <li>1. เปิดใน <strong>Google Chrome</strong> (หรือ <strong>Safari</strong> บน iPhone)</li>
                <li>2. แตะเมนู <strong>⋮</strong> (Android) หรือ <strong>Share</strong> (iPhone)</li>
                <li>3. เลือก <strong>เพิ่มลงหน้าจอโฮม / ติดตั้งแอพ</strong></li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 min-h-[44px] w-full rounded-2xl bg-[#E05A7A] py-2.5 text-xs font-semibold text-white hover:bg-[#CE4969]"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </>
  );
};

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-14 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#F3D9B1] bg-[#FFF8EB] px-3 py-1.5 text-xs font-medium text-[#7C4D0B] shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span className="whitespace-nowrap">ออฟไลน์ · ข้อมูลในเครื่องใช้งานได้ปกติ</span>
    </div>
  );
};

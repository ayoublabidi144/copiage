import { memo, useEffect, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";

const NetworkStatusBar = memo(function NetworkStatusBar() {
  const isOnline = useNetworkStatus();
  const [show, setShow] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setShow(true);
      setWasOffline(true);
    } else if (wasOffline) {
      // Show "back online" briefly
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        setWasOffline(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  if (!show) return null;

  return (
    <div
      className={`fixed top-0 inset-x-0 z-[100] flex items-center justify-center gap-2 py-2 text-sm font-medium transition-colors ${
        isOnline
          ? "bg-green-600 text-white"
          : "bg-destructive text-destructive-foreground"
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="w-4 h-4" />
          <span>تم استعادة الاتصال</span>
        </>
      ) : (
        <>
          <WifiOff className="w-4 h-4" />
          <span>لا يوجد اتصال بالإنترنت — الوضع غير متصل</span>
        </>
      )}
    </div>
  );
});

export default NetworkStatusBar;

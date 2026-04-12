import { useEffect, useState } from "react";
import ToastController  from "./ToastController";
import  ToastView  from "./ToastPopUp";

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    ToastController.register((t) => {
      setToast(t);
    });
  }, []);

  const handleDone = () => {
    toast?.onFinish?.();
    setToast(null);
  };

  return (
    <>
      {children}

      {/* ✅ FIXED: TOP CENTER POSITION */}
      <div
        style={{
          position: "fixed",
          top: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 9999,

          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "10px"
        }}
      >
        {toast && (
          <ToastView
            key={toast.id}
            {...toast}
            onDone={handleDone}
          />
        )}
      </div>
    </>
  );
};
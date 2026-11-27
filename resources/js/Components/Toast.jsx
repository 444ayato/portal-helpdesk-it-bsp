import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ToastContext = createContext(null);

const toastStyles = {
  container: {
    position: "fixed",
    top: "24px",
    right: "24px",
    zIndex: 99999,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    width: "min(390px, calc(100vw - 32px))",
    pointerEvents: "none",
  },
  item: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "15px 16px",
    borderRadius: "12px",
    background: "#ffffff",
    boxShadow: "0 8px 30px rgba(15, 23, 42, 0.16)",
    border: "1px solid #e5e7eb",
    pointerEvents: "auto",
    animation: "helpdesk-toast-in 0.25s ease-out",
    boxSizing: "border-box",
    width: "100%",
  },
  icon: {
    width: "30px",
    height: "30px",
    minWidth: "30px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
    fontWeight: 700,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    margin: "0 0 4px",
    fontSize: "14px",
    fontWeight: 700,
    color: "#111827",
  },
  message: {
    margin: 0,
    fontSize: "13px",
    lineHeight: 1.5,
    color: "#4b5563",
    overflowWrap: "anywhere",
    whiteSpace: "pre-wrap",
  },
  close: {
    border: "none",
    background: "transparent",
    color: "#9ca3af",
    cursor: "pointer",
    fontSize: "20px",
    lineHeight: 1,
    padding: "0 2px",
    flex: "0 0 auto",
  },
};

const toastTypes = {
  success: {
    title: "Berhasil",
    icon: "✓",
    iconBackground: "#dcfce7",
    iconColor: "#15803d",
    borderColor: "#bbf7d0",
  },
  error: {
    title: "Gagal",
    icon: "✕",
    iconBackground: "#fee2e2",
    iconColor: "#dc2626",
    borderColor: "#fecaca",
  },
  warning: {
    title: "Perhatian",
    icon: "!",
    iconBackground: "#fef3c7",
    iconColor: "#b45309",
    borderColor: "#fde68a",
  },
  info: {
    title: "Informasi",
    icon: "i",
    iconBackground: "#dbeafe",
    iconColor: "#1d4ed8",
    borderColor: "#bfdbfe",
  },
};

/*
|--------------------------------------------------------------------------
| Normalisasi isi notifikasi
|--------------------------------------------------------------------------
| Mendukung:
| success("Data berhasil disimpan")
| success("Data berhasil disimpan", 5000)
| success({ title: "Berhasil", message: "Data tersimpan" })
| success({ title: "Berhasil", message: "Data tersimpan" }, 5000)
|
| Objek tidak akan lagi ditampilkan sebagai [object Object].
*/

function getReadableMessage(value, fallback = "Terjadi sesuatu.") {
  if (typeof value === "string") {
    return value.trim() || fallback;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (value instanceof Error) {
    return value.message || fallback;
  }

  if (value && typeof value === "object") {
    const candidates = [
      value.message,
      value.description,
      value.detail,
      value.error,
    ];

    for (const candidate of candidates) {
      if (
        typeof candidate === "string" &&
        candidate.trim()
      ) {
        return candidate.trim();
      }
    }

    const validationErrors =
      value.errors && typeof value.errors === "object"
        ? Object.values(value.errors).flat()
        : [];

    if (validationErrors.length > 0) {
      return validationErrors
        .filter((item) => typeof item === "string")
        .join(" ");
    }
  }

  return fallback;
}

function normalizeToastInput(input, defaultTitle) {
  if (input && typeof input === "object" && !(input instanceof Error)) {
    return {
      title:
        typeof input.title === "string" && input.title.trim()
          ? input.title.trim()
          : defaultTitle,
      message: getReadableMessage(input),
      duration:
        typeof input.duration === "number"
          ? input.duration
          : undefined,
    };
  }

  return {
    title: defaultTitle,
    message: getReadableMessage(input),
    duration: undefined,
  };
}

function ToastItem({ toast, onClose }) {
  const config = toastTypes[toast.type] || toastTypes.info;

  return (
    <div
      style={{
        ...toastStyles.item,
        borderColor: config.borderColor,
      }}
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
    >
      <div
        style={{
          ...toastStyles.icon,
          background: config.iconBackground,
          color: config.iconColor,
        }}
        aria-hidden="true"
      >
        {config.icon}
      </div>

      <div style={toastStyles.content}>
        <p style={toastStyles.title}>
          {toast.title || config.title}
        </p>

        <p style={toastStyles.message}>
          {toast.message}
        </p>
      </div>

      <button
        type="button"
        style={toastStyles.close}
        onClick={() => onClose(toast.id)}
        aria-label="Tutup notifikasi"
      >
        ×
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const nextIdRef = useRef(1);

  const removeToast = useCallback((id) => {
    const timer = timersRef.current.get(id);

    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setToasts((current) =>
      current.filter((toast) => toast.id !== id)
    );
  }, []);

  const showToast = useCallback(
    (input, type = "success", duration = 3500) => {
      const normalizedType = toastTypes[type]
        ? type
        : "info";

      const config = toastTypes[normalizedType];

      const normalized = normalizeToastInput(
        input,
        config.title
      );

      const id = nextIdRef.current++;

      const finalDuration =
        normalized.duration ?? duration;

      const toast = {
        id,
        title: normalized.title,
        message: normalized.message,
        type: normalizedType,
      };

      setToasts((current) => [
        ...current,
        toast,
      ]);

      const timeout = Number(finalDuration);

      if (Number.isFinite(timeout) && timeout > 0) {
        const timer = setTimeout(() => {
          removeToast(id);
        }, timeout);

        timersRef.current.set(id, timer);
      }

      return id;
    },
    [removeToast]
  );

  const success = useCallback(
    (input, duration = 3500) => {
      return showToast(input, "success", duration);
    },
    [showToast]
  );

  const error = useCallback(
    (input, duration = 4500) => {
      return showToast(input, "error", duration);
    },
    [showToast]
  );

  const warning = useCallback(
    (input, duration = 4000) => {
      return showToast(input, "warning", duration);
    },
    [showToast]
  );

  const info = useCallback(
    (input, duration = 3500) => {
      return showToast(input, "info", duration);
    },
    [showToast]
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => {
        clearTimeout(timer);
      });

      timersRef.current.clear();
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      showToast,
      success,
      error,
      warning,
      info,
      removeToast,
    }),
    [
      showToast,
      success,
      error,
      warning,
      info,
      removeToast,
    ]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div
        className="helpdesk-toast-container"
        style={toastStyles.container}
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onClose={removeToast}
          />
        ))}
      </div>

      <style>
        {`
          @keyframes helpdesk-toast-in {
            from {
              opacity: 0;
              transform: translateX(20px);
            }

            to {
              opacity: 1;
              transform: translateX(0);
            }
          }

          @media (max-width: 600px) {
            .helpdesk-toast-container {
              top: max(12px, env(safe-area-inset-top)) !important;
              right: 12px !important;
              left: 12px !important;
              width: auto !important;
              max-width: none !important;
            }

            .helpdesk-toast-container > div {
              padding: 13px 14px !important;
              border-radius: 12px !important;
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .helpdesk-toast-container > div {
              animation: none !important;
            }
          }
        `}
      </style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error(
      "useToast harus digunakan di dalam ToastProvider."
    );
  }

  return context;
}

export default ToastProvider;

function Modal({
  isOpen,
  title,
  children,
  onClose,
  width = "600px",
}) {
  if (!isOpen) {
    return null;
  }

  const handleOverlayClick = (
    event
  ) => {
    if (
      event.target ===
      event.currentTarget
    ) {
      onClose?.();
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={
        handleOverlayClick
      }
      role="presentation"
    >
      <div
        className="modal-container"
        style={{
          maxWidth: width,
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="modal-header">
          <h3 id="modal-title">
            {title}
          </h3>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Tutup modal"
          >
            ×
          </button>
        </div>

        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
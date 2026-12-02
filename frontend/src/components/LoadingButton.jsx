import React from 'react';

/**
 * Action/submit button that disables itself and renders a spinner while saving.
 */
export default function LoadingButton({
  loading = false,
  loadingText = 'Saving...',
  disabled = false,
  type = 'submit',
  className = 'btn btn-teal',
  style,
  onClick,
  icon = null,
  children
}) {
  return (
    <button
      type={type}
      className={`${className} d-inline-flex align-items-center justify-content-center gap-2`.trim()}
      style={style}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <>
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          <span>{loadingText}</span>
        </>
      ) : (
        <>
          {icon}
          <span>{children}</span>
        </>
      )}
    </button>
  );
}

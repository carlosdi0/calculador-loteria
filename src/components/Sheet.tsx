"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  open: boolean;
  onClose(): void;
  /** Id of the heading inside that names the dialog. */
  labelledBy: string;
  children: ReactNode;
}

/** A modal: slides up from the bottom on a phone, sits in the middle on a wide screen. */
export function Sheet({ open, onClose, labelledBy, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="dialogo hoja"
      aria-labelledby={labelledBy}
      onClose={onClose}
      // A click on the dialog element itself is a click on the backdrop.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {open && (
        <div className="hoja-dentro">
          <button type="button" className="hoja-cerrar" onClick={onClose}>
            Cerrar
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}

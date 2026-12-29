import { X } from "lucide-react";
import { useState, useRef, useEffect, type ComponentPropsWithRef } from "react";
type Request = {
  message: string;
  action: string;
  value?: string;
  resolve: (answer: string | null) => void;
};
function request(message: string, action: string, value?: string) {
  return new Promise<string | null>((resolve) => {
    if (document.querySelector("dialog[open]:not(.writing-drawer)"))
      return resolve(null);
    window.dispatchEvent(
      new CustomEvent<Request>("fy-confirm", {
        detail: { message, action, value, resolve },
      }),
    );
  });
}
export async function ask(message: string, action = "Continue") {
  return (await request(message, action)) !== null;
}
export function linkPrompt(message: string, value: string) {
  return request(message, "Apply link", value);
}
export function ConfirmDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, set] = useState<Request>();
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    function receive(e: Event) {
      trigger.current = document.activeElement as HTMLElement;
      set((e as CustomEvent<Request>).detail);
    }
    window.addEventListener("fy-confirm", receive);
    return () => window.removeEventListener("fy-confirm", receive);
  }, []);
  useEffect(() => {
    if (pending) dialog.current?.showModal();
  }, [pending]);
  function end(value: string | null) {
    dialog.current?.close();
    set(undefined);
    trigger.current?.focus();
    pending?.resolve(value);
  }
  return (
    <Dialog
      ref={dialog}
      className="modal"
      aria-labelledby="question"
      aria-describedby="details"
      onCancel={(e) => {
        e.preventDefault();
        end(null);
      }}
    >
      {pending && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            end(String(new FormData(e.currentTarget).get("answer") ?? "ok"));
          }}
        >
          <button
            type="button"
            className="float-right"
            aria-label="Close dialog"
            onClick={() => end(null)}
          >
            <X />
          </button>
          <h2 id="question">
            {pending.value !== undefined
              ? "Edit link"
              : pending.action === "Continue"
                ? "Please confirm"
                : pending.action}
          </h2>
          <p id="details">{pending.message}</p>
          {pending.value !== undefined && (
            <input
              className="address"
              name="answer"
              aria-label="Link address"
              defaultValue={pending.value}
            />
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className="secondary"
              onClick={() => end(null)}
            >
              Cancel
            </button>
            <button
              className={
                "primary" +
                (/discard|remove|reset|clear|replace/i.test(pending.message)
                  ? " danger"
                  : "")
              }
            >
              {pending.action}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

// Native modal dialogs handle focus containment, Escape, and focus restoration.
export function Dialog(props: ComponentPropsWithRef<"dialog">) {
  const outside = useRef(false);
  function backdrop(el: HTMLDialogElement, x: number, y: number) {
    const r = el.getBoundingClientRect();
    return x < r.left || x >= r.right || y < r.top || y >= r.bottom;
  }
  return (
    <dialog
      {...props}
      onPointerDown={(e) => {
        outside.current =
          e.target === e.currentTarget &&
          backdrop(e.currentTarget, e.clientX, e.clientY);
      }}
      onClick={(e) => {
        const el = e.currentTarget;
        if (
          outside.current &&
          e.target === el &&
          backdrop(el, e.clientX, e.clientY)
        ) {
          if (el.dispatchEvent(new Event("cancel", { cancelable: true })))
            el.close();
        }
        outside.current = false;
      }}
    />
  );
}

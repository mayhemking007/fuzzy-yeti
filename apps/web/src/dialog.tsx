import { useState, useRef, useEffect } from "react";
type Request = {
  message: string;
  action: string;
  value?: string;
  resolve: (answer: string | null) => void;
};
function request(message: string, action: string, value?: string) {
  return new Promise<string | null>((resolve) => {
    if (document.querySelector("dialog[open]")) return resolve(null);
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
    <dialog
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
    </dialog>
  );
}

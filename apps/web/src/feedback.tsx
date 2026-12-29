"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, useRef } from "react";
import { tools } from "./catalogue";
import { apiOrigin } from "./origin";

export function MessageForm({ contact = false }: { contact?: boolean }) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const submission = useRef<string | null>(null);
  return (
    <form
      className="feedback"
      onInput={() => {
        submission.current = null;
        setNotice("");
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        const fields = Object.fromEntries(new FormData(form));
        const message = String(fields.message).trim();
        if (!message) return setNotice("Please write a message.");
        setBusy(true);
        try {
          submission.current ??= crypto.randomUUID();
          const response = await fetch(apiOrigin() + "/api/v1/feedback", {
            method: "POST",
            credentials: "omit",
            referrerPolicy: "no-referrer",
            redirect: "error",
            signal: AbortSignal.timeout(15000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: submission.current,
              category: contact ? "contact" : fields.category,
              name: contact
                ? String(fields.name).trim() || undefined
                : undefined,
              subject: contact
                ? String(fields.subject).trim() || undefined
                : undefined,
              message,
              email: String(fields.email).trim() || undefined,
              tool: fields.tool || undefined,
            }),
          });
          if (response.status === 429)
            return setNotice("Please wait one minute before trying again.");
          if (response.status === 400)
            return setNotice("Check your email address and message.");
          if (
            response.status !== 409 &&
            (response.status !== 201 || !(await response.json()).data?.received)
          )
            throw Error();
          form.reset();
          submission.current = null;
          setNotice(
            response.status === 409
              ? "This submission was already received."
              : contact
                ? "Thanks for reaching out. Your message made it to the workshop!"
                : "Thank you. Your feedback was received.",
          );
        } catch {
          setNotice(
            "Delivery could not be confirmed. Your note is here to retry.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        Send these fields to Fuzzy Yeti for review and an optional reply.
        Messages are kept for 90 days, then removed in the next hourly cleanup.
        Leave out book text, links and sensitive details.
      </p>
      <fieldset disabled={busy}>
        {contact ? (
          <>
            <label>
              Name (optional)
              <input name="name" autoComplete="name" maxLength={100} />
            </label>
            <Suspense fallback={<Subject />}>
              <RequestedSubject />
            </Suspense>
          </>
        ) : (
          <>
            <label>
              Category
              <Suspense fallback={<Category />}>
                <RequestedCategory />
              </Suspense>
            </label>
            <label>
              Tool (optional)
              <select name="tool">
                <option value="">None</option>
                {tools.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <label>
          {contact ? "Message" : "Your feedback"}
          <textarea required name="message" rows={4} maxLength={5000} />
        </label>
        <label>
          Email for a reply (optional)
          <input type="email" name="email" maxLength={254} />
        </label>
        <button className="primary">
          {busy ? "Sending…" : contact ? "Send message" : "Send feedback"}
        </button>
      </fieldset>
      <p role="status">{notice}</p>
    </form>
  );
}

function Category({ initial = "general" }: { initial?: string }) {
  return (
    <select key={initial} name="category" defaultValue={initial}>
      <option value="general">General</option>
      <option value="bug">Bug</option>
      <option value="usability">Usability</option>
      <option value="feature">Feature idea</option>
    </select>
  );
}
function RequestedCategory() {
  const value = useSearchParams().get("category");
  return (
    <Category
      initial={value === "bug" || value === "feature" ? value : "general"}
    />
  );
}

function Subject({ initial = "" }: { initial?: string }) {
  return (
    <label>
      Subject (optional)
      <input
        key={initial}
        name="subject"
        defaultValue={initial}
        maxLength={150}
      />
    </label>
  );
}
function RequestedSubject() {
  const reason = useSearchParams().get("reason");
  return (
    <Subject
      initial={
        reason === "hello"
          ? "Just saying hello"
          : reason === "collaboration"
            ? "Collaboration or partnership"
            : ""
      }
    />
  );
}

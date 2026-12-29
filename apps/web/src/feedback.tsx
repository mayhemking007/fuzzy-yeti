"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useRef } from "react";
import {
  Bug,
  Hand,
  Lightbulb,
  MessageSquare,
  Handshake,
  Copy,
} from "lucide-react";
import {
  categories,
  formatNote,
  hasTool,
  type Category,
} from "../../api/src/contactFields";
import { tools } from "./catalogue";
import { apiOrigin } from "./origin";
import { record } from "./events";
import { YetiMascot } from "./brand";
import { siteKey, Verification } from "./verification";
import { publicEmail } from "./publicEmail";

const choices = {
  hello: {
    icon: Hand,
    option: "Just saying hello",
    label: "Just saying hello",
    heading: "Send a little hello.",
    placeholder: "What's on your mind?",
    submit: "Send a note",
  },
  bug: {
    icon: Bug,
    option: "Found a bug?",
    label: "Reporting a bug",
    heading: "Tell me what went wrong.",
    placeholder: "What happened? What did you expect to happen?",
    submit: "Report bug",
  },
  feature: {
    icon: Lightbulb,
    option: "Have an idea?",
    label: "Suggesting a feature",
    heading: "Let's hear your idea.",
    placeholder: "What would you like Fuzzy Yeti to do?",
    submit: "Send suggestion",
  },
  feedback: {
    icon: MessageSquare,
    option: "Share your experience",
    label: "General feedback",
    heading: "Help make it better.",
    placeholder: "What worked? What could be better?",
    submit: "Send feedback",
  },
  partnership: {
    icon: Handshake,
    option: "Want to work together?",
    label: "Partnership or sponsorship",
    heading: "Let's work together.",
    placeholder: "Tell me a little about your idea.",
    submit: "Get in touch",
  },
};
function readQuery(params: URLSearchParams, legacy = false) {
  const raw = params.get("reason") ?? params.get("category");
  const category =
    categories.find((c) => c === raw) ??
    (raw === "collaboration"
      ? "partnership"
      : legacy || raw === "general" || raw === "usability"
        ? "feedback"
        : "hello");
  const tool = hasTool(category)
    ? tools.find((t) => t.id === params.get("tool"))?.id
    : undefined;
  return { category, tool: tool ?? "" };
}
function route(category: Category, tool: string) {
  return (
    "/contact/?reason=" +
    category +
    (hasTool(category) && tool ? "&tool=" + tool : "")
  );
}
export function FeedbackRedirect() {
  const router = useRouter();
  useEffect(() => {
    const { category, tool } = readQuery(
      new URLSearchParams(location.search),
      true,
    );
    router.replace(route(category, tool));
  }, [router]);
  return (
    <h1>
      <Link href="/contact/?reason=feedback">Feedback</Link>
    </h1>
  );
}
function Query({
  update,
}: {
  update: (value: ReturnType<typeof readQuery>) => void;
}) {
  const params = useSearchParams();
  useEffect(() => update(readQuery(params)), [params, update]);
  return null;
}
function failureMessage(code: string, verificationUnavailable: boolean) {
  if (code === "CONTACT_RATE_LIMITED")
    return "Please wait before trying again.";
  if (code === "CONTACT_VERIFICATION_FAILED" || verificationUnavailable)
    return "Spam verification needs another try.";
  if (code === "CONTACT_VALIDATION_FAILED")
    return "Check your email and message.";
  if (
    !code ||
    code === "CONTACT_DAILY_QUOTA_EXCEEDED" ||
    code === "CONTACT_MONTHLY_QUOTA_EXCEEDED"
  )
    return "Our messaging service is temporarily unavailable.";
  return "I couldn’t confirm submission. Your message may already have been accepted.";
}
export function Contact() {
  const [ready, setReady] = useState(false);
  const [{ category, tool }, setChoice] = useState<
    ReturnType<typeof readQuery>
  >({ category: "hello", tool: "" });
  const [fields, setFields] = useState({ name: "", email: "", message: "" });
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [failure, setFailure] = useState(""),
    [copied, setCopied] = useState("");
  const [token, setToken] = useState(siteKey ? "pending" : ""),
    [generation, refresh] = useState(0);
  const attempt = useRef<{
      payload: string;
      id: string;
      timestamp: string;
    } | null>(null),
    opened = useRef(false);
  useEffect(() => {
    setReady(true);
    if (!opened.current) {
      opened.current = true;
      record("contact_form_opened");
    }
  }, []);
  const choice = choices[category];
  const note = {
    category,
    tool: tool || undefined,
    name: fields.name.trim() || undefined,
    email: fields.email.trim() || undefined,
    message: fields.message.trim(),
  };
  const { subject, text } = formatNote(note);
  const fallback = !!failure || (!token && notice !== "success");
  function change(next: Category, id = "") {
    setNotice("");
    setCopied("");
    setChoice({ category: next, tool: hasTool(next) ? id : "" });
    window.history.replaceState(null, "", route(next, id));
  }
  async function copy(message?: string) {
    try {
      await navigator.clipboard.writeText(message ?? publicEmail);
      if (message) record("contact_message_copied");
      setCopied(message ? "Message copied." : "Email copied.");
    } catch {
      setCopied("Clipboard unavailable. Select and copy the text manually.");
    }
  }
  function retry() {
    setToken("pending");
    refresh((v) => v + 1);
  }
  return (
    <article className="editorial contact-page">
      <Suspense fallback={null}>
        <Query update={setChoice} />
      </Suspense>
      <header>
        <YetiMascot variant="messenger" size={120} />
        <h1>
          Say <em>hello.</em>
        </h1>
        <p>I built Fuzzy Yeti because I love books and making useful things.</p>
        <p>
          A book recommendation, an idea or just a little hello — I’d love to
          hear from you.
        </p>
        <div className="contact-choices">
          {categories.map((c) => {
            const { icon: Icon, option } = choices[c];
            return (
              <button
                key={c}
                type="button"
                disabled={!ready || busy}
                aria-pressed={category === c}
                onClick={() => change(c, hasTool(c) ? tool : "")}
              >
                <Icon />
                {option}
              </button>
            );
          })}
        </div>
        <strong>Prefer a good old-fashioned email?</strong>
        <p>You can always reach me directly.</p>
        <div className="contact-actions">
          <a
            href={"mailto:" + publicEmail}
            onClick={() => record("contact_email_clicked")}
          >
            {publicEmail}
          </a>
          <button aria-label="Copy email address" onClick={() => copy()}>
            <Copy />
          </button>
        </div>
        <span role="status">
          {copied === "Email copied." || (!fallback && copied) ? copied : ""}
        </span>
      </header>
      <form
        className="feedback"
        method="post"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ready || busy) return;
          if (!note.message) return setNotice("Please write a message.");
          if (!token || token === "pending") return;
          const payload = JSON.stringify(note);
          setBusy(true);
          setNotice("");
          setCopied("");
          try {
            if (attempt.current?.payload !== payload)
              attempt.current = {
                payload,
                id: crypto.randomUUID(),
                timestamp: new Date().toISOString(),
              };
            const { id, timestamp } = attempt.current;
            const response = await fetch(apiOrigin() + "/api/v1/contact", {
              method: "POST",
              credentials: "omit",
              referrerPolicy: "no-referrer",
              redirect: "error",
              signal: AbortSignal.timeout(16000),
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...note,
                id,
                timestamp,
                turnstileToken: token,
                website: new FormData(e.currentTarget).get("website"),
              }),
            });
            const body = await response.json();
            if (
              response.status !== 201 ||
              !body.success ||
              body.data?.received !== true
            ) {
              record("contact_failed");
              setFailure(
                typeof body.error?.code === "string"
                  ? body.error.code
                  : "unknown",
              );
              return;
            }
            record("contact_submitted");
            attempt.current = null;
            setFailure("");
            setFields({ name: "", email: "", message: "" });
            setNotice("success");
          } catch {
            record("contact_failed");
            setFailure("unknown");
          } finally {
            setBusy(false);
            retry();
          }
        }}
      >
        <h2>{choice.heading}</h2>
        <fieldset disabled={!ready || busy}>
          <div className={hasTool(category) ? "feedback-options" : undefined}>
            <label>
              Category
              <select
                value={category}
                onChange={(e) => change(e.target.value as Category, tool)}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {choices[c].label}
                  </option>
                ))}
              </select>
            </label>
            {hasTool(category) && (
              <label>
                Tool (optional)
                <select
                  value={tool}
                  onChange={(e) => change(category, e.target.value)}
                >
                  <option value="">Not specific to a tool</option>
                  {tools.map((t) => (
                    <option value={t.id} key={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="feedback-options">
            <label>
              Name (optional)
              <input
                autoComplete="name"
                maxLength={100}
                placeholder="Your name"
                value={fields.name}
                onChange={(e) => {
                  setNotice("");
                  setFields({ ...fields, name: e.target.value });
                }}
              />
            </label>
            <label>
              Email for a reply{" "}
              {category === "partnership" ? "(required)" : "(optional)"}
              <input
                type="email"
                autoComplete="email"
                required={category === "partnership"}
                maxLength={254}
                placeholder="Your email address"
                value={fields.email}
                onChange={(e) => {
                  setNotice("");
                  setFields({ ...fields, email: e.target.value });
                }}
              />
            </label>
          </div>
          <label htmlFor="contact-message">Message</label>
          <textarea
            id="contact-message"
            required
            maxLength={5000}
            rows={5}
            placeholder={choice.placeholder}
            value={fields.message}
            onChange={(e) => {
              setNotice("");
              setFields({ ...fields, message: e.target.value });
            }}
          />
          <div hidden>
            <label>
              Leave this blank
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <p>
            Resend emails your message to me. Please leave out sensitive
            information, private book content and personal documents.{" "}
            <Link href="/privacy/" prefetch={false}>
              Privacy Policy
            </Link>
          </p>
          {siteKey && <Verification key={generation} onToken={setToken} />}
          <button
            className="primary"
            disabled={!token || token === "pending" || busy}
          >
            {busy
              ? "Sending…"
              : token === "pending"
                ? "Verifying…"
                : failure
                  ? "Try again"
                  : choice.submit}
          </button>
        </fieldset>
        <div role="status">
          {notice === "success" ? (
            <>
              <strong>Thanks for reaching out!</strong>
              <p>
                Your message has been submitted. If you left an email address,
                I’ll get back to you when I can.
              </p>
            </>
          ) : (
            notice
          )}
        </div>
        {fallback && !busy && (
          <section className="contact-fallback">
            <div role="alert">
              <h3>A little hiccup.</h3>
              <p>
                {failureMessage(failure, Boolean(!token && siteKey))} Your
                message is still here, and you can send it directly by email
                instead.
              </p>
            </div>
            <div className="contact-actions">
              <a
                onClick={() => record("contact_fallback_clicked")}
                href={
                  "mailto:" +
                  publicEmail +
                  "?" +
                  new URLSearchParams({ subject, body: text })
                    .toString()
                    .replaceAll("+", "%20")
                }
              >
                Send via email
              </a>
              <button
                type="button"
                onClick={() => copy(subject + "\n\n" + text)}
              >
                Copy message
              </button>
              {!token && siteKey && (
                <button type="button" onClick={retry}>
                  Try again
                </button>
              )}
            </div>
            <span role="status">{copied !== "Email copied." && copied}</span>
          </section>
        )}
      </form>
    </article>
  );
}

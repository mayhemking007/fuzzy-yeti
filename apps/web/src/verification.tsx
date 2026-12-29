"use client";
import { useEffect, useRef } from "react";
type Widget = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme: string;
      size: string;
      callback: (value: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      "timeout-callback": () => void;
    },
  ) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Widget;
  }
}
export const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export function Verification({
  onToken,
}: {
  onToken: (value: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || !siteKey) return;
    let id: string | undefined,
      live = true;
    const fail = () => {
      if (live) onToken("");
    };
    let timer = setTimeout(fail, 20000);
    function mount() {
      if (!live || !el || !siteKey) return;
      if (!window.turnstile) return fail();
      clearTimeout(timer);
      timer = setTimeout(fail, 30000);
      if (id !== undefined) window.turnstile.remove(id);
      onToken("pending");
      try {
        id = window.turnstile.render(el, {
          sitekey: siteKey,
          action: "contact",
          theme:
            document.documentElement.dataset.theme === "dark"
              ? "dark"
              : "light",
          size: el.clientWidth < 300 ? "compact" : "flexible",
          callback: (value) => {
            clearTimeout(timer);
            if (live) onToken(value);
          },
          "expired-callback": fail,
          "timeout-callback": fail,
          "error-callback": fail,
        });
      } catch {
        fail();
      }
    }
    const observer = new MutationObserver(mount);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const script = document.createElement("script");
    if (window.turnstile) mount();
    else {
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload = mount;
      script.onerror = fail;
      document.head.append(script);
    }
    return () => {
      live = false;
      observer.disconnect();
      clearTimeout(timer);
      script.remove();
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [onToken]);
  return <div ref={root} />;
}

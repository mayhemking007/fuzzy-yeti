const configured = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
export const publicEmail =
  configured && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]+$/i.test(configured)
    ? configured
    : "hello@fuzzyyeti.site";

'use client';

import { useSyncExternalStore } from 'react';

type MailLinkProps = {
  local: string;
  domain: string;
  className?: string | undefined;
};

const emptySubscribe = () => () => undefined;

/*
 * A `mailto:` link whose server HTML carries neither `mailto:` nor an `@`
 * address (`\0040` paints `@` from CSS until React hydrates). Cloudflare's
 * Email Address Obfuscation therefore leaves the response untouched — no
 * blocked `email-decode.min.js` under our nonce CSP and no React #418
 * hydration mismatch — while hydrated browsers get a standard `<a href="mailto:…">`.
 */
export function MailLink({ local, domain, className }: MailLinkProps) {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const address = `${local}@${domain}`;

  if (!hydrated) {
    return (
      <span className={className}>
        <span className="after:content-['\0040']">{local}</span>
        <span>{domain}</span>
      </span>
    );
  }

  return (
    <a href={`mailto:${address}`} className={className}>
      {address}
    </a>
  );
}

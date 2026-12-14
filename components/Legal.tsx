import type { ReactNode } from "react";
import { Icons } from "./Icons";

/** One collapsible section of a legal page, styled like the FAQ accordion. */
export function LegalSection({
  title,
  open = false,
  children,
}: {
  title: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={open}>
      <summary>
        <h2>{title}</h2>
        <span className="faq-toggle" aria-hidden="true">
          {Icons.plus}
        </span>
      </summary>
      <div className="legal-body">{children}</div>
    </details>
  );
}

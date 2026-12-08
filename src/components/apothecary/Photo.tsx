"use client";

import { useState } from "react";
import { httpUrl } from "./format";

export function SpecimenPhoto({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="apo-photo apo-photo-empty">
        <p>No photograph stored</p>
      </div>
    );
  }
  return (
    <div className="apo-photo">
      {/* Same-origin display copy from /api/apothecary/media. One specimen photo per card. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="apo-specimen-photo"
        referrerPolicy={/^https?:/i.test(src) ? "no-referrer" : undefined}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function ReferencePlate({
  src,
  alt,
  illustration,
}: {
  src: string | null;
  alt: string;
  illustration: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const safe = httpUrl(src);
  return (
    <div className="apo-reference">
      {safe && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={safe} alt={alt} className="apo-reference-photo" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : (
        <span className="apo-reference-empty">No reference image</span>
      )}
      {illustration ? <span className="apo-illustration">Illustration</span> : null}
    </div>
  );
}

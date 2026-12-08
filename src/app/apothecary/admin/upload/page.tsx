import type { Metadata } from "next";
import { AdminUploadForm } from "./AdminUploadForm";

export const metadata: Metadata = { title: "Apothecary upload", robots: { index: false, follow: false } };

// Private, unstyled admin page. Every write still requires the admin token, which is asked for at runtime.
export default function AdminUploadPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-12 pt-6">
      <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">Curator</p>
      <h1 className="apo-display mt-2 text-3xl">Apothecary upload</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        Originals stay in the private store. The admin token is asked for here and kept in this browser tab only.
      </p>
      <div className="apo-frame apo-rarity-common mt-6">
        <div className="apo-parchment p-4 sm:p-5">
          <AdminUploadForm />
        </div>
      </div>
    </main>
  );
}

"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";

// Last-resort boundary: replaces the root layout when it or something above the
// (app) boundary throws. It ships its own html/body and inline styles because the
// app's layout and global CSS are exactly what it stands in for.
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("Root render failed:", error, error.digest ? `(digest ${error.digest})` : "");
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0f141c",
          color: "#e6ebf2",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        <title>Something went wrong</title>
        <div style={{ maxWidth: "360px", padding: "24px", textAlign: "center" }}>
          <p style={{ margin: "0 0 8px", fontSize: "18px", fontWeight: 600 }}>Something went wrong</p>
          <p style={{ margin: "0 0 20px", fontSize: "14px", lineHeight: 1.5, color: "#93a0b5" }}>
            The app hit an error while loading. Trying again usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{
              background: "#6d5ef0",
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}

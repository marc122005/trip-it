"use client";

/** Last-resort boundary for errors in the root layout. Must render its own <html> and <body>. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          background: "#0a0a09",
          color: "#f5f3ec",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          textAlign: "center",
          padding: "1rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: "2.5rem", margin: 0 }}>Something went wrong.</h1>
          <p style={{ color: "#a9a79f" }}>Please try again.</p>
          <button
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              background: "#fedb00",
              color: "#0a0a09",
              border: 0,
              borderRadius: 999,
              padding: "0.75rem 1.75rem",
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

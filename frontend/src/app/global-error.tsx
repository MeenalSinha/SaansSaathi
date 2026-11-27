"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "3rem 1rem",
          maxWidth: "36rem",
          margin: "0 auto",
        }}
      >
        <h1>Something went wrong</h1>
        <p>An unexpected error interrupted the application. Your data has not been changed.</p>
        <button type="button" onClick={reset} style={{ minHeight: "2.75rem", padding: "0 1rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}

/** Official-style App Store + Google Play badge marks (vector approximations). */

export function AppStoreBadge({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="28"
      height="28"
      viewBox="0 0 28 28"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M18.7 14.7c0-2.7 2.2-4 2.3-4.1-1.3-1.9-3.2-2.1-3.9-2.2-1.7-.2-3.2 1-4.1 1-.8 0-2.1-1-3.5-.9-1.8 0-3.4 1-4.3 2.6-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.2-2.5.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.5-1-2.4-5.3zM16.3 6.6c.7-.9 1.2-2.1 1.1-3.3-1 .1-2.3.7-3.1 1.6-.7.8-1.3 2-1.2 3.2 1.1.1 2.3-.5 3.2-1.5z"
      />
    </svg>
  );
}

export function GooglePlayBadge({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="28"
      height="28"
      viewBox="0 0 28 28"
      aria-hidden
    >
      <path fill="#EA4335" d="M4.2 3.6 15.3 14 4.2 24.4c-.5-.4-.8-1-.8-1.7V5.3c0-.7.3-1.3.8-1.7z" />
      <path fill="#FBBC04" d="m15.3 14 2.9-2.7 5.1 2.9c.8.5.8 1.7 0 2.2l-5.1 2.9L15.3 14z" />
      <path fill="#4285F4" d="M15.3 14 4.2 3.6C4.6 3.2 5.1 3 5.7 3c.4 0 .9.1 1.3.4l11.2 6.4L15.3 14z" />
      <path fill="#34A853" d="m18.2 17.4-11.2 6.4c-.4.2-.9.4-1.3.4-.6 0-1.1-.2-1.5-.6L15.3 14l2.9 3.4z" />
    </svg>
  );
}

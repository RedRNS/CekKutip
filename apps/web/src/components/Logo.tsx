/** The CekKutip mark: a speech bubble holding a check. Drawn, not an icon-library glyph. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg
      className="logo"
      width={size}
      height={Math.round((size * 30) / 32)}
      viewBox="0 0 32 30"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M7 2.2h18a5 5 0 0 1 5 5v10.6a5 5 0 0 1-5 5H15.4l-7.1 5.2a.6.6 0 0 1-.95-.5V22.8H7a5 5 0 0 1-5-5V7.2a5 5 0 0 1 5-5z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M10.2 12.6l4.1 4.1 7.6-8.4"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

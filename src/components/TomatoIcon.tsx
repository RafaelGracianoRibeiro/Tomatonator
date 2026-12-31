interface TomatoIconProps {
  className?: string
}

export function TomatoIcon({ className = 'h-5 w-5' }: TomatoIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <ellipse
        cx="16"
        cy="18.2"
        rx="11.5"
        ry="9.8"
        fill="#DC2626"
        stroke="#991B1B"
        strokeWidth="1.4"
      />
      <ellipse
        cx="12.2"
        cy="14.8"
        rx="2.9"
        ry="1.35"
        transform="rotate(-24 12.2 14.8)"
        fill="#FFFFFF"
        fillOpacity="0.38"
      />
      <path
        d="M16 5.2C16 7.4 16 8.8 16 9.8M16 9.8C13.8 8.3 11.4 8.2 9.8 9.4C11.4 10.1 13.1 10.9 14.1 11.8C14.8 11.1 15.4 10.5 16 9.8ZM16 9.8C18.2 8.3 20.6 8.2 22.2 9.4C20.6 10.1 18.9 10.9 17.9 11.8C17.2 11.1 16.6 10.5 16 9.8ZM16 9.8L16 12.6"
        stroke="#22C55E"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

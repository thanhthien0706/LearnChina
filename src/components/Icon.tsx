// Bộ icon nét (khung 24x24), màu theo chữ xung quanh.
const PATHS = {
  volume: "M11 5 6 9H3v6h3l5 4V5z M15.5 8.5a5 5 0 0 1 0 7 M18.5 5.5a9 9 0 0 1 0 13",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 11a7 7 0 0 0 14 0 M12 18v3 M8.5 21h7",
  translate: "M4 5h10 M9 3v2 M12 5c-1 5-4 8-8 10 M6 9c1.5 2.5 3.5 4.5 6 6 M12.5 21l4.5-10 4.5 10 M14.2 17.5h5.6",
  play: "M7 4.5v15l12-7.5z",
  stop: "M6 6h12v12H6z",
  pencil: "M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z M14.5 6.5l3 3",
  eyeOff: "M3 3l18 18 M10.6 6.2A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.7 3.3 M6.3 7.7A17 17 0 0 0 2.500 12S6 18 12 18a9.600 9.600 0 0 0 4-.9 M9.9 9.9a3 3 0 0 0 4.200 4.200",
  plus: "M12 5v14 M5 12h14",
  minus: "M5 12h14",
  check: "M4.5 12.500l5 5 10-11",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="svg-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

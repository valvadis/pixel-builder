const paths = {
  check: "M1 7h3v2h2v2h1V9h2V7h2V5h2V3h2v4h-2v2h-2v2H9v2H7v2H5v-2H3v-2H1z",
  cross:
    "M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z",
  play: "M4 2h2v2h3v2h3v2h2v1h-2v2H9v2H6v2H4z",
  exit: "M1 1h8v4H7V3H3v10h4v-2h2v4H1z M5 7h6V5h2v2h2v2h-2v2h-2V9H5z",
  gear: "M6 1h4v2h2V2h2v2h-1v2h2v4h-2v2h1v2h-2v-1h-2v2H6v-2H4v1H2v-2h1v-2H1V6h2V4H2V2h2v1h2zM6 6v4h4V6z",
  sound:
    "M1 6h3V5h2V3h2v10H6v-2H4v-1H1z M10 5h2v1h1v4h-1v1h-2V9h1V7h-1zM13 2h1v2h1v2h1v4h-1v2h-1v2h-1v-3h1V5h-1z",
  mute: "M1 6h3V5h2V3h2v10H6v-2H4v-1H1z M10 5h2v2h1V5h2v2h-1v2h1v2h-2V9h-1v2h-2V9h1V7h-1z",
  music: "M6 3h4V2h5v9h-1v1h-4V9h1V8h2V5h-3v1H8v7H7v1H2v-3h1v-1h3z",
  expand: "M1 1h6v2H3v4H1z M9 1h6v6h-2V3H9z M1 9h2v4h4v2H1z M13 9h2v6H9v-2h4z",
  language:
    "M1 1h11v2h2v7h-3v3H9v2H7v-4H1z M3 3v6h6v1h1V8h2V3z M5 4h3v1h1v3H7V7H6v1H4V5h1z M6 5v1h1V5z",
  person: "M6 2h4v4H6z M5 7h6v1h1v6H4V8h1z",
  people: "M3 2h4v4H3z M2 7h6v1h1v6H1V8h1z M10 3h4v4h-4z M10 8h4v1h1v5h-5z",
  brick: "M1 3h14v4H1z M1 8h6v4H1z M8 8h7v4H8z",
  key: "M1 3h14v10H1z M3 5v2h2V5z M7 5v2h2V5z M11 5v2h2V5z M4 9v2h8V9z",
  target:
    "M6 1h4v2h3v3h2v4h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3z M6 4v1H5v1H4v4h1v1h1v1h4v-1h1v-1h1V6h-1V5h-1V4z M7 7h2v2H7z",
  reset:
    "M1 1h2v3h2V2h7v2h2v3h1v5h-2v2h-3v1H6v-2h4v-1h3V7h-1V5h-2V4H6v2H5v1h3v2H1z",
  medal:
    "M2 1h4v2h1v3h2V3h1V1h4v3h-2v3h1v2h1v3h-2v2h-2v1H6v-1H4v-2H2V9h1V7h1V4H2z M7 8v2H5v2h2v2h2v-2h2v-2H9V8z",
  left: "M1 7h2V5h2V3h2v3h8v4H7v3H5v-2H3V9H1z",
  right: "M15 7h-2V5h-2V3H9v3H1v4h8v3h2v-2h2V9h2z",
  up: "M7 1v2H5v2H3v2h3v8h4V7h3V5h-2V3H9V1z",
  down: "M7 15v-2H5v-2H3V9h3V1h4v8h3v2h-2v2H9v2z",
  action:
    "M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2z M6 5v2H4v4h2V9h4v2h2V7h-2V5z M7 6h2v1H7z",
} as const;
export type Icon = keyof typeof paths;
export const icon = (name: Icon) =>
  `<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${paths[name]}"/></svg>`;

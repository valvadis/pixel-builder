export const medalName = "Medal za ukończenie";

export function medalIcon(): string {
  const emblem = "M9 10h2v2h3v2h-2v2h-4v-2H6v-2h3z";
  return `<span class="medal" role="img" aria-label="${medalName}"><svg viewBox="0 0 20 22" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="#863651" d="M2 0h5v2h2v2h2V2h2V0h5v3h-2v3h-2v3H6V6H4V3H2z"/>
    <path fill="#ed8194" d="M4 0h2v2h2v2h2v3H8V5H6V3H4z"/>
    <path fill="#352a43" d="M6 5h8v2h3v3h2v7h-2v2h-3v2H6v-2H3v-2H1v-7h2V7h3z"/>
    <path fill="var(--metal-shadow)" d="M6 6h8v2h3v2h1v6h-2v2h-2v2H6v-2H4v-2H2v-6h2V8h2z"/>
    <path fill="var(--metal)" d="M6 7h8v2h2v6h-2v2H6v-2H4V9h2z"/>
    <path fill="var(--metal-light)" d="M6 7h7v1H7v2H5v4H4V9h2z"/>
    <path fill="var(--metal-shadow)" d="${emblem}"/></svg></span>`;
}

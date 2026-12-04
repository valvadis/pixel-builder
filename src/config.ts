export const BOARD = { width: 320, height: 240 } as const;
export const APPEARANCES = ["blue", "gold", "mint", "violet", "red"] as const;
export type Appearance = (typeof APPEARANCES)[number];
export type CrewAppearance = readonly [Appearance, Appearance];
export type Language = "pl" | "en";

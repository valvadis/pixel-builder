export type Seat = 0 | 1;
export const controls = ["left", "right", "up", "down", "action"] as const;
export type Control = (typeof controls)[number];
export type Bindings = [Record<Control, string>, Record<Control, string>];

export function defaultBindings(): Bindings {
  return [
    {
      left: "ArrowLeft",
      right: "ArrowRight",
      up: "ArrowUp",
      down: "ArrowDown",
      action: "Enter",
    },
    {
      left: "KeyA",
      right: "KeyD",
      up: "KeyW",
      down: "KeyS",
      action: "KeyF",
    },
  ];
}

const usable =
  /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Enter|Space|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Minus|Equal)$/;

export function validBindings(value: unknown): value is Bindings {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const seen = new Set<string>();
  for (const binding of value) {
    for (const control of controls) {
      const code: unknown = binding?.[control];
      if (typeof code !== "string" || !usable.test(code) || seen.has(code))
        return false;
      seen.add(code);
    }
  }
  return true;
}

export function assignKey(
  bindings: Bindings,
  seat: Seat,
  control: Control,
  code: string,
): string | null {
  if (!usable.test(code))
    return "Wybierz literę, cyfrę, znak, strzałkę, Shift, Enter lub spację.";
  if (
    bindings.some((keys, i) =>
      controls.some((c) => (i !== seat || c !== control) && keys[c] === code),
    )
  )
    return "Ten klawisz jest już przypisany.";
  bindings[seat][control] = code;
  return null;
}

export function keyLabel(code: string): string {
  const aliases: Record<string, string> = {
    ArrowLeft: "←",
    ArrowRight: "→",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ShiftRight: "Prawy Shift",
    ShiftLeft: "Lewy Shift",
    Space: "Spacja",
    Comma: ",",
    Period: ".",
    Slash: "/",
    Semicolon: ";",
    Quote: "'",
    Minus: "−",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
  };
  return (
    aliases[code] ?? code.replace(/^(Key|Digit)/, "").replace("Numpad", "Num ")
  );
}

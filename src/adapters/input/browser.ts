import { type GamepadProvider, InputHub } from "./hub";

export const browserPads: GamepadProvider = () => {
  try {
    return typeof navigator.getGamepads === "function"
      ? navigator.getGamepads()
      : null;
  } catch {
    // Embedded pages and restricted browser profiles can deny the API.
    return null;
  }
};

export function attachBrowserInput(
  hub: InputHub,
  playing: () => boolean,
  onBlur: () => void,
): () => void {
  const events = new AbortController();
  const options = { signal: events.signal };
  const onDown = (event: KeyboardEvent) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement
    )
      return;
    const capture = hub.capturing;
    // The hub confirms menus, including focused HTML buttons. Suppress their synthetic click.
    const menuButton =
      !playing() &&
      (event.code === "Enter" ||
        (event.code === "Space" && event.target instanceof HTMLButtonElement));
    if (
      capture ||
      menuButton ||
      (playing() &&
        (event.code.startsWith("Arrow") ||
          event.code === "Space" ||
          event.code === "Enter"))
    )
      event.preventDefault();
    hub.keyDown(event.code, event.repeat);
  };
  const onUp = (event: KeyboardEvent) => {
    hub.keyUp(event.code);
  };
  window.addEventListener("keydown", onDown, options);
  window.addEventListener("keyup", onUp, options);
  const blur = () => {
    hub.clear();
    onBlur();
  };
  window.addEventListener("blur", blur, options);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) blur();
    },
    options,
  );
  window.addEventListener(
    "gamepaddisconnected",
    (event) => hub.disconnect(event.gamepad.index),
    options,
  );
  return () => events.abort();
}

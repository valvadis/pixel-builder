import type Phaser from "phaser";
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
  keyboard: Phaser.Input.Keyboard.KeyboardPlugin,
  hub: InputHub,
  playing: () => boolean,
  onBlur: () => void,
): () => void {
  const events = new AbortController();
  const options = { signal: events.signal };
  // Phaser may revisit queued native events while processing a burst in one frame.
  const seen = new WeakSet<KeyboardEvent>();
  const onDown = (event: KeyboardEvent) => {
    if (seen.has(event)) return;
    seen.add(event);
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
    if (seen.has(event)) return;
    seen.add(event);
    hub.keyUp(event.code);
  };
  keyboard.on("keydown", onDown);
  keyboard.on("keyup", onUp);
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
  return () => {
    keyboard.off("keydown", onDown);
    keyboard.off("keyup", onUp);
    events.abort();
  };
}

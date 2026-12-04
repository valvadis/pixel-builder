import type { CrewSize, InputCommand } from "../../domain";
import {
  assignKey,
  defaultBindings,
  type Bindings,
  type Control,
  type KeyBindingError,
  type Seat,
} from "./keys";

export interface PadSample {
  index: number;
  mapping: string;
  axes: readonly number[];
  buttons: readonly { pressed: boolean }[];
  connected?: boolean;
}

/** null means API inaccessible; array holes are normal after a disconnect. */
export type GamepadProvider = () => readonly (PadSample | null)[] | null;
type InputContext = "menu" | "join" | "playing" | "paused";
type Direction = "left" | "right" | "up" | "down";
type Buttons = Record<Direction | "action" | "back" | "start", boolean>;
const seats = [0, 1] as const;
const neutral = (): Buttons => ({
  left: false,
  right: false,
  up: false,
  down: false,
  action: false,
  back: false,
  start: false,
});
const axis = (minus: boolean, plus: boolean): -1 | 0 | 1 =>
  plus === minus ? 0 : plus ? 1 : -1;
const directions = ["up", "down", "left", "right"] as const;
const menuKeys: Record<Direction, readonly string[]> = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
};
const buttonNames = [...directions, "action", "back", "start"] as const;
const idleCommand = (): InputCommand => ({
  x: 0,
  y: 0,
  action: false,
  actionHeld: false,
});

function sample(pad: PadSample, deadzone: number): Buttons {
  const on = (index: number) => pad.buttons[index]?.pressed === true;
  const [x = 0, y = 0] = pad.axes;
  return {
    left: x < -deadzone || on(14),
    right: x > deadzone || on(15),
    up: y < -deadzone || on(12),
    down: y > deadzone || on(13),
    action: on(0),
    back: on(1),
    start: on(9),
  };
}

interface Connection {
  previous: Buttons;
  anyButton: boolean;
  blocked: Set<keyof Buttons>;
  awaitRelease: boolean;
}
interface Capture {
  seat: Seat;
  control: Control;
  done: (error: KeyBindingError | "cancelled" | null) => void;
}

interface InputFrame {
  commands: [InputCommand, InputCommand];
  nav: Direction | null;
  confirm: boolean;
  back: boolean;
  pause: boolean;
  disconnected: Seat[];
  joined: Seat[];
  unavailable: boolean;
  nonstandard: boolean;
}

export class InputHub {
  readonly bindings: Bindings;
  deadzone: number;
  lastDevice: "keyboard" | "pad" = "keyboard";
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly connections = new Map<number, Connection>();
  private readonly slots: [number | null, number | null] = [null, null];
  private lost: Seat[] = [];
  private captureKey?: Capture;
  private repeating: Direction | null = null;
  private repeatAt = 0;

  constructor(
    private readonly provider: GamepadProvider,
    bindings = defaultBindings(),
    deadzone = 0.25,
  ) {
    this.bindings = bindings;
    this.deadzone = deadzone;
  }

  get assignments(): readonly [number | null, number | null] {
    return this.slots;
  }
  get capturing(): boolean {
    return this.captureKey !== undefined;
  }

  restoreBindings(bindings: Bindings): void {
    this.clear();
    for (const seat of seats)
      Object.assign(this.bindings[seat], bindings[seat]);
  }

  capture(seat: Seat, control: Control, done: Capture["done"]): void {
    this.clear();
    this.captureKey = { seat, control, done };
  }

  keyDown(code: string, repeat = false): void {
    if (repeat || this.held.has(code)) return;
    this.lastDevice = "keyboard";
    if (this.captureKey) {
      const { seat, control, done } = this.captureKey;
      this.captureKey = undefined;
      done(
        code === "Escape"
          ? "cancelled"
          : assignKey(this.bindings, seat, control, code),
      );
      return;
    }
    this.held.add(code);
    this.pressed.add(code);
  }

  keyUp(code: string): void {
    this.held.delete(code);
  }

  /** Called on blur and screen transitions. A held pad must first release each input. */
  clear(): void {
    this.held.clear();
    this.pressed.clear();
    this.repeating = null;
    this.captureKey = undefined;
    for (const connection of this.connections.values()) {
      for (const key of buttonNames) {
        if (connection.previous[key]) connection.blocked.add(key);
      }
    }
  }

  /** Also handle native disconnect events occurring between two animation frames. */
  disconnect(index: number): void {
    this.connections.delete(index);
    for (const seat of seats) {
      if (this.slots[seat] === index) {
        this.slots[seat] = null;
        this.lost.push(seat);
      }
    }
  }

  poll(nowMs: number, context: InputContext, crew: CrewSize = 2): InputFrame {
    const activeSeats =
      crew === 1 && context !== "menu" ? seats.slice(0, 1) : seats;
    const pads = this.provider();
    const available = (pads ?? []).filter(
      (p): p is PadSample => !!p && p.connected !== false,
    );
    const standard = available.filter((p) => p.mapping === "standard");
    for (const index of this.connections.keys()) {
      if (!standard.some((p) => p.index === index)) this.disconnect(index);
    }

    const frame: InputFrame = {
      commands: [idleCommand(), idleCommand()],
      nav: null,
      confirm: this.pressed.has("Enter") || this.pressed.has("Space"),
      back: this.pressed.has("Escape"),
      pause: this.pressed.has("Escape"),
      disconnected: this.lost.filter((seat) => activeSeats.includes(seat)),
      joined: [],
      unavailable: pads === null,
      nonstandard: standard.length !== available.length,
    };
    this.lost = [];
    const menu = neutral();
    const taps = neutral();
    // A quick menu tap can include both keydown and keyup between frames.
    for (const direction of directions) {
      taps[direction] = menuKeys[direction].some((code) =>
        this.pressed.has(code),
      );
      menu[direction] =
        taps[direction] ||
        menuKeys[direction].some((code) => this.held.has(code));
    }
    const gameplay: [Buttons, Buttons] = [neutral(), neutral()];
    const actionHeld: [boolean, boolean] = [false, false];
    for (const seat of activeSeats) {
      const keys = this.bindings[seat];
      for (const direction of directions)
        gameplay[seat][direction] = this.held.has(keys[direction]);
      gameplay[seat].action = this.pressed.has(keys.action);
      actionHeld[seat] = this.held.has(keys.action);
    }

    for (const pad of standard) {
      const state = this.connections.get(pad.index) ?? {
        previous: neutral(),
        anyButton: false,
        blocked: new Set<keyof Buttons>(),
        awaitRelease: false,
      };
      this.connections.set(pad.index, state);
      const raw = sample(pad, this.deadzone);
      const now = { ...raw };
      for (const button of state.blocked) {
        if (raw[button]) now[button] = false;
        else state.blocked.delete(button);
      }
      const anyButton = pad.buttons.some((b) => b.pressed);
      const joinPress = anyButton && !state.anyButton;
      const edge = (k: keyof Buttons) => now[k] && !state.previous[k];
      const isActive = joinPress || buttonNames.some(edge);
      if (isActive) this.lastDevice = "pad";
      let seat = activeSeats.find((s) => this.slots[s] === pad.index);
      if (
        seat === undefined &&
        (context === "join" || context === "paused") &&
        joinPress &&
        !frame.disconnected.length
      ) {
        const alreadyAssigned = this.slots.includes(pad.index);
        seat = alreadyAssigned
          ? undefined
          : activeSeats.find((s) => this.slots[s] === null);
        if (seat !== undefined) {
          this.slots[seat] = pad.index;
          frame.joined.push(seat);
          state.awaitRelease = true;
        }
      }
      if (!anyButton) state.awaitRelease = false;
      if (!state.awaitRelease) {
        for (const d of directions) {
          menu[d] ||= now[d];
          taps[d] ||= edge(d);
          if (seat !== undefined) gameplay[seat][d] ||= now[d];
        }
        if (seat !== undefined) {
          // Both inputs drive one physical action per seat. Transferring a
          // hold between overlapping sources must not create another press.
          if (now.action) {
            gameplay[seat].action =
              edge("action") && (gameplay[seat].action || !actionHeld[seat]);
            actionHeld[seat] = true;
          }
        }
        if (context !== "playing" || seat !== undefined) {
          frame.confirm ||= edge("action");
          frame.back ||= edge("back");
          frame.pause ||= edge("start");
        }
      }
      state.previous = raw;
      state.anyButton = anyButton;
    }

    if (frame.disconnected.length) {
      this.clear();
      frame.confirm = frame.back = frame.pause = false;
    } else if (context === "playing") {
      for (const seat of activeSeats) {
        const b = gameplay[seat];
        frame.commands[seat] = {
          x: axis(b.left, b.right),
          y: axis(b.up, b.down),
          action: b.action,
          actionHeld: actionHeld[seat],
        };
      }
      frame.confirm = frame.back = false;
      this.repeating = null;
    } else {
      const vertical = axis(menu.up, menu.down),
        horizontal = axis(menu.left, menu.right);
      const direction =
        vertical < 0
          ? "up"
          : vertical > 0
            ? "down"
            : horizontal < 0
              ? "left"
              : horizontal > 0
                ? "right"
                : null;
      if (
        direction &&
        (taps[direction] ||
          direction !== this.repeating ||
          nowMs >= this.repeatAt)
      ) {
        frame.nav = direction;
        this.repeatAt =
          nowMs +
          (direction === this.repeating && !taps[direction] ? 130 : 380);
      }
      this.repeating = direction;
    }
    if (this.captureKey && frame.back) {
      const { done } = this.captureKey;
      this.captureKey = undefined;
      frame.back = false;
      done("cancelled");
    }
    this.pressed.clear();
    return frame;
  }
}

import type { PadSample } from "../../src/adapters/input";

export class TestPad implements PadSample {
  slots = Array.from({ length: 17 }, () => ({ pressed: false }));
  axes = [0, 0];
  mapping = "standard";
  constructor(public index: number) {}
  get buttons() {
    return this.slots;
  }
  hold(...indices: number[]): void {
    this.slots.forEach((b, i) => {
      b.pressed = indices.includes(i);
    });
  }
}

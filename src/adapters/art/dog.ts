import {
  DOG_SIT_TICKS,
  DOG_LADDER_PUSH_TICKS,
  DOG_WARNING_TICKS,
  dogPose,
  type DogState,
  type LevelDefinition,
} from "../../domain";
import { ink, rect, type Paper } from "./pixels";

const fur = "#D89A63";
const ear = "#94563C";
const dark = "#423543";

function tail(p: Paper, x: number, y: number, wag: boolean) {
  const tipX = wag ? x - 5 : x - 3;
  const tipY = wag ? y - 3 : y - 5;
  rect(p, x - 2, y - 1, 4, 3, dark);
  rect(p, tipX + 1, tipY + 1, 3, y - tipY, ear);
  rect(p, x - 2, y - 1, 4, 1, fur);
  rect(p, tipX, tipY, 3, 2, ink.cream);
}

function head(p: Paper, lift: number, earsBack: boolean, blink: boolean) {
  p.save();
  p.translate(0, lift);
  // A folded near ear, an upright far ear and a white muzzle in profile.
  rect(p, 5, -12, 2, 4, ear);
  rect(p, 1, -11, 6, 6, dark);
  rect(p, 2, -11, 5, 5, fur);
  rect(p, 0, earsBack ? -11 : -12, 3, 4, ear);
  rect(p, earsBack ? -2 : 0, earsBack ? -11 : -12, 2, 2, ear);
  rect(p, 0, -9, 2, 2, dark);
  rect(p, 4, -10, 2, 1, ink.cream);
  rect(p, 5, -9, blink ? 2 : 1, 1, dark);
  rect(p, 5, -8, 5, 2, ink.cream);
  rect(p, 8, -9, 2, 2, dark);
  rect(p, 4, -6, 4, 1, ink.cream);
  // This red kerchief stays visible between the builders' boots.
  rect(p, -1, -6, 6, 2, ink.red);
  rect(p, -2, -5, 2, 2, ink.red);
  rect(p, 2, -4, 2, 1, ink.red);
  p.restore();
}

function sit(p: Paper, elapsed: number) {
  tail(p, -5, -3, Math.floor(elapsed / 9) % 2 === 0);
  rect(p, -6, -5, 8, 5, dark);
  rect(p, -5, -6, 7, 5, fur);
  rect(p, -2, -8, 6, 6, fur);
  rect(p, 1, -6, 4, 5, ink.cream);
  rect(p, -5, -2, 4, 2, ear);
  rect(p, -4, -1, 5, 1, ink.cream);
  rect(p, 2, -2, 2, 2, dark);
  rect(p, 3, -1, 3, 1, ink.cream);
  head(p, 0, false, elapsed % 86 >= 81);
}

function run(p: Paper, stride: number) {
  const reach = [-2, 0, 2, 0][stride];
  const bob = stride % 2;
  tail(p, -6, -6 + bob, bob === 0);
  // Near and far legs move in opposite pairs; a paw always meets the ground.
  rect(p, -5 - reach, -4, 2, 3, ear);
  rect(p, 2 + reach, -4, 2, 3, ear);
  rect(p, -5 + reach, -3, 2, 3, dark);
  rect(p, 2 - reach, -3, 2, 3, dark);
  rect(p, -5 + reach, -1, 3, 1, ink.cream);
  rect(p, 2 - reach, -1, 3, 1, ink.cream);
  rect(p, -7, -7 + bob, 11, 4, dark);
  rect(p, -6, -7 + bob, 10, 3, fur);
  rect(p, -6, -6 + bob, 3, 2, ear);
  rect(p, 2, -7 + bob, 4, 4, ink.cream);
  head(p, bob, reach <= 0, false);
}

export function paintDog(p: Paper, level: LevelDefinition, dog: DogState) {
  const pose = dogPose(level, dog);
  if (!pose) return;
  p.save();
  p.translate(pose.x, pose.y);
  p.scale(pose.facing, 1);
  if (pose.phase === "warning") {
    const pulse = (DOG_WARNING_TICKS - dog.remaining) % 20;
    if (pulse < 15) {
      const spread = Math.floor(pulse / 6);
      rect(p, 10 + spread, -15 - spread, 2, 2, ink.cream);
      rect(p, 14 + spread, -10, 3, 1, ink.cream);
    }
  } else if (pose.phase === "sitting" || pose.phase === "ladder-push") {
    const elapsed =
      (pose.phase === "sitting" ? DOG_SIT_TICKS : DOG_LADDER_PUSH_TICKS) -
      dog.remaining;
    sit(p, elapsed);
    if (elapsed < 45 && elapsed % 20 < 12) {
      const spread = Math.floor((elapsed % 20) / 4);
      rect(p, 11 + spread, -11 - spread, 2, 1, ink.cream);
      rect(p, 14 + spread, -8, 2, 1, ink.cream);
    }
  } else run(p, Math.floor(dog.remaining / 5) % 4);
  p.restore();
}

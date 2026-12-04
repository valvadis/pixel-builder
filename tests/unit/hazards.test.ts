import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  advanceHazards,
  blockedByPallet,
  BRICK_WIDTH,
  initialHazards,
  IDLE,
  NEUTRAL,
  playTick,
  PALLET_LIFT,
  PALLET_WARNING,
  pranksterPose,
  THIEF_SIGHT,
  type BuildSlot,
  type LevelDefinition,
  type PalletState,
} from "../../src/domain";

// Two rows on each deck with a central helipad. IDs deliberately do not encode position.
const slots: BuildSlot[] = [];
for (const floorY of [208, 192, 176]) {
  for (const x of [
    64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224, 240, 256,
  ]) {
    const id = "base-" + x + "-" + floorY;
    slots.push({ id, x, y: floorY - 4, floorY, supportId: null });
    slots.push({ id: "cap-" + id, x, y: floorY - 12, floorY, supportId: id });
  }
}
const site: LevelDefinition = {
  id: "fixture",
  name: "Doki",
  ground: { left: 8, right: 312, y: 208 },
  platforms: [192, 176].map((y) => ({ left: 40, right: 280, y })),
  ladder: { x: 48, top: 176, bottom: 208, minX: 48, maxX: 272 },
  stores: [
    { x: 32, y: 200 },
    { x: 292, y: 200 },
  ],
  spawns: [
    { x: 40, y: 208 },
    { x: 284, y: 208 },
  ],
  slots,
  blueprint: [],
  holes: [],
  evacuation: { left: 144, right: 176, y: 176 },
};
const x = site.ladder.x;
const initial = initialHazards();
function crane(
  pallet: PalletState,
  ladderX = x,
  filled: readonly string[] = [],
  level = site,
) {
  return advanceHazards({ ...initial, pallet }, level, ladderX, filled);
}
const waiting = { phase: "away", remaining: 1, visit: 0 } as const;
function warning() {
  const { pallet } = crane(waiting).hazards;
  if (pallet.phase !== "warning")
    throw new Error("Paleta powinna być zapowiedziana");
  return pallet;
}

describe("złodziej cegieł", () => {
  it("wybiera cegłę z parteru, kradnie jedną spod górnej i wynosi ją za ekran", () => {
    const [bottom, top, spare] = slots;
    const high = slots.find((slot) => slot.floorY < site.ground.y)!;
    const level = { ...site, blueprint: [bottom.id, top.id, spare.id] };
    const session = new GameSession([level]);
    session.start(0, 1);
    const initial = session.state;
    const waiting = {
      ...initial,
      players: [
        { ...initial.players[0], x, y: 192 },
        initial.players[1],
      ] as const,
      filled: [bottom.id, top.id, high.id],
      hazards: {
        ...initial.hazards,
        prankster: {
          ...initial.hazards.prankster,
          direction: 1 as const,
          remaining: 1,
        },
      },
    };
    const noBrick = playTick({ ...waiting, filled: [high.id] }, NEUTRAL, level);
    expect(noBrick.state.hazards.prankster.phase).toBe("away");
    const upperVisit = playTick(
      {
        ...waiting,
        hazards: {
          ...waiting.hazards,
          prankster: { ...waiting.hazards.prankster, visit: 1 },
        },
      },
      NEUTRAL,
      level,
    );
    expect(upperVisit.state.hazards.prankster.brickId).toBe(top.id);
    let { state } = playTick(waiting, NEUTRAL, level);
    expect(state.hazards.prankster).toMatchObject({
      phase: "approaching",
      brickId: bottom.id,
      anchorX: bottom.x,
    });
    const events = [];
    while (!state.hazards.prankster.carrying) {
      expect(state.ticks).toBeLessThan(200);
      const step = playTick(state, NEUTRAL, level);
      events.push(...step.events);
      state = step.state;
    }
    expect(events).toEqual([
      { type: "prank-warning" },
      { type: "brick-theft", slot: bottom.id },
    ]);
    expect(state.filled).toEqual([top.id, high.id]);
    expect(state.ladder).toEqual(initial.ladder);
    expect(state.hazards.prankster.phase).toBe("leaving");
    // The builder steps toward the thief while laying the brick back.
    const toward = Math.sign(
      pranksterPose(level, state.hazards.prankster)!.x - bottom.x,
    ) as -1 | 1;
    const repair = playTick(
      {
        ...state,
        players: [
          {
            ...state.players[0],
            x: bottom.x - 2 * toward,
            y: site.ground.y,
            carrying: true,
          },
          state.players[1],
        ],
      },
      [{ ...IDLE, action: true, x: toward }, IDLE],
      level,
    );
    expect(repair.events).toEqual([
      { type: "build", player: 1, slot: bottom.id },
    ]);
    expect(repair.state.filled).toContain(top.id);
    expect(repair.state.hazards.prankster).toMatchObject({
      carrying: true,
      escape: { ticks: 11 },
    });
    state = repair.state;
    while (state.hazards.prankster.remaining > 1)
      state = playTick(state, NEUTRAL, level).state;
    expect(pranksterPose(level, state.hazards.prankster)!.x).toBeLessThan(0);
    const gone = playTick(state, NEUTRAL, level).state;
    expect(gone.hazards.prankster).not.toHaveProperty("carrying");
    expect(pranksterPose(level, gone.hazards.prankster)).toBeNull();
  });

  it("ucieka tylko przed budowniczym idącym w jego stronę z odległości do 1/3 ekranu", () => {
    const [target, , other] = slots;
    const level = { ...site, blueprint: [target.id] };
    const session = new GameSession([level]);
    session.start(0, 1);
    const before = session.state;
    const warning = {
      ...before,
      filled: [other.id],
      players: [
        { ...before.players[0], x, y: site.ground.y },
        before.players[1],
      ] as const,
      hazards: {
        ...before.hazards,
        prankster: {
          ...before.hazards.prankster,
          phase: "warning" as const,
          remaining: 1,
          direction: 1 as const,
          brickId: other.id,
          anchorX: other.x,
        },
      },
    };
    const position = pranksterPose(level, warning.hazards.prankster);
    const theft = [{ type: "brick-theft", slot: other.id }];
    const at = (px: number, y = site.ground.y) => ({
      ...warning,
      players: [
        { ...warning.players[0], x: px, y },
        warning.players[1],
      ] as const,
    });
    const walk = (dx: -1 | 0 | 1, y: -1 | 0 | 1 = 0) =>
      [{ ...IDLE, x: dx, y }, IDLE] as const;
    expect(x).toBeLessThan(position!.x);
    // Standing still, walking away or descending to the ground goes unnoticed.
    expect(playTick(warning, NEUTRAL, level).events).toEqual(theft);
    expect(playTick(at(x + 20), walk(-1), level).events).toEqual(theft);
    expect(
      playTick(at(x, site.ground.y - 2), walk(0, 1), level).events,
    ).toEqual(theft);
    // A builder approaching from further than a third of the screen is ignored.
    const far = Math.ceil(position!.x + THIEF_SIGHT) + 4;
    expect(playTick(at(far), walk(-1), level).events).toEqual(theft);
    expect(
      playTick(at(far - 6), walk(-1), level).state.hazards.prankster,
    ).toMatchObject({ phase: "leaving", escape: { x: position?.x } });
    const escaped = playTick(warning, walk(1), level);
    expect(escaped.events).toEqual([]);
    expect(escaped.state.filled).toEqual(warning.filled);
    expect(escaped.state.hazards.prankster).toMatchObject({
      phase: "leaving",
      escape: { x: position?.x },
    });
    expect(pranksterPose(level, escaped.state.hazards.prankster)?.x).toBe(
      position?.x,
    );
    const next = playTick(escaped.state, NEUTRAL, level);
    expect(pranksterPose(level, next.state.hazards.prankster)!.x).toBeLessThan(
      position!.x - 3,
    );
    const empty = playTick({ ...warning, filled: [] }, NEUTRAL, level);
    expect(empty.events).toEqual([]);
    expect(empty.state.hazards.prankster.carrying).toBeUndefined();
  });

  it("może odsłonić gotowy obrys, kradnąc nadmiarową cegłę, i nadal dobiec do krawędzi", () => {
    const [required, , surplus] = slots;
    const level = { ...site, blueprint: [required.id] };
    const session = new GameSession([level]);
    session.start(0, 1);
    const before = session.state;
    const taken = playTick(
      {
        ...before,
        players: [{ ...before.players[0], x, y: 192 }, before.players[1]],
        filled: [required.id, surplus.id],
        hazards: {
          ...before.hazards,
          prankster: {
            ...before.hazards.prankster,
            phase: "warning",
            visit: 1,
            remaining: 1,
            brickId: surplus.id,
            anchorX: surplus.x,
          },
        },
      },
      NEUTRAL,
      level,
    );
    expect(taken.events).toEqual([
      { type: "brick-theft", slot: surplus.id },
      { type: "ready" },
    ]);
    expect(taken.state.filled).toEqual(level.blueprint);
    expect(taken.state.hazards.prankster.carrying).toBe(true);
    let state = taken.state;
    for (let n = 0; n < taken.state.hazards.prankster.remaining; n++) {
      const step = playTick(state, NEUTRAL, level);
      expect(step.events).toEqual([]);
      state = step.state;
    }
    expect(state.hazards).toEqual(initialHazards());
  });
});

describe("paleta na haku", () => {
  it("cień poprzedza dokładnie dwa sąsiednie dolne pola. Podnoszenie natychmiast znosi blokadę", () => {
    const marked = warning();
    expect(marked.remaining).toBe(PALLET_WARNING);
    expect(slots.some((s) => blockedByPallet(s, marked))).toBe(false);
    const down = crane({ ...marked, remaining: 1 });
    expect(down.events).toEqual([{ type: "pallet-down" }]);
    const occupied = slots.filter((s) =>
      blockedByPallet(s, down.hazards.pallet),
    );
    expect(occupied).toHaveLength(2);
    expect(occupied.map((s) => s.id)).toEqual(marked.slotIds);
    expect(occupied[1].x - occupied[0].x).toBe(BRICK_WIDTH);
    expect(
      occupied.every((s) => s.floorY === 192 && s.supportId === null),
    ).toBe(true);
    const lift = crane({ ...down.hazards.pallet, remaining: 1 });
    expect(lift.hazards.pallet).toMatchObject({
      phase: "lifting",
      remaining: PALLET_LIFT,
    });
    expect(slots.some((s) => blockedByPallet(s, lift.hazards.pallet))).toBe(
      false,
    );
    expect(
      crane({ ...lift.hazards.pallet, remaining: 1 }).hazards.pallet,
    ).toMatchObject({ phase: "away", visit: 1 });
  });
  it("w całym cyklu zachowuje odstęp od kół i wyłącza korytarz kabla nad H", () => {
    for (const ladderX of [48, 70, 102, 177, 261]) {
      for (let visit = 0; visit < 24; visit++) {
        const { pallet } = crane({ ...waiting, visit }, ladderX).hazards;
        if (pallet.phase === "away")
          throw new Error("Na tej planszy zostały wolne pary");
        const right = pallet.leftX + 2 * BRICK_WIDTH;
        expect(right <= ladderX - 7 || pallet.leftX >= ladderX + 7).toBe(true);
        expect(
          right < site.evacuation.left || pallet.leftX > site.evacuation.right,
        ).toBe(true);
      }
    }
  });
  it("ustępuje drabinie w każdej fazie, również gdy w tym samym kroku przesunie ją pies", () => {
    const marked = warning();
    for (const phase of ["warning", "down", "lifting"] as const) {
      expect(
        crane({ ...marked, phase }, marked.leftX + 2).hazards.pallet.phase,
      ).toBe("away");
    }
    const session = new GameSession([{ ...site, blueprint: [slots[0].id] }]);
    session.start();
    const shove = playTick(
      {
        ...session.state,
        dog: { phase: "ladder-push", side: "left", remaining: 1, targetX: x },
        hazards: { ...initial, pallet: { ...marked, phase: "down" } },
      },
      NEUTRAL,
      session.level,
    );
    expect(shove.events).toEqual([{ type: "ladder-shove" }]);
    expect(shove.state.hazards.pallet.phase).toBe("away");
  });
  it("pozostawia zamontowane cegły na miejscu i odwołuje dostawę, jeśli ekipa wyprzedzi hak", () => {
    const marked = warning();
    const mounted = [marked.slotIds[0]];
    const cancelled = crane({ ...marked, remaining: 1 }, x, mounted);
    expect(cancelled.events).toEqual([]);
    expect(cancelled.hazards.pallet.phase).toBe("away");
    const choice = crane(waiting, x, mounted).hazards.pallet;
    if (choice.phase === "away") throw new Error("Powinna istnieć inna para");
    expect(choice.slotIds).not.toContain(mounted[0]);
    expect(mounted).toEqual([marked.slotIds[0]]);
    expect(
      crane(
        waiting,
        x,
        slots.map((s) => s.id),
      ).hazards.pallet.phase,
    ).toBe("away");
  });
});

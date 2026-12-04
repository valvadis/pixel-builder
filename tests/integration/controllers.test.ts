import { expect, it } from "vitest";
import { InputHub } from "../../src/adapters/input";
import { GameSession } from "../../src/application";
import { levels } from "../../src/levels";
import { TestPad } from "../helpers/pads";

it("steruje sesją dwoma padami, pauzuje po utracie jednego i pozwala jawnie przydzielić nowy indeks", () => {
  const session = new GameSession(levels);
  const first = new TestPad(4),
    second = new TestPad(2);
  const devices = [first, second];
  const hub = new InputHub(() => devices);
  first.hold(0);
  expect(hub.poll(0, "join").joined).toEqual([0]);
  second.hold(0);
  expect(hub.poll(1, "join").joined).toEqual([1]);
  expect(hub.assignments).toEqual([4, 2]);
  first.hold();
  second.hold();
  hub.poll(2, "join");
  session.start();
  first.hold(15);
  second.hold(14);
  const start = session.state.players;
  session.tick(hub.poll(3, "playing").commands);
  expect(session.state.players[0].x).toBeGreaterThan(start[0].x);
  expect(session.state.players[1].x).toBeLessThan(start[1].x);
  devices.shift();
  const lost = hub.poll(4, "playing");
  expect(lost.disconnected).toEqual([0]);
  expect(lost.commands.map((c) => c.x)).toEqual([0, 0]);
  if (lost.disconnected.length) session.pause();
  const paused = session.state;
  const replacement = new TestPad(7);
  devices.push(replacement);
  session.tick(hub.poll(5, "paused").commands);
  expect(hub.assignments).toEqual([null, 2]);
  replacement.hold(0);
  const join = hub.poll(6, "paused");
  expect(join).toMatchObject({ joined: [0], confirm: false });
  expect(session.state).toBe(paused);
  expect(hub.assignments).toEqual([7, 2]);
  replacement.hold();
  second.hold();
  hub.poll(7, "paused");
  replacement.hold(0);
  if (hub.poll(8, "paused").confirm) session.resume();
  hub.clear();
  const commands = hub.poll(9, "playing").commands;
  expect(commands).toEqual([
    { x: 0, y: 0, action: false, actionHeld: false },
    { x: 0, y: 0, action: false, actionHeld: false },
  ]);
  session.tick(commands);
  expect(session.state.phase).toBe("playing");
  expect(session.state.ticks).toBe(paused.ticks + 1);
});

it("łączy P1 na padzie z P2 na klawiaturze; nie gubi rozłączenia pomiędzy klatkami", () => {
  const pad = new TestPad(1);
  const hub = new InputHub(() => [pad]);
  pad.hold(0);
  hub.poll(0, "join");
  pad.hold();
  hub.poll(1, "join");
  pad.hold(15, 0);
  hub.keyDown("KeyA");
  hub.keyDown("KeyF");
  expect(hub.poll(2, "playing").commands).toEqual([
    { x: 1, y: 0, action: true, actionHeld: true },
    { x: -1, y: 0, action: true, actionHeld: true },
  ]);
  hub.disconnect(1);
  expect(hub.poll(3, "playing")).toMatchObject({
    disconnected: [0],
    commands: [
      { x: 0, action: false, actionHeld: false },
      { x: 0, action: false, actionHeld: false },
    ],
  });
  expect(hub.assignments).toEqual([null, null]);
});

it("zapamiętuje krótki Enter między krokami symulacji i wykonuje jedną interakcję w długiej klatce", () => {
  const hub = new InputHub(() => []);
  const session = new GameSession(levels);
  session.start();
  hub.keyDown("Enter");
  const pressed = hub.poll(3, "playing").commands;
  expect(pressed[0]).toMatchObject({ action: true, actionHeld: true });
  expect(session.advance(3, pressed)).toEqual([]);
  hub.keyUp("Enter");
  const released = hub.poll(5, "playing").commands;
  expect(released[0]).toMatchObject({ action: false, actionHeld: false });
  expect(session.advance(2, released)).toEqual([]);
  const events = session.advance(50, hub.poll(55, "playing").commands);
  expect(events).toEqual([{ type: "pickup", player: 1 }]);
  expect(session.state.players[0].carrying).toBe(true);
});

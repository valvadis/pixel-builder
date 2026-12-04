import cityHall from "./city-hall.json" with { type: "json" };
import church from "./catholic-church.json" with { type: "json" };
import centre from "./commercial-centre.json" with { type: "json" };
import museum from "./history-museum.json" with { type: "json" };
import memorial from "./memorial-building.json" with { type: "json" };
import { parseLevel } from "./validate";
export {
  parseLevel,
  proveReachable,
  validateLevel,
  reachablePoints,
} from "./validate";
// Reachability is proven by `tools/prove-levels.ts` at build and by the tests.
export const levels = [cityHall, church, centre, museum, memorial].map(
  parseLevel,
);

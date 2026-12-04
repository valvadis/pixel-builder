import cityHall from "./city-hall.json" with { type: "json" };
import church from "./catholic-church.json" with { type: "json" };
import centre from "./commercial-centre.json" with { type: "json" };
import museum from "./history-museum.json" with { type: "json" };
import memorial from "./memorial-building.json" with { type: "json" };
import { validateLevel } from "./validate";
export { validateLevel, reachablePoints } from "./validate";
export const levels = [cityHall, church, centre, museum, memorial].map(
  validateLevel,
);

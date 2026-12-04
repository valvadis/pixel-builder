import "./style.css";
import { GameSession } from "./application";
import { levels } from "./levels";
import { InputHub, browserPads } from "./adapters/input";
import { createBrowserStore } from "./adapters/storage";
import { createGame } from "./scenes";
import { createInterface } from "./ui";

const store = createBrowserStore();
const settings = store.load();
const input = new InputHub(browserPads, settings.bindings, settings.deadzone);
const session = new GameSession(levels);
const { frame, bindInput } = createInterface(session, input, store, settings);
createGame(document.getElementById("world")!, frame, bindInput);

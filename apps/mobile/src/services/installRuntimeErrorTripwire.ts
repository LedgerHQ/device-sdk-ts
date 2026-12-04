import { installRuntimeErrorTripwire } from "./runtimeErrors";

// Its own module, imported first, so it runs before any SDK module loads.
installRuntimeErrorTripwire();

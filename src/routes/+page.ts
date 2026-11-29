// Scenariobyggeren lagres i nettleseren (localStorage), og det finnes ikke på serveren.
// Derfor lages siden bare i nettleseren. Da slipper vi at siden først vises med feil data og så blinker.
export const ssr = false;

// Windows: Verbindung zu spedilotse_windows.py (ersetzt beim Bauen web/programm.js)
var PROGRAMM = "SpediLotse", WINDOWS = true;
window.KOMPASS_BRUECKE = {
  bereit: new Promise((ok) => window.pywebview?.api?.ruf ? ok() : window.addEventListener("pywebviewready", ok, { once: true })),
  async postMessage(m) { await this.bereit; const r = await window.pywebview.api.ruf(m); if (r.fehler) throw new Error(r.fehler); return r.ok; },
};

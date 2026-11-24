export const DATA_SAVER_KEY = "jobspace:data-saver";

// Runs inline before first paint, so the page never flashes images in data saver mode.
export const DATA_SAVER_SCRIPT = `(function(){try{var v=localStorage.getItem(${JSON.stringify(
  DATA_SAVER_KEY,
)});var c=navigator.connection;var on=v?v==="on":!!(c&&c.saveData);if(on)document.documentElement.setAttribute("data-saver","on")}catch(e){}})();`;

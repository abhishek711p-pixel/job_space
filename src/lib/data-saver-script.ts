/** localStorage key: "on" or "off". Missing means follow the phone's own data saver. */
export const DATA_SAVER_KEY = "jobspace:data-saver";

/**
 * Runs before the page paints (root layout), so images and animations are already
 * off on the very first frame. Plain string: it must not depend on any bundle.
 */
export const DATA_SAVER_SCRIPT = `(function(){try{var v=localStorage.getItem(${JSON.stringify(
  DATA_SAVER_KEY,
)});var c=navigator.connection;var on=v?v==="on":!!(c&&c.saveData);if(on)document.documentElement.setAttribute("data-saver","on")}catch(e){}})();`;

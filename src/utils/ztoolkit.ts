import {
  BasicTool,
  DialogHelper,
  makeHelperTool,
  ProgressWindowHelper,
  UITool,
} from "zotero-plugin-toolkit";
import { config } from "../../package.json";

// Keep optional toolkit features (including debug handlers) out of the XPI.
class OpenReviewToolkit extends BasicTool {
  UI = new UITool(this);
  Dialog = makeHelperTool(DialogHelper, this);
  ProgressWindow = makeHelperTool(ProgressWindowHelper, this);
}

export function createZToolkit() {
  const toolkit = new OpenReviewToolkit();
  toolkit.basicOptions.log.prefix = `[${config.addonName}]`;
  toolkit.basicOptions.log.disableConsole = __env__ === "production";
  toolkit.UI.basicOptions.ui.enableElementJSONLog = __env__ === "development";
  toolkit.UI.basicOptions.ui.enableElementDOMLog = __env__ === "development";
  toolkit.basicOptions.api.pluginID = config.addonID;
  toolkit.ProgressWindow.setIconURI(
    "default",
    `chrome://${config.addonRef}/content/icons/favicon.png`,
  );
  return toolkit;
}

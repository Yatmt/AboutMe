import type { ContextMenuConfig } from "@/types/contextMenuConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const contextMenuConfig = withUserConfig("contextMenu", {
  enable: true,
  actions: ["copySelection", "backToTop", "sharePageLink"],
})
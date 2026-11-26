import { createContext, useContext } from "react";

export const DockContext = createContext({ open: false, chatId: null, openDock: () => {}, closeDock: () => {} });
export const useChatDock = () => useContext(DockContext);

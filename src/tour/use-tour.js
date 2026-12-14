import { createContext, useContext } from "react";

// Por defecto no-op: los mensajes del chat fuera de ChatLayout simplemente no muestran la guia.
export const TourContext = createContext({ startTour: () => false, highlight: () => false, has: () => false, target: () => null, auto: () => false });
export const useTour = () => useContext(TourContext);

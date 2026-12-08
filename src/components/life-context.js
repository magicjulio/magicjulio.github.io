import { createContext } from "react";

export const LifeContext = createContext(null);

/**
 * The Game of Life engine publishes its numbers here, so only the small readout
 * re-renders on every generation and the rest of the page stays still.
 */
export function createLifeStore() {
  let snapshot = { generation: 0, population: 0, running: false };
  let engine = null;
  const listeners = new Set();

  return {
    get: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    publish(next) {
      snapshot = next;
      listeners.forEach((listener) => listener());
    },
    attach(next) {
      engine = next;
    },
    toggle() {
      engine?.toggle();
    },
  };
}

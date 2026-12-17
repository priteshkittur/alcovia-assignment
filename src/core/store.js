import { loadData } from "./dataLoader.js";

const originalData = loadData();

let currentData = structuredClone(originalData);

export function getStore() {
    return currentData;
}

export function resetStore() {
    currentData = structuredClone(originalData);
}

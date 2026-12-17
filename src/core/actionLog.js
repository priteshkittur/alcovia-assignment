import {
    appendFileSync,
    writeFileSync,
    readFileSync,
    existsSync
} from "node:fs";

import { randomUUID } from "node:crypto";

import { getCurrentISOString } from "./clock.js";

const logPath = process.env.ACTION_LOG_PATH ||
    new URL("../../actions_log.jsonl", import.meta.url);

export function readActions() {
    if (!existsSync(logPath)) {
        return [];
    }

    const content = readFileSync(logPath, "utf-8");

    if (!content.trim()) {
        return [];
    }

    return content
        .trim()
        .split("\n")
        .filter(line => line.trim())
        .map(line => JSON.parse(line));
}

export function appendAction(action) {
    const entry = {
        ...action,
        action_id: randomUUID(),
        timestamp: getCurrentISOString()
    };

    appendFileSync(
        logPath,
        `${JSON.stringify(entry)}\n`,
        "utf-8"
    );

    return entry;
}

export function clearActionLog() {
    writeFileSync(logPath, "", "utf-8");
}

import {
    appendFileSync,
    writeFileSync
} from "node:fs";

const logPath = new URL(
    "../../actions_log.jsonl",
    import.meta.url
);

export function appendAction(action) {
    const entry = JSON.stringify(action);

    appendFileSync(
        logPath,
        `${entry}\n`,
        "utf-8"
    );
}

export function clearActionLog() {
    writeFileSync(
        logPath,
        "",
        "utf-8"
    );
}

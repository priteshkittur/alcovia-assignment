import { readFileSync } from "node:fs";

const dataDirectory = new URL("../../data/", import.meta.url);

function readJSON(fileName) {
    const filePath = new URL(fileName, dataDirectory);

    try {
        const content = readFileSync(filePath, "utf-8");

        return JSON.parse(content);
    } catch (error) {
        throw new Error(
            `Unable to load ${fileName}: ${error.message}`
        );
    }
}

export function loadData() {
    return {
        students: readJSON("students.json"),
        parents: readJSON("parents.json"),
        coaches: readJSON("coaches.json"),
        roadmaps: readJSON("roadmaps.json"),
        sessions: readJSON("sessions.json"),
        progressLogs: readJSON("progress_logs.json"),
        faqs: readJSON("faqs.json"),
        meta: readJSON("meta.json")
    };
}

export function loadSampleCalls() {
    return readJSON("sample_calls.json");
}

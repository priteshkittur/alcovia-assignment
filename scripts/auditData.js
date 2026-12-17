import {
    loadData,
    loadSampleCalls
} from "../src/core/dataLoader.js";

const data = loadData();

const sampleCalls = loadSampleCalls();

function inspectDataset(name, records) {
    console.log("\n----------------------------------");
    console.log(`Dataset: ${name}`);
    console.log("----------------------------------");

    if (!Array.isArray(records)) {
        console.log("Structure: Object");

        console.log(
            JSON.stringify(records, null, 2)
        );

        return;
    }

    console.log(`Total records: ${records.length}`);

    if (records.length === 0) {
        console.log("Dataset is empty.");
        return;
    }

    const fields = new Set();

    for (const record of records) {
        if (record && typeof record === "object") {
            for (const key of Object.keys(record)) {
                fields.add(key);
            }
        }
    }

    console.log("Available fields:", [...fields]);

    console.log("\nFirst record:");

    console.log(
        JSON.stringify(records[0], null, 2)
    );

    console.log("\nMissing or empty fields:");

    let foundMissing = false;

    for (const field of fields) {
        const missingCount = records.filter((record) => {
            const value = record?.[field];

            return (
                value === undefined ||
                value === null ||
                value === ""
            );
        }).length;

        if (missingCount > 0) {
            console.log(`${field}: ${missingCount}`);
            foundMissing = true;
        }
    }

    if (!foundMissing) {
        console.log("None detected.");
    }

    if (fields.has("id")) {
        const ids = new Set();

        const duplicates = new Set();

        for (const record of records) {
            const id = record?.id;

            if (id === undefined || id === null) {
                continue;
            }

            if (ids.has(id)) {
                duplicates.add(id);
            }

            ids.add(id);
        }

        console.log(
            "Duplicate IDs:",
            [...duplicates]
        );
    }

    if (fields.has("status")) {
        const statuses = new Set(
            records.map((record) => record?.status)
        );

        console.log(
            "Available statuses:",
            [...statuses]
        );
    }
}

console.log("ALCOVIA DATA INSPECTION");

for (const [name, records] of Object.entries(data)) {
    inspectDataset(name, records);
}

console.log("\n==================================");
console.log("SAMPLE TOOL CALLS");
console.log("==================================");

console.log(
    JSON.stringify(sampleCalls, null, 2)
);

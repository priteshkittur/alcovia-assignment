import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../src/app.js";

import {
    loadSampleCalls
} from "../src/core/dataLoader.js";

const sampleCalls = loadSampleCalls();

const implementedTools = [
    "list_students",
    "get_roadmap",
    "get_progress",
    "list_sessions",
    "search_faqs"
];

describe("Alcovia sample API contracts", () => {
    for (const sample of sampleCalls) {
        if (!implementedTools.includes(sample.tool)) {
            continue;
        }

        it(
            `matches the supplied ${sample.tool} response`,
            async () => {
                const response = await request(app)
                    .post(`/tools/${sample.tool}`)
                    .send(sample.request);

                expect(response.status).toBe(200);

                expect(response.body).toEqual(
                    sample.response
                );
            }
        );
    }
});

import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../src/app.js";

describe("Tool discovery", () => {
    it("returns all eight tools", async () => {
        const response = await request(app)
            .get("/tools");

        expect(response.status).toBe(200);

        expect(response.body).toHaveLength(8);
    });

    it("provides a name, description and schema", async () => {
        const response = await request(app)
            .get("/tools");

        for (const tool of response.body) {
            expect(tool.name).toBeTruthy();

            expect(tool.description).toBeTruthy();

            expect(tool.schema.type).toBe("object");

            expect(tool.schema.properties).toBeDefined();
        }
    });

    it("does not expose internal handlers", async () => {
        const response = await request(app)
            .get("/tools");

        for (const tool of response.body) {
            expect(tool).not.toHaveProperty("handler");
        }
    });
});

describe("Request validation", () => {
    it("rejects unknown tools", async () => {
        const response = await request(app)
            .post("/tools/unknown_tool")
            .send({});

        expect(response.status).toBe(404);

        expect(response.body.ok).toBe(false);

        expect(response.body.error.code).toBe("not_found");
    });

    it("rejects missing caller ID", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                role: "parent",
                args: {}
            });

        expect(response.status).toBe(400);

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects an unsupported role", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "P007",
                role: "admin",
                args: {}
            });

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects an invalid session status", async () => {
        const response = await request(app)
            .post("/tools/list_sessions")
            .send({
                caller_id: "P007",
                role: "parent",
                args: {
                    student_id: "ST012",
                    status: "yesterday"
                }
            });

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects whitespace-only feedback", async () => {
        const response = await request(app)
            .post("/tools/log_feedback")
            .send({
                caller_id: "P007",
                role: "parent",
                args: {
                    student_id: "ST012",
                    text: "     "
                }
            });

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects unexpected arguments", async () => {
        const response = await request(app)
            .post("/tools/get_roadmap")
            .send({
                caller_id: "P007",
                role: "parent",
                args: {
                    student_id: "ST012",
                    bypass_permissions: true
                }
            });

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects invalid calendar dates", async () => {
        const response = await request(app)
            .post("/tools/get_progress")
            .send({
                caller_id: "P007",
                role: "parent",
                args: {
                    student_id: "ST012",
                    from: "2026-02-30"
                }
            });

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects malformed JSON", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .set("Content-Type", "application/json")
            .send('{"caller_id":');

        expect(response.status).toBe(400);

        expect(response.body.error.code)
            .toBe("invalid_request");
    });
});

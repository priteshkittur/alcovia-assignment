import {
    describe,
    it,
    expect
} from "vitest";

import {
    callTool
} from "./helpers/testApp.js";

import {
    loadSampleCalls
} from "../src/core/dataLoader.js";

const sampleCalls = loadSampleCalls();

describe("Alcovia sample API contracts", () => {
    for (const sample of sampleCalls) {
        it(
            `matches the supplied ${sample.tool} response`,
            async () => {
                const {
                    caller_id,
                    role,
                    args
                } = sample.request;

                const response = await callTool(
                    sample.tool,
                    caller_id,
                    role,
                    args
                );

                expect(response.status).toBe(200);

                expect(response.body.ok).toBe(true);

                const expected = structuredClone(
                    sample.response
                );

                if (sample.tool === "escalate_to_coach") {
                    const taskId =
                        response.body.data.task.task_id;

                    expect(taskId).toEqual(
                        expect.any(String)
                    );

                    expect(taskId.length).toBeGreaterThan(0);

                    expected.data.task.task_id = taskId;
                }

                if (sample.tool === "log_feedback") {
                    const feedbackId =
                        response.body.data.feedback.feedback_id;

                    expect(feedbackId).toEqual(
                        expect.any(String)
                    );

                    expect(feedbackId.length)
                        .toBeGreaterThan(0);

                    expected.data.feedback.feedback_id =
                        feedbackId;
                }

                expect(response.body).toEqual(expected);
            }
        );
    }
});

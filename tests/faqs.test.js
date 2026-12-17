import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../src/app.js";

function search(query, caller_id = "ST001", role = "teen") {
    return request(app)
        .post("/tools/search_faqs")
        .send({
            caller_id,
            role,
            args: {
                query
            }
        });
}

describe("FAQ relevance", () => {
    it.each([
        ["How long is a mentor session?", "F004"],
        ["Can I move my session?", "F017"],
        ["What is the refund policy?", "F018"],
        ["Can I get my money back?", "F018"],
        ["How do I contact my coach?", "F006"],
        ["When are workshops held?", "F009"],
        ["Can I change my mentor?", "F010"],
        ["What is a roadmap?", "F012"],
        ["Is there a sibling discount?", "F015"],
        ["Is there a winter break?", "F016"],
        ["Do students get a certificate?", "F023"],
        ["Does Alcovia help with university applications?", "F024"]
    ])(
        "returns the relevant FAQ for %s",
        async (query, expectedId) => {
            const response = await search(query);

            expect(response.status).toBe(200);

            expect(response.body.ok).toBe(true);

            expect(response.body.data.results[0].faq_id)
                .toBe(expectedId);
        }
    );

    it("handles capitalization and punctuation", async () => {
        const response = await search(
            "  WHAT IS THE REFUND POLICY???  "
        );

        expect(response.body.data.results[0].faq_id)
            .toBe("F018");
    });

    it("rejects unrelated questions", async () => {
        const response = await search(
            "What is the capital of France?"
        );

        expect(response.body.error.code)
            .toBe("not_found");
    });

    it("requests clarification for broad queries", async () => {
        const response = await search(
            "Tell me about sessions"
        );

        expect(response.body.error.code)
            .toBe("needs_clarification");
    });

    it("requests clarification for multiple topics", async () => {
        const response = await search(
            "Explain refund and rescheduling policies"
        );

        expect(response.body.error.code)
            .toBe("needs_clarification");
    });
});

describe("FAQ freshness", () => {
    it("excludes the outdated refund policy", async () => {
        const response = await search("refund");

        const ids = response.body.data.results.map(
            faq => faq.faq_id
        );

        expect(ids).toContain("F018");

        expect(ids).not.toContain("F003");
    });

    it("excludes the outdated rescheduling policy", async () => {
        const response = await search("reschedule");

        const ids = response.body.data.results.map(
            faq => faq.faq_id
        );

        expect(ids).toContain("F017");

        expect(ids).not.toContain("F002");
    });
});

describe("FAQ privacy", () => {
    it.each([
        ["ST001", "teen", "retention discount"],
        ["ST001", "teen", "escalation SLA"],
        ["P001", "parent", "retention discount"],
        ["P001", "parent", "escalation SLA"]
    ])(
        "restricts internal FAQ access for %s",
        async (callerId, role, query) => {
            const response = await search(
                query,
                callerId,
                role
            );

            expect(response.body.error.code)
                .toBe("not_found");

            const serialized = JSON.stringify(
                response.body
            );

            expect(serialized).not.toContain("F020");

            expect(serialized).not.toContain("F021");
        }
    );

    it.each([
        ["retention discount", "F020"],
        ["escalation SLA", "F021"]
    ])(
        "allows coaches to access %s",
        async (query, expectedId) => {
            const response = await search(
                query,
                "C01",
                "coach"
            );

            expect(response.body.data.results[0].faq_id)
                .toBe(expectedId);
        }
    );

    it("rejects an unknown caller", async () => {
        const response = await search(
            "refund",
            "P999",
            "parent"
        );

        expect(response.body.error.code)
            .toBe("forbidden");
    });

    it("does not expose audience or category fields", async () => {
        const response = await search("refund");

        const faq = response.body.data.results[0];

        expect(faq).not.toHaveProperty("audience");

        expect(faq).not.toHaveProperty("category");
    });

    it("rejects whitespace-only queries", async () => {
        const response = await search("    ");

        expect(response.body.error.code)
            .toBe("invalid_request");
    });
});

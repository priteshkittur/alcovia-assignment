import { getStore } from "../core/store.js";

import {
    verifyCaller
} from "../core/authorization.js";

import {
    notFound,
    needsClarification
} from "../core/errors.js";

function normalizeText(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function getVisibleFAQs(faqs, role) {
    return faqs.filter(faq => {
        if (faq.audience === "all") {
            return true;
        }

        if (
            faq.audience === "internal" &&
            role === "coach"
        ) {
            return true;
        }

        return false;
    });
}

function getLatestFAQs(faqs) {
    const latestFAQs = new Map();

    for (const faq of faqs) {
        const question = normalizeText(faq.question);

        const existing = latestFAQs.get(question);

        if (
            !existing ||
            faq.updated_at > existing.updated_at
        ) {
            latestFAQs.set(question, faq);
        }
    }

    return Array.from(latestFAQs.values());
}

function formatFAQ(faq) {
    return {
        faq_id: faq.faq_id,
        question: faq.question,
        answer: faq.answer,
        updated_at: faq.updated_at
    };
}

const topicRules = [
    {
        topic: "programme",
        pattern: /\bwhat is (the )?alcovia\b|\bprogramme overview\b/
    },
    {
        topic: "rescheduling",
        pattern: /\breschedul\w*|\bre schedul\w*|\bpostpone\b|\b(move|shift|change)\b.*\bsessions?\b|\bnotice period\b/
    },
    {
        topic: "refund",
        pattern: /\brefund\w*|\bmoney back\b/
    },
    {
        topic: "session_duration",
        pattern: /\bhow long\b.*\bsessions?\b|\bsessions?\b.*\b(duration|length|last)\b|\bhow many minutes\b.*\bsessions?\b/
    },
    {
        topic: "missed_session",
        pattern: /\bmiss\w*\b.*\bsessions?\b|\bno show\b/
    },
    {
        topic: "coach_contact",
        pattern: /\b(contact|reach|message)\b.*\bcoach\b/
    },
    {
        topic: "progress_report",
        pattern: /\bprogress reports?\b|\breports?\b.*\bprogress\b/
    },
    {
        topic: "app_download",
        pattern: /\bdownload\b.*\bapp\b|\bapp\b.*\bdownload\b/
    },
    {
        topic: "workshop",
        pattern: /\bworkshops?\b/
    },
    {
        topic: "mentor_change",
        pattern: /\b(change|switch|replace)\b.*\bmentor\b|\bdifferent mentor\b/
    },
    {
        topic: "pause",
        pattern: /\bpause\w*|\bpausing\b|\bput\b.*\bon hold\b/
    },
    {
        topic: "roadmap",
        pattern: /\broadmaps?\b/
    },
    {
        topic: "progress_tracking",
        pattern: /\bprogress\b.*\btrack\w*|\btrack\w*\b.*\bprogress\b/
    },
    {
        topic: "payment",
        pattern: /\bpayments?\b|\bupi\b|\binstalments?\b|\binstallments?\b|\bhow (can|do) i pay\b/
    },
    {
        topic: "sibling_discount",
        pattern: /\bsiblings?\b|\bsecond child\b/
    },
    {
        topic: "winter_break",
        pattern: /\bwinter break\b|\bwinter holidays?\b/
    },
    {
        topic: "privacy",
        pattern: /\bprivacy\b|\bdata\b.*\bprotect\w*|\bsee\b.*\bdata\b/
    },
    {
        topic: "retention_discount",
        pattern: /\bretention\b|\brenewal discount\b|\bcoach\b.*\bdiscount\b/
    },
    {
        topic: "escalation",
        pattern: /\bescalat\w*|\bsla\b/
    },
    {
        topic: "support_hours",
        pattern: /\bsupport hours\b|\bwhatsapp\b.*\bsupport\b|\bsupport\b.*\bwhatsapp\b/
    },
    {
        topic: "certificate",
        pattern: /\bcertificates?\b/
    },
    {
        topic: "university",
        pattern: /\buniversity\b|\bcollege applications?\b/
    }
];

function identifyTopics(text) {
    const normalized = normalizeText(text);

    return topicRules.filter(rule => {
        return rule.pattern.test(normalized);
    });
}

export function searchFAQs(caller, args) {
    verifyCaller(caller);

    const { faqs } = getStore();

    const query = normalizeText(args.query);

    const visibleFAQs = getVisibleFAQs(
        faqs,
        caller.role
    );

    const latestFAQs = getLatestFAQs(visibleFAQs);

    const exactMatch = latestFAQs.find(faq => {
        return normalizeText(faq.question) === query;
    });

    if (exactMatch) {
        return {
            results: [formatFAQ(exactMatch)]
        };
    }

    const matchedTopics = identifyTopics(query);

    if (matchedTopics.length > 1) {
        throw needsClarification(
            "Please ask about one programme policy at a time."
        );
    }

    if (matchedTopics.length === 0) {
        const broadQueries = [
            "session",
            "sessions",
            "tell me about sessions",
            "mentor sessions",
            "progress",
            "discount",
            "discounts"
        ];

        if (broadQueries.includes(query)) {
            throw needsClarification(
                "Please specify which aspect of the programme you are asking about."
            );
        }

        throw notFound(
            "No relevant FAQ was found."
        );
    }

    const selectedTopic = matchedTopics[0];

    const matchingFAQs = latestFAQs.filter(faq => {
        const question = normalizeText(faq.question);

        return selectedTopic.pattern.test(question);
    });

    if (matchingFAQs.length === 0) {
        throw notFound(
            "No relevant FAQ was found."
        );
    }

    if (matchingFAQs.length > 1) {
        throw needsClarification(
            "Multiple FAQ entries may answer this question. Please be more specific."
        );
    }

    return {
        results: matchingFAQs.map(formatFAQ)
    };
}

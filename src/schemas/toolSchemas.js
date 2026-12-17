const nonEmptyString = {
    type: "string",
    minLength: 1,
    pattern: "\\S"
};

const studentId = {
    ...nonEmptyString,
    description: "The exact ID of an accessible student."
};

function objectSchema(properties, required = []) {
    return {
        type: "object",
        properties,
        required,
        additionalProperties: false
    };
}

export const requestSchema = objectSchema(
    {
        caller_id: nonEmptyString,

        role: {
            type: "string",
            enum: ["teen", "parent", "coach"]
        },

        args: {
            type: "object"
        }
    },
    ["caller_id", "role", "args"]
);

export const toolSchemas = {
    list_students: objectSchema({
        name: {
            ...nonEmptyString,
            description: "Optional student name to filter by."
        }
    }),

    get_roadmap: objectSchema(
        {
            student_id: studentId
        },
        ["student_id"]
    ),

    list_sessions: objectSchema(
        {
            student_id: studentId,

            status: {
                type: "string",
                enum: ["upcoming", "past"],
                description: "Omit to retrieve all sessions."
            }
        },
        ["student_id"]
    ),

    get_progress: objectSchema(
        {
            student_id: studentId,

            from: {
                type: "string",
                format: "date",
                description: "Inclusive start date in YYYY-MM-DD format."
            },

            to: {
                type: "string",
                format: "date",
                description: "Inclusive end date in YYYY-MM-DD format."
            }
        },
        ["student_id"]
    ),

    search_faqs: objectSchema(
        {
            query: {
                ...nonEmptyString,
                description: "The program-related question."
            }
        },
        ["query"]
    ),

    reschedule_session: objectSchema(
        {
            session_id: {
                ...nonEmptyString,
                description: "Exact ID of the session to move."
            },

            new_datetime: {
                type: "string",
                format: "date-time",
                description: "The requested new datetime with timezone."
            }
        },
        ["session_id", "new_datetime"]
    ),

    escalate_to_coach: objectSchema(
        {
            student_id: studentId,

            reason: {
                ...nonEmptyString,
                description: "Reason for escalation."
            },

            summary: {
                ...nonEmptyString,
                description: "A concise summary for the assigned coach."
            }
        },
        ["student_id", "reason", "summary"]
    ),

    log_feedback: objectSchema(
        {
            student_id: studentId,

            text: {
                ...nonEmptyString,
                description: "The feedback or complaint to record."
            }
        },
        ["student_id", "text"]
    )
};

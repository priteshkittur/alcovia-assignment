import { getStore } from "./store.js";

import { readActions } from "./actionLog.js";

export function recoverState() {
    const actions = readActions();

    const { sessions } = getStore();

    for (const action of actions) {
        if (action.tool !== "reschedule_session") {
            continue;
        }

        const session = sessions.find(
            session =>
                session.session_id === action.session_id
        );

        if (!session) {
            throw new Error(
                `Cannot recover session ${action.session_id}`
            );
        }

        if (
            !Number.isFinite(
                Date.parse(action.new_datetime)
            )
        ) {
            throw new Error(
                `Invalid recovery datetime for ${action.session_id}`
            );
        }

        session.start = action.new_datetime;
    }

    return actions.length;
}

import { getStore } from "./store.js";

import { forbidden } from "./errors.js";

export function verifyCaller(caller) {
    const {
        students,
        parents,
        coaches
    } = getStore();

    const {
        caller_id,
        role
    } = caller;

    let identity;

    switch (role) {
        case "teen":
            identity = students.find(
                student => student.student_id === caller_id
            );
            break;

        case "parent":
            identity = parents.find(
                parent => parent.parent_id === caller_id
            );
            break;

        case "coach":
            identity = coaches.find(
                coach => coach.coach_id === caller_id
            );
            break;

        default:
            throw forbidden("Unsupported caller role.");
    }

    if (!identity) {
        throw forbidden(
            "Caller identity could not be verified."
        );
    }

    return identity;
}

export function getAccessibleStudents(caller) {
    const { students } = getStore();

    const identity = verifyCaller(caller);

    switch (caller.role) {
        case "teen":
            return students.filter(
                student =>
                    student.student_id === caller.caller_id
            );

        case "parent":
            return students.filter(student => {
                const parentHasStudent =
                    identity.student_ids.includes(
                        student.student_id
                    );

                const studentHasParent =
                    student.parent_ids.includes(
                        caller.caller_id
                    );

                return parentHasStudent && studentHasParent;
            });

        case "coach":
            return students.filter(student => {
                const coachHasStudent =
                    identity.student_ids.includes(
                        student.student_id
                    );

                const studentHasCoach =
                    student.coach_id === caller.caller_id;

                return coachHasStudent && studentHasCoach;
            });

        default:
            throw forbidden();
    }
}

export function authorizeStudentAccess(caller, studentId) {
    const accessibleStudents = getAccessibleStudents(caller);

    const student = accessibleStudents.find(
        student => student.student_id === studentId
    );

    if (!student) {
        throw forbidden(
            "You do not have access to this student."
        );
    }

    return student;
}

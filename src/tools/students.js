import {
    getAccessibleStudents
} from "../core/authorization.js";

function normalizeName(name) {
    return name
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}

function formatStudent(student) {
    return {
        student_id: student.student_id,
        name: student.name.trim(),
        grade: student.grade,
        coach_id: student.coach_id,
        status: student.status
    };
}

export function listStudents(caller, args) {
    const accessibleStudents = getAccessibleStudents(caller);

    const searchName = args.name
        ? normalizeName(args.name)
        : "";

    const filteredStudents = accessibleStudents.filter(
        student => {
            const studentName = normalizeName(student.name);

            return studentName.includes(searchName);
        }
    );

    return {
        students: filteredStudents.map(formatStudent)
    };
}

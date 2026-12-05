import type { MySchool } from "@/@types";
import { request } from ".";

// O'quv markaz (API-app.md 2.10, token kerak). Markazda bo'lmasa null.
// NestJS null'ni bo'sh javob ("") qilib yuboradi — obyekt bo'lmasa null deb olinadi
export const getMySchool = () =>
  request
    .get<MySchool | "" | null>("/landing/me/school")
    .then((r) => (r.data && typeof r.data === "object" && r.data.school ? r.data : null));

// Guruh kodi (katta-kichik harf farqsiz). Xatolar: INVALID_JOIN_CODE, SCHOOL_DISABLED, GROUP_CLOSED,
// NO_FREE_SEATS, STUDENT_IN_OTHER_SCHOOL, STUDENT_ALREADY_IN_SCHOOL
export const joinSchool = (code: string) =>
  request.post<MySchool>("/landing/me/school/join", { code }).then((r) => r.data);

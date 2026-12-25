import { ApiClient } from "@repo/frontend/utils/api-client";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!apiBaseUrl) {
  throw new Error(
    "NEXT_PUBLIC_API_BASE_URL is not set — add it to the app's .env.",
  );
}

const uploadsBaseUrl = process.env.NEXT_PUBLIC_UPLOADS_API_URL;

if (!uploadsBaseUrl) {
  throw new Error(
    "NEXT_PUBLIC_UPLOADS_API_URL is not set — add it to the app's .env.",
  );
}

// Same-origin route handlers
export const postSessionLoginEndpoint = () => "/api/auth/login";
export const postSessionModeratorLoginEndpoint = () =>
  "/api/auth/moderators/login";
export const postSessionResetPasswordEndpoint = () =>
  "/api/auth/reset-password";
export const postSessionChangePasswordEndpoint = () =>
  "/api/auth/change-password";
export const postSessionRefreshEndpoint = () => "/api/auth/refresh";
export const postSessionLogoutEndpoint = () => "/api/auth/logout";

ApiClient.configure({
  refreshUrl: postSessionRefreshEndpoint(),
  logoutUrl: postSessionLogoutEndpoint(),
});

// Auth
export const postLoginEndpoint = () => `${apiBaseUrl}/auth/login`;
export const postModeratorLoginEndpoint = () =>
  `${apiBaseUrl}/auth/moderators/login`;
export const postRegisterEndpoint = () => `${apiBaseUrl}/auth/register`;
export const postRegisterAcademyEndpoint = () =>
  `${apiBaseUrl}/auth/register/academy`;
export const postRegisterInvitationEndpoint = () =>
  `${apiBaseUrl}/auth/register/invitation`;
export const postCheckEmailEndpoint = () => `${apiBaseUrl}/auth/check-email`;
export const postLogoutEndpoint = () => `${apiBaseUrl}/auth/logout`;
export const postRefreshEndpoint = () => `${apiBaseUrl}/auth/refresh`;
export const postForgotPasswordEndpoint = () =>
  `${apiBaseUrl}/auth/forgot-password`;
export const postResetPasswordEndpoint = () =>
  `${apiBaseUrl}/auth/reset-password`;
export const postChangePasswordEndpoint = () =>
  `${apiBaseUrl}/auth/change-password`;
export const postConfirmEmailEndpoint = () =>
  `${apiBaseUrl}/auth/confirm-email`;
export const postResendConfirmationEndpoint = () =>
  `${apiBaseUrl}/auth/resend-confirmation`;

// Academies
export const getAcademiesListEndpoint = () => `${apiBaseUrl}/academies`;
export const postCreateAcademyEndpoint = () => `${apiBaseUrl}/academies`;
export const getAcademyByIdEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}`;
export const patchAcademyByIdEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}`;
export const getAcademyMembersEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}/members`;
export const deleteAcademyMemberEndpoint = (
  academyId: string,
  userId: string,
) => `${apiBaseUrl}/academies/${academyId}/members/${userId}`;
export const deleteMyAcademyMembershipEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}/members/me`;
export const getAcademyInvitationsEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}/invitations`;
export const postSendAcademyInvitationEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}/invitations`;
export const postResendAcademyInvitationEndpoint = (
  academyId: string,
  invitationId: string,
) => `${apiBaseUrl}/academies/${academyId}/invitations/${invitationId}/resend`;
export const deleteAcademyInvitationEndpoint = (
  academyId: string,
  invitationId: string,
) => `${apiBaseUrl}/academies/${academyId}/invitations/${invitationId}`;

// Invitations
export const postLookupInvitationEndpoint = () =>
  `${apiBaseUrl}/invitations/lookup`;
export const postAcceptInvitationEndpoint = () =>
  `${apiBaseUrl}/invitations/accept`;
export const postDeclineInvitationEndpoint = () =>
  `${apiBaseUrl}/invitations/decline`;

// Users
export const getUsersListEndpoint = () => `${apiBaseUrl}/users`;
export const postCreateUserEndpoint = () => `${apiBaseUrl}/users`;
export const getMyProfileEndpoint = () => `${apiBaseUrl}/users/me`;
export const patchMyProfileEndpoint = () => `${apiBaseUrl}/users/me`;
export const getUserByIdEndpoint = (userId: string) =>
  `${apiBaseUrl}/users/${userId}`;
export const patchUserByIdEndpoint = (userId: string) =>
  `${apiBaseUrl}/users/${userId}`;
export const deleteUserByIdEndpoint = (userId: string) =>
  `${apiBaseUrl}/users/${userId}`;
export const putUserGroupEndpoint = (userId: string) =>
  `${apiBaseUrl}/users/${userId}/group`;

// Groups
export const getGroupsListEndpoint = () => `${apiBaseUrl}/groups`;
export const postCreateGroupEndpoint = () => `${apiBaseUrl}/groups`;
export const getGroupPermissionsEndpoint = () =>
  `${apiBaseUrl}/groups/permissions`;
export const getGroupByIdEndpoint = (groupId: string) =>
  `${apiBaseUrl}/groups/${groupId}`;
export const patchGroupByIdEndpoint = (groupId: string) =>
  `${apiBaseUrl}/groups/${groupId}`;
export const deleteGroupByIdEndpoint = (groupId: string) =>
  `${apiBaseUrl}/groups/${groupId}`;

// Storage, in the upload service
export const postUploadImagesEndpoint = () => `${uploadsBaseUrl}/storage`;
export const postUploadAvatarEndpoint = () =>
  `${uploadsBaseUrl}/storage/avatar`;
export const postStartUploadEndpoint = () =>
  `${uploadsBaseUrl}/storage/uploads`;
export const getUploadByIdEndpoint = (id: string) =>
  `${uploadsBaseUrl}/storage/uploads/${id}`;
export const postUploadPartUrlsEndpoint = (id: string) =>
  `${uploadsBaseUrl}/storage/uploads/${id}/part-urls`;
export const postUploadPartsEndpoint = (id: string) =>
  `${uploadsBaseUrl}/storage/uploads/${id}/parts`;
export const postCompleteUploadEndpoint = (id: string) =>
  `${uploadsBaseUrl}/storage/uploads/${id}/complete`;
export const deleteUploadByIdEndpoint = (id: string) =>
  `${uploadsBaseUrl}/storage/uploads/${id}`;

// Courses
export const postCreateCourseEndpoint = () => `${apiBaseUrl}/courses`;
export const getCoursesListEndpoint = () => `${apiBaseUrl}/courses`;
export const getMyCoursesEndpoint = () => `${apiBaseUrl}/courses/mine`;
export const getAcademyCoursesEndpoint = (academyId: string) =>
  `${apiBaseUrl}/academies/${academyId}/courses`;
export const getCourseByIdEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}`;
export const patchCourseByIdEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}`;
export const deleteCourseByIdEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}`;
export const putCoursePriceEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/price`;
export const getCourseIntroVideoEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/intro-video`;
export const postCreateModuleEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/modules`;
export const putCourseOutlineEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/outline`;
export const patchModuleByIdEndpoint = (moduleId: string) =>
  `${apiBaseUrl}/modules/${moduleId}`;
export const deleteModuleByIdEndpoint = (moduleId: string) =>
  `${apiBaseUrl}/modules/${moduleId}`;
export const postCreateLectureEndpoint = (moduleId: string) =>
  `${apiBaseUrl}/modules/${moduleId}/lectures`;
export const getLectureByIdEndpoint = (lectureId: string) =>
  `${apiBaseUrl}/lectures/${lectureId}`;
export const patchLectureByIdEndpoint = (lectureId: string) =>
  `${apiBaseUrl}/lectures/${lectureId}`;
export const deleteLectureByIdEndpoint = (lectureId: string) =>
  `${apiBaseUrl}/lectures/${lectureId}`;
export const getLectureVideoEndpoint = (lectureId: string) =>
  `${apiBaseUrl}/lectures/${lectureId}/video`;

// Publishing
export const postPublishCourseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/publish`;
export const deletePublishCourseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/publish`;
export const postCloseCourseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/close`;

// Catalogue (public)
export const getCatalogueCoursesEndpoint = () =>
  `${apiBaseUrl}/catalogue/courses`;
export const getCatalogueCourseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/catalogue/courses/${courseId}`;
export const getCatalogueTeachersEndpoint = () =>
  `${apiBaseUrl}/catalogue/teachers`;
export const getCatalogueTeacherEndpoint = (teacherId: string) =>
  `${apiBaseUrl}/catalogue/teachers/${teacherId}`;
export const getCatalogueAcademiesEndpoint = () =>
  `${apiBaseUrl}/catalogue/academies`;
export const getCatalogueAcademyEndpoint = (academyId: string) =>
  `${apiBaseUrl}/catalogue/academies/${academyId}`;

// Purchases and refunds (admin)
export const getStaffPurchasesEndpoint = () => `${apiBaseUrl}/purchases`;
export const getStaffPurchaseEndpoint = (purchaseId: string) =>
  `${apiBaseUrl}/purchases/${purchaseId}`;
export const getRefundRequestsEndpoint = () => `${apiBaseUrl}/refund-requests`;
export const getRefundRequestEndpoint = (requestId: string) =>
  `${apiBaseUrl}/refund-requests/${requestId}`;
export const postApproveRefundEndpoint = (requestId: string) =>
  `${apiBaseUrl}/refund-requests/${requestId}/approve`;
export const postRejectRefundEndpoint = (requestId: string) =>
  `${apiBaseUrl}/refund-requests/${requestId}/reject`;

// Platform fees and profit shares
export const getPlatformFeesEndpoint = () => `${apiBaseUrl}/platform-fees`;
export const patchPlatformFeesEndpoint = () => `${apiBaseUrl}/platform-fees`;
export const putProfitShareEndpoint = (academyId: string, userId: string) =>
  `${apiBaseUrl}/academies/${academyId}/members/${userId}/profit-share`;

// Purchases
export const postCoursePurchaseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/purchase`;
export const getPendingPurchaseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/purchase`;
export const getMyPurchasesEndpoint = () => `${apiBaseUrl}/my-purchases`;
export const getMyPurchaseEndpoint = (purchaseId: string) =>
  `${apiBaseUrl}/my-purchases/${purchaseId}`;
export const postCompletePurchaseEndpoint = (purchaseId: string) =>
  `${apiBaseUrl}/my-purchases/${purchaseId}/complete`;
export const postRefundRequestEndpoint = (purchaseId: string) =>
  `${apiBaseUrl}/my-purchases/${purchaseId}/refund-requests`;

// Saved and owned courses, progress
export const getCourseViewerEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/viewer`;
export const getSavedCoursesEndpoint = () => `${apiBaseUrl}/saved-courses`;
export const getSavedCourseIdsEndpoint = () =>
  `${apiBaseUrl}/saved-courses/ids`;
export const putSavedCourseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/saved-courses/${courseId}`;
export const deleteSavedCourseEndpoint = (courseId: string) =>
  `${apiBaseUrl}/saved-courses/${courseId}`;
export const getOwnedCoursesEndpoint = () => `${apiBaseUrl}/my-courses`;
export const getCourseProgressEndpoint = (courseId: string) =>
  `${apiBaseUrl}/courses/${courseId}/progress`;
export const putLectureCompletionEndpoint = (lectureId: string) =>
  `${apiBaseUrl}/lectures/${lectureId}/completion`;
export const deleteLectureCompletionEndpoint = (lectureId: string) =>
  `${apiBaseUrl}/lectures/${lectureId}/completion`;

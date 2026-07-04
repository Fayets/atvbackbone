import { resolveMemberPhoto } from './memberPhotos'

const EMPTY_WEEKS = [false, false, false, false]
const EMPTY_WEEK_PDFS = [null, null, null, null]

/** Base del integrante para el dashboard; `weeks` se completa en useDashboardMembers. */
export function enrichMemberForDashboard(apiMember) {
  return {
    ...apiMember,
    photo: resolveMemberPhoto(apiMember),
    doc: Boolean(apiMember.has_role_document),
    weeks: [...EMPTY_WEEKS],
    weekPdfs: [...EMPTY_WEEK_PDFS],
    dailys: 0,
  }
}

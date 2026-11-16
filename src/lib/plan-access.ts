export function assertPlanAccess(isAdmin: boolean | null | undefined) {
  if (isAdmin !== true) throw new Error("This plan is reserved for Castle Keeper administrators.");
}
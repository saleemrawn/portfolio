export type ProjectStatus = 'live' | 'archived'

/** A project only counts as live when there is a deployed URL to visit. */
export function projectStatus(project: { isActive?: boolean, url?: string }): ProjectStatus | undefined {
  if (project.isActive === false)
    return 'archived'
  return project.url
    ? 'live'
    : undefined
}

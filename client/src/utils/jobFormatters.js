export function getCompanyInitials(companyName = '') {
  const words = companyName.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'HC'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

export function getJobTypeBadgeClasses(jobType) {
  if (jobType === 'Internship') {
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  }
  if (jobType === 'Part-time') {
    return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  }
  return 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
}

export function getApplicationStatusBadgeClasses(status) {
  if (status === 'Selected') {
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  }
  if (status === 'Shortlisted') {
    return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  }
  if (status === 'Reviewed') {
    return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
  }
  if (status === 'Rejected') {
    return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
  }
  return 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
}

export function formatDisplayDate(dateInput) {
  if (!dateInput) return 'Not specified'
  const date = new Date(dateInput)
  if (Number.isNaN(date.getTime())) return 'Not specified'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function toDateInputValue(dateInput) {
  if (!dateInput) return ''
  const date = new Date(dateInput)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function isDeadlineExpired(dateInput) {
  if (!dateInput) return false
  const deadline = new Date(dateInput)
  if (Number.isNaN(deadline.getTime())) return false

  const now = new Date()
  const todayUtcStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const deadlineUtcStart = Date.UTC(
    deadline.getUTCFullYear(),
    deadline.getUTCMonth(),
    deadline.getUTCDate(),
  )
  return deadlineUtcStart < todayUtcStart
}

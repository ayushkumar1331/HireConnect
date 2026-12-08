import { EXPERIENCE_LEVELS, JOB_TYPES } from '../services/jobService'

export function parseSkillsInput(skillsText) {
  if (Array.isArray(skillsText)) {
    return skillsText.map((s) => s.trim()).filter(Boolean)
  }
  return String(skillsText || '')
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean)
}

export function validateJobForm(formData, { isEditing = false } = {}) {
  const errors = {}

  const title = formData.title?.trim() || ''
  if (!title) errors.title = 'Job title is required.'
  else if (title.length < 3) errors.title = 'Job title must be at least 3 characters.'

  const company = formData.company?.trim() || ''
  if (!company) errors.company = 'Company name is required.'
  else if (company.length < 2) errors.company = 'Company name must be at least 2 characters.'

  const location = formData.location?.trim() || ''
  if (!location) errors.location = 'Location is required.'
  else if (location.length < 2) errors.location = 'Location must be at least 2 characters.'

  if (!JOB_TYPES.includes(formData.jobType)) {
    errors.jobType = 'Please select a valid job type.'
  }

  if (!EXPERIENCE_LEVELS.includes(formData.experienceLevel)) {
    errors.experienceLevel = 'Please select a valid experience level.'
  }

  const salaryRange = formData.salaryRange?.trim() || ''
  if (!salaryRange) errors.salaryRange = 'Salary or stipend range is required.'
  else if (salaryRange.length < 2) {
    errors.salaryRange = 'Salary or stipend range must be at least 2 characters.'
  }

  const skills = parseSkillsInput(formData.requiredSkills)
  if (skills.length === 0) {
    errors.requiredSkills = 'Enter at least one required skill (comma-separated).'
  } else if (skills.length > 20) {
    errors.requiredSkills = 'Maximum 20 skills are allowed.'
  }

  if (!formData.applicationDeadline) {
    errors.applicationDeadline = 'Application deadline is required.'
  } else if (!isEditing) {
    const deadlineDate = new Date(formData.applicationDeadline)
    const now = new Date()
    const todayUtcStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    const targetUtcStart = Date.UTC(
      deadlineDate.getUTCFullYear(),
      deadlineDate.getUTCMonth(),
      deadlineDate.getUTCDate(),
    )
    if (Number.isNaN(deadlineDate.getTime())) {
      errors.applicationDeadline = 'Please enter a valid date.'
    } else if (targetUtcStart < todayUtcStart) {
      errors.applicationDeadline = 'Application deadline cannot be in the past.'
    }
  }

  const description = formData.description?.trim() || ''
  if (!description) {
    errors.description = 'Job description is required.'
  } else if (description.length < 20) {
    errors.description = 'Job description must be at least 20 characters.'
  }

  return errors
}

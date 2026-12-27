import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it, mock } from 'node:test'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import app from '../src/app.js'
import { createRateLimiter } from '../src/middlewares/securityMiddleware.js'
import Application from '../src/models/Application.js'
import Job from '../src/models/Job.js'
import Notification from '../src/models/Notification.js'
import User from '../src/models/User.js'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test_only_jwt_secret_for_automated_suite_32chars'
process.env.JWT_EXPIRES_IN = '7d'

let server
let baseUrl

// In-memory store backing mocked Mongoose persistence while still running
// real Mongoose schema validation, bcrypt hashing, JWT signing, and Express routes.
const usersStore = []
const jobsStore = []
const applicationsStore = []
const notificationsStore = []

function hydrateUserDoc(doc) {
  doc.save = async function () {
    await doc.validate()
    doc.updatedAt = new Date()
    const idx = usersStore.findIndex((u) => u._id.toString() === doc._id.toString())
    if (idx !== -1) {
      usersStore[idx] = doc
    }
    return doc
  }
  return doc
}

function hydrateJobDoc(doc) {
  doc.populate = async function () {
    const owner = usersStore.find((u) => u._id.toString() === doc.recruiter.toString())
    if (owner) {
      doc.recruiter = {
        _id: owner._id,
        fullName: owner.fullName,
      }
    }
    return doc
  }
  doc.save = async function () {
    await doc.validate()
    doc.updatedAt = new Date()
    const idx = jobsStore.findIndex((j) => j._id.toString() === doc._id.toString())
    if (idx !== -1) {
      jobsStore[idx] = doc
    }
    return doc
  }
  doc.deleteOne = async function () {
    const idx = jobsStore.findIndex((j) => j._id.toString() === doc._id.toString())
    if (idx !== -1) {
      jobsStore.splice(idx, 1)
    }
  }
  return doc
}

function getRefId(value) {
  if (!value) return ''
  return value._id ? value._id.toString() : value.toString()
}

function populateApplicationFields(doc, specs) {
  const list = Array.isArray(specs) ? specs : [{ path: specs }]
  for (const spec of list) {
    const path = typeof spec === 'string' ? spec : spec.path
    if (path === 'student' && doc.student) {
      const studentId = doc.student._id ? doc.student._id.toString() : doc.student.toString()
      const student = usersStore.find((u) => u._id.toString() === studentId)
      if (student) {
        Object.defineProperty(doc, 'student', {
          value: {
            _id: student._id,
            fullName: student.fullName,
            email: student.email,
            role: student.role,
          },
          writable: true,
          enumerable: true,
          configurable: true,
        })
      }
    }
    if (path === 'job' && doc.job) {
      const jobId = doc.job._id ? doc.job._id.toString() : doc.job.toString()
      const job = jobsStore.find((j) => j._id.toString() === jobId)
      Object.defineProperty(doc, 'job', {
        value: job
          ? {
              _id: job._id,
              title: job.title,
              company: job.company,
              location: job.location,
              jobType: job.jobType,
              salaryRange: job.salaryRange,
              experienceLevel: job.experienceLevel,
              applicationDeadline: job.applicationDeadline,
              createdAt: job.createdAt,
            }
          : null,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
}

function hydrateApplicationDoc(doc) {
  doc.populate = async function (specs) {
    populateApplicationFields(doc, specs)
    return doc
  }
  doc.save = async function () {
    await doc.validate()
    doc.updatedAt = new Date()
    const idx = applicationsStore.findIndex((a) => a._id.toString() === doc._id.toString())
    if (idx !== -1) {
      applicationsStore[idx] = doc
    }
    return doc
  }
  return doc
}

function extractCookieHeader(response) {
  const setCookie = response.headers.get('set-cookie')
  if (!setCookie) return ''
  return setCookie.split(';')[0]
}

async function requestJson(path, { method = 'GET', body, cookie, authHeader } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (cookie) headers.Cookie = cookie
  if (authHeader) headers.Authorization = authHeader

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  return { status: res.status, data, cookie: extractCookieHeader(res) }
}

describe('HireConnect Auth & Job API Integration Tests (Mocked DB Layer)', () => {
  before(async () => {
    mock.method(User, 'findOne', (query) => {
      const found = usersStore.find((u) => u.email === query.email) || null
      return {
        select: async () => found,
        then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
      }
    })

    mock.method(User, 'findById', async (id) => {
      return usersStore.find((u) => u._id.toString() === id.toString()) || null
    })

    mock.method(User, 'countDocuments', async (filter = {}) => {
      return usersStore.filter((u) => (!filter.role ? true : u.role === filter.role)).length
    })

    mock.method(User, 'find', (filter = {}) => {
      let results = usersStore.filter((u) => (!filter.role ? true : u.role === filter.role))
      const chain = {
        sort() {
          results = [...results].sort((a, b) => b.createdAt - a.createdAt)
          return chain
        },
        limit(n) {
          results = results.slice(0, n)
          return chain
        },
        then(resolve, reject) {
          return Promise.resolve(results).then(resolve, reject)
        },
      }
      return chain
    })

    mock.method(User, 'create', async (payload) => {
      const doc = new User(payload)
      await doc.validate()

      // Trigger real Mongoose pre('save') bcrypt hashing middleware via manual hash
      // or invoke pre-save hooks directly on the schema.
      const bcrypt = await import('bcryptjs')
      doc.password = await bcrypt.default.hash(doc.password, 10)
      doc.createdAt = new Date()
      doc.updatedAt = new Date()
      usersStore.push(hydrateUserDoc(doc))
      return doc
    })

    mock.method(Job, 'create', async (payload) => {
      const doc = new Job(payload)
      await doc.validate()
      doc.createdAt = new Date()
      doc.updatedAt = new Date()
      hydrateJobDoc(doc)
      jobsStore.push(doc)
      return doc
    })

    mock.method(Job, 'countDocuments', async (filter = {}) => {
      return filterJobs(filter).length
    })

    mock.method(Job, 'find', (filter = {}) => {
      let results = [...filterJobs(filter)]
      const chain = {
        populate() {
          results = results.map((j) => {
            const clone = new Job(j.toObject())
            clone._id = j._id
            clone.createdAt = j.createdAt
            clone.updatedAt = j.updatedAt
            const owner = usersStore.find((u) => u._id.toString() === j.recruiter.toString())
            if (owner) {
              clone.recruiter = { _id: owner._id, fullName: owner.fullName, email: owner.email }
            }
            return clone
          })
          return chain
        },
        sort() {
          results.sort((a, b) => b.createdAt - a.createdAt)
          return chain
        },
        skip(n) {
          results = results.slice(n)
          return chain
        },
        limit(n) {
          results = results.slice(0, n)
          return chain
        },
        then(resolve, reject) {
          return Promise.resolve(results).then(resolve, reject)
        },
      }
      return chain
    })

    mock.method(Job, 'findById', (id) => {
      const found = jobsStore.find((j) => j._id.toString() === id.toString()) || null
      const doc = found ? hydrateJobDoc(new Job(found.toObject())) : null
      if (doc && found) {
        doc._id = found._id
        doc.createdAt = found.createdAt
        doc.updatedAt = found.updatedAt
      }
      return {
        async populate() {
          if (!doc) return null
          return doc.populate()
        },
        then(resolve, reject) {
          return Promise.resolve(doc).then(resolve, reject)
        },
      }
    })

    mock.method(Application, 'findOne', async (filter = {}) => {
      const found = applicationsStore.find((appItem) => {
        if (filter.student && getRefId(appItem.student) !== getRefId(filter.student)) {
          return false
        }
        if (filter.job && getRefId(appItem.job) !== getRefId(filter.job)) {
          return false
        }
        return true
      })
      return found || null
    })

    mock.method(Application, 'create', async (payload) => {
      const duplicate = applicationsStore.find(
        (appItem) =>
          getRefId(appItem.student) === getRefId(payload.student) &&
          getRefId(appItem.job) === getRefId(payload.job),
      )
      if (duplicate) {
        const dupError = new Error('Duplicate key')
        dupError.code = 11000
        throw dupError
      }

      const doc = new Application(payload)
      await doc.validate()
      doc.createdAt = new Date()
      doc.updatedAt = new Date()
      hydrateApplicationDoc(doc)
      applicationsStore.push(doc)
      return doc
    })

    mock.method(Application, 'countDocuments', async (filter = {}) => {
      return filterApplications(filter).length
    })

    mock.method(Application, 'aggregate', async (pipeline = []) => {
      const matchStage = pipeline.find((s) => s.$match)?.$match || {}
      const allowedJobIds = matchStage.job?.$in?.map((id) => id.toString()) || null
      const counts = new Map()
      for (const appItem of applicationsStore) {
        const jId = getRefId(appItem.job)
        if (allowedJobIds && !allowedJobIds.includes(jId)) continue
        counts.set(jId, (counts.get(jId) || 0) + 1)
      }
      return Array.from(counts.entries()).map(([id, count]) => ({ _id: id, count }))
    })

    mock.method(Application, 'find', (filter = {}) => {
      let results = filterApplications(filter).map((a) => {
        const clone = hydrateApplicationDoc(new Application(a.toObject()))
        clone._id = a._id
        clone.createdAt = a.createdAt
        clone.updatedAt = a.updatedAt
        return clone
      })

      const chain = {
        populate(path) {
          results.forEach((doc) => populateApplicationFields(doc, path))
          return chain
        },
        sort() {
          results.sort((a, b) => b.createdAt - a.createdAt)
          return chain
        },
        skip(n) {
          results = results.slice(n)
          return chain
        },
        limit(n) {
          results = results.slice(0, n)
          return chain
        },
        then(resolve, reject) {
          return Promise.resolve(results).then(resolve, reject)
        },
      }
      return chain
    })

    mock.method(Application, 'findById', async (id) => {
      const found = applicationsStore.find((a) => a._id.toString() === id.toString()) || null
      if (!found) return null
      const clone = hydrateApplicationDoc(new Application(found.toObject()))
      clone._id = found._id
      clone.createdAt = found.createdAt
      clone.updatedAt = found.updatedAt
      return clone
    })

    mock.method(Application, 'deleteMany', async (filter = {}) => {
      const targetJobId = getRefId(filter.job)
      for (let i = applicationsStore.length - 1; i >= 0; i -= 1) {
        if (getRefId(applicationsStore[i].job) === targetJobId) {
          applicationsStore.splice(i, 1)
        }
      }
      return { acknowledged: true }
    })

    mock.method(Notification, 'create', async (payload) => {
      const doc = new Notification(payload)
      await doc.validate()
      doc.createdAt = new Date()
      doc.updatedAt = new Date()
      doc.save = async function () {
        doc.updatedAt = new Date()
        return doc
      }
      notificationsStore.push(doc)
      return doc
    })

    mock.method(Notification, 'countDocuments', async (filter = {}) => {
      return notificationsStore.filter((n) => {
        if (filter.recipient && getRefId(n.recipient) !== getRefId(filter.recipient)) return false
        if (typeof filter.isRead === 'boolean' && n.isRead !== filter.isRead) return false
        return true
      }).length
    })

    mock.method(Notification, 'find', (filter = {}) => {
      let results = notificationsStore.filter((n) => {
        if (filter.recipient && getRefId(n.recipient) !== getRefId(filter.recipient)) return false
        return true
      })
      const chain = {
        sort() {
          results = [...results].sort((a, b) => b.createdAt - a.createdAt)
          return chain
        },
        limit(n) {
          results = results.slice(0, n)
          return chain
        },
        then(resolve, reject) {
          return Promise.resolve(results).then(resolve, reject)
        },
      }
      return chain
    })

    mock.method(Notification, 'findById', async (id) => {
      return notificationsStore.find((n) => n._id.toString() === id.toString()) || null
    })

    mock.method(Notification, 'updateMany', async (filter = {}, update = {}) => {
      const setData = update.$set || {}
      for (const n of notificationsStore) {
        if (filter.recipient && getRefId(n.recipient) !== getRefId(filter.recipient)) continue
        if (typeof filter.isRead === 'boolean' && n.isRead !== filter.isRead) continue
        Object.assign(n, setData)
      }
      return { acknowledged: true }
    })

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address()
        baseUrl = `http://127.0.0.1:${port}/api/v1`
        resolve()
      })
    })
  })

  after(async () => {
    mock.restoreAll()
    await new Promise((resolve) => server.close(resolve))
  })

  beforeEach(() => {
    usersStore.length = 0
    jobsStore.length = 0
    applicationsStore.length = 0
    notificationsStore.length = 0
  })

  function filterApplications(filter) {
    return applicationsStore.filter((appItem) => {
      if (filter.student && getRefId(appItem.student) !== getRefId(filter.student)) {
        return false
      }
      if (filter.job && getRefId(appItem.job) !== getRefId(filter.job)) {
        return false
      }
      return true
    })
  }

  function filterJobs(filter) {
    return jobsStore.filter((job) => {
      if (filter.recruiter && job.recruiter.toString() !== filter.recruiter.toString()) {
        return false
      }
      if (typeof filter.isReported === 'boolean' && Boolean(job.isReported) !== filter.isReported) {
        return false
      }
      if (filter.jobType && job.jobType !== filter.jobType) {
        return false
      }
      if (filter.workMode && job.workMode !== filter.workMode) {
        return false
      }
      if (filter.experienceLevel && job.experienceLevel !== filter.experienceLevel) {
        return false
      }
      if (Array.isArray(filter.$or)) {
        const matchedAny = filter.$or.some((clause) => {
          if (clause.title?.$regex) {
            return new RegExp(clause.title.$regex, clause.title.$options || '').test(job.title)
          }
          if (clause.company?.$regex) {
            return new RegExp(clause.company.$regex, clause.company.$options || '').test(job.company)
          }
          return false
        })
        if (!matchedAny) return false
      }
      if (filter.title?.$regex) {
        const re = new RegExp(filter.title.$regex, filter.title.$options || '')
        if (!re.test(job.title)) return false
      }
      if (filter.location?.$regex) {
        const re = new RegExp(filter.location.$regex, filter.location.$options || '')
        if (!re.test(job.location)) return false
      }
      return true
    })
  }

  it('Day 4 Auth: register, duplicate email, validation, login, wrong password, and JWT protection', async () => {
    // 1. Missing fields
    const missingRes = await requestJson('/auth/register', {
      method: 'POST',
      body: { email: 'test@example.com' },
    })
    assert.equal(missingRes.status, 400)
    assert.equal(missingRes.data.success, false)

    // 2. Invalid email
    const invalidEmailRes = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Sharma',
        email: 'not-an-email',
        password: 'Password123',
        role: 'Student',
      },
    })
    assert.equal(invalidEmailRes.status, 400)

    // 3. Unsupported role
    const badRoleRes = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'Password123',
        role: 'Admin',
      },
    })
    assert.equal(badRoleRes.status, 400)

    // 4. Successful registration
    const regRes = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    assert.equal(regRes.status, 201)
    assert.equal(regRes.data.success, true)
    assert.equal(regRes.data.user.email, 'aarav@example.com')
    assert.equal(regRes.data.user.password, undefined)
    assert.match(regRes.cookie, /^hireconnect_token=/)

    // 5. Duplicate registration
    const dupRes = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Duplicate',
        email: 'AARAV@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    assert.equal(dupRes.status, 409)

    // 6. Nonexistent user login
    const noUserRes = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'Password123' },
    })
    assert.equal(noUserRes.status, 401)

    // 7. Wrong password
    const wrongPassRes = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'WrongPassword!' },
    })
    assert.equal(wrongPassRes.status, 401)

    // 8. Successful login
    const loginRes = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'Password123' },
    })
    assert.equal(loginRes.status, 200)
    assert.equal(loginRes.data.user.role, 'Student')
    assert.equal(loginRes.data.user.password, undefined)
    assert.match(loginRes.cookie, /^hireconnect_token=/)

    // 9. Protected /auth/me with valid cookie
    const meRes = await requestJson('/auth/me', { cookie: loginRes.cookie })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.data.user.email, 'aarav@example.com')

    // 10. Invalid JWT
    const invalidJwtRes = await requestJson('/auth/me', {
      authHeader: 'Bearer invalid.jwt.token',
    })
    assert.equal(invalidJwtRes.status, 401)

    // 11. Expired JWT
    const expiredToken = jwt.sign(
      { userId: regRes.data.user.id, role: 'Student' },
      process.env.JWT_SECRET,
      { expiresIn: -10 },
    )
    const expiredRes = await requestJson('/auth/me', {
      authHeader: `Bearer ${expiredToken}`,
    })
    assert.equal(expiredRes.status, 401)
    assert.match(expiredRes.data.message, /expired/i)
  })

  it('Day 5 Jobs: RBAC, CRUD, ownership enforcement, filtering, pagination, and validation', async () => {
    // Register Student, Recruiter A, and Recruiter B
    const studentReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Student User',
        email: 'student@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    const recruiterAReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Recruiter Alpha',
        email: 'recruiter.a@example.com',
        password: 'Password123',
        role: 'Recruiter',
      },
    })
    const recruiterBReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Recruiter Beta',
        email: 'recruiter.b@example.com',
        password: 'Password123',
        role: 'Recruiter',
      },
    })

    const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
    const validJobPayload = {
      title: 'Junior MERN Developer',
      company: 'CloudPulse Labs',
      description:
        'Work with React, Node.js, Express, and MongoDB to build scalable web features.',
      location: 'Bengaluru, India',
      jobType: 'Full-time',
      salaryRange: '₹8 – ₹12 LPA',
      requiredSkills: ['React', 'Node.js', 'MongoDB'],
      experienceLevel: 'Entry-level',
      applicationDeadline: futureDate,
      // Attempted spoofing must be ignored by the server:
      recruiter: new mongoose.Types.ObjectId().toString(),
    }

    // 1. Unauthenticated user cannot post job
    const unauthPost = await requestJson('/jobs', {
      method: 'POST',
      body: validJobPayload,
    })
    assert.equal(unauthPost.status, 401)

    // 2. Student cannot post job
    const studentPost = await requestJson('/jobs', {
      method: 'POST',
      cookie: studentReg.cookie,
      body: validJobPayload,
    })
    assert.equal(studentPost.status, 403)

    // 3. Invalid job data rejected
    const invalidPost = await requestJson('/jobs', {
      method: 'POST',
      cookie: recruiterAReg.cookie,
      body: { title: 'Hi', jobType: 'Freelance' },
    })
    assert.equal(invalidPost.status, 400)

    // 4. Recruiter A posts two jobs
    const postJob1 = await requestJson('/jobs', {
      method: 'POST',
      cookie: recruiterAReg.cookie,
      body: validJobPayload,
    })
    assert.equal(postJob1.status, 201)
    assert.equal(postJob1.data.job.recruiter.id, recruiterAReg.data.user.id)

    const postJob2 = await requestJson('/jobs', {
      method: 'POST',
      cookie: recruiterAReg.cookie,
      body: {
        ...validJobPayload,
        title: 'Frontend React Intern',
        location: 'Remote',
        jobType: 'Internship',
        experienceLevel: 'Fresher',
      },
    })
    assert.equal(postJob2.status, 201)

    const jobId = postJob1.data.job.id

    // 5. Recruiter A views own jobs, Recruiter B sees 0 jobs
    const myJobsA = await requestJson('/jobs/my-jobs', {
      cookie: recruiterAReg.cookie,
    })
    assert.equal(myJobsA.status, 200)
    assert.equal(myJobsA.data.jobs.length, 2)

    const myJobsB = await requestJson('/jobs/my-jobs', {
      cookie: recruiterBReg.cookie,
    })
    assert.equal(myJobsB.status, 200)
    assert.equal(myJobsB.data.jobs.length, 0)

    // 6. Public listing with filtering & pagination
    const filteredList = await requestJson(
      '/jobs?title=Intern&location=Remote&jobType=Internship&experienceLevel=Fresher&page=1&limit=1',
    )
    assert.equal(filteredList.status, 200)
    assert.equal(filteredList.data.jobs.length, 1)
    assert.equal(filteredList.data.jobs[0].title, 'Frontend React Intern')
    assert.equal(filteredList.data.pagination.totalJobs, 1)

    // 7. Job details + invalid ID handling
    const detailRes = await requestJson(`/jobs/${jobId}`)
    assert.equal(detailRes.status, 200)
    assert.equal(detailRes.data.job.title, 'Junior MERN Developer')

    const badIdRes = await requestJson('/jobs/not-a-valid-objectid')
    assert.equal(badIdRes.status, 400)

    // 8. Recruiter B cannot edit or delete Recruiter A's job
    const forbiddenEdit = await requestJson(`/jobs/${jobId}`, {
      method: 'PUT',
      cookie: recruiterBReg.cookie,
      body: { title: 'Hijacked Title' },
    })
    assert.equal(forbiddenEdit.status, 403)

    const forbiddenDelete = await requestJson(`/jobs/${jobId}`, {
      method: 'DELETE',
      cookie: recruiterBReg.cookie,
    })
    assert.equal(forbiddenDelete.status, 403)

    // 9. Recruiter A edits their own job
    const updateRes = await requestJson(`/jobs/${jobId}`, {
      method: 'PUT',
      cookie: recruiterAReg.cookie,
      body: { title: 'Senior MERN Engineer', salaryRange: '₹14 – ₹18 LPA' },
    })
    assert.equal(updateRes.status, 200)
    assert.equal(updateRes.data.job.title, 'Senior MERN Engineer')

    // 10. Recruiter A deletes their own job
    const deleteRes = await requestJson(`/jobs/${jobId}`, {
      method: 'DELETE',
      cookie: recruiterAReg.cookie,
    })
    assert.equal(deleteRes.status, 200)

    const afterDeleteDetail = await requestJson(`/jobs/${jobId}`)
    assert.equal(afterDeleteDetail.status, 404)
  })

  it('Day 6 Applications: apply, duplicate check, ownership, RBAC, safe data, and status updates', async () => {
    const studentAReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Ananya Verma',
        email: 'ananya@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    const studentBReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Rohan Mehta',
        email: 'rohan@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    const recruiterAReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Recruiter Owner',
        email: 'owner@example.com',
        password: 'Password123',
        role: 'Recruiter',
      },
    })
    const recruiterBReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Other Recruiter',
        email: 'other.recruiter@example.com',
        password: 'Password123',
        role: 'Recruiter',
      },
    })

    const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()
    const jobRes = await requestJson('/jobs', {
      method: 'POST',
      cookie: recruiterAReg.cookie,
      body: {
        title: 'Backend Node.js Intern',
        company: 'FinStack Technologies',
        description:
          'Build REST APIs with Express, Mongoose, and MongoDB Atlas with automated testing.',
        location: 'Remote',
        jobType: 'Internship',
        salaryRange: '₹25,000 / month',
        requiredSkills: ['Node.js', 'Express', 'MongoDB'],
        experienceLevel: 'Fresher',
        applicationDeadline: futureDate,
      },
    })
    assert.equal(jobRes.status, 201)
    const jobId = jobRes.data.job.id

    const validCoverLetter =
      'I have built two full-stack MERN applications with JWT authentication and REST APIs, and I would love to contribute to FinStack Technologies.'

    // 1. Applying without login -> 401
    const unauthApply = await requestJson(`/applications/${jobId}`, {
      method: 'POST',
      body: { coverLetter: validCoverLetter },
    })
    assert.equal(unauthApply.status, 401)

    // 2. Recruiter trying to apply as a student -> 403
    const recruiterApply = await requestJson(`/applications/${jobId}`, {
      method: 'POST',
      cookie: recruiterAReg.cookie,
      body: { coverLetter: validCoverLetter },
    })
    assert.equal(recruiterApply.status, 403)

    // 3. Invalid job ID -> 400
    const badJobIdApply = await requestJson('/applications/invalid-id-123', {
      method: 'POST',
      cookie: studentAReg.cookie,
      body: { coverLetter: validCoverLetter },
    })
    assert.equal(badJobIdApply.status, 400)

    // 4. Nonexistent job -> 404
    const missingJobId = new mongoose.Types.ObjectId().toString()
    const missingJobApply = await requestJson(`/applications/${missingJobId}`, {
      method: 'POST',
      cookie: studentAReg.cookie,
      body: { coverLetter: validCoverLetter },
    })
    assert.equal(missingJobApply.status, 404)

    // 5. Validation failure (short cover letter, invalid resumeUrl) -> 400
    const invalidPayloadApply = await requestJson(`/applications/${jobId}`, {
      method: 'POST',
      cookie: studentAReg.cookie,
      body: { coverLetter: 'Too short', resumeUrl: 'not-a-url' },
    })
    assert.equal(invalidPayloadApply.status, 400)

    // 6. Successful application (server ignores spoofed student/status fields)
    const applyRes = await requestJson(`/applications/${jobId}`, {
      method: 'POST',
      cookie: studentAReg.cookie,
      body: {
        coverLetter: validCoverLetter,
        resumeUrl: 'https://example.com/ananya-resume.pdf',
        student: studentBReg.data.user.id,
        status: 'Selected',
      },
    })
    assert.equal(applyRes.status, 201)
    assert.equal(applyRes.data.success, true)
    assert.equal(applyRes.data.application.status, 'Applied')
    assert.equal(applyRes.data.application.student.id, studentAReg.data.user.id)
    assert.equal(applyRes.data.application.student.password, undefined)
    const applicationId = applyRes.data.application.id

    // 7. Duplicate application -> 409
    const dupApply = await requestJson(`/applications/${jobId}`, {
      method: 'POST',
      cookie: studentAReg.cookie,
      body: { coverLetter: validCoverLetter },
    })
    assert.equal(dupApply.status, 409)

    // 8. Student A views own applications; Student B cannot see Student A's even with query spoofing
    const myAppsA = await requestJson('/applications/my-applications?page=1&limit=5', {
      cookie: studentAReg.cookie,
    })
    assert.equal(myAppsA.status, 200)
    assert.equal(myAppsA.data.applications.length, 1)
    assert.equal(myAppsA.data.applications[0].job.title, 'Backend Node.js Intern')
    assert.equal(myAppsA.data.pagination.totalApplications, 1)

    const myAppsB = await requestJson(
      `/applications/my-applications?studentId=${studentAReg.data.user.id}`,
      { cookie: studentBReg.cookie },
    )
    assert.equal(myAppsB.status, 200)
    assert.equal(myAppsB.data.applications.length, 0)

    // 9. Unauthorized recruiter and students cannot view job applicants -> 403
    const studentViewApplicants = await requestJson(`/applications/job/${jobId}`, {
      cookie: studentAReg.cookie,
    })
    assert.equal(studentViewApplicants.status, 403)

    const otherRecruiterApplicants = await requestJson(`/applications/job/${jobId}`, {
      cookie: recruiterBReg.cookie,
    })
    assert.equal(otherRecruiterApplicants.status, 403)

    // 10. Owning recruiter views applicants safely (no password exposed)
    const ownerApplicants = await requestJson(`/applications/job/${jobId}`, {
      cookie: recruiterAReg.cookie,
    })
    assert.equal(ownerApplicants.status, 200)
    assert.equal(ownerApplicants.data.applications.length, 1)
    assert.equal(ownerApplicants.data.applications[0].student.email, 'ananya@example.com')
    assert.equal(ownerApplicants.data.applications[0].student.password, undefined)

    // 11. Unauthorized recruiter or student cannot update status -> 403
    const otherRecruiterStatus = await requestJson(
      `/applications/${applicationId}/status`,
      {
        method: 'PATCH',
        cookie: recruiterBReg.cookie,
        body: { status: 'Shortlisted' },
      },
    )
    assert.equal(otherRecruiterStatus.status, 403)

    const studentStatusAttempt = await requestJson(
      `/applications/${applicationId}/status`,
      {
        method: 'PATCH',
        cookie: studentAReg.cookie,
        body: { status: 'Selected' },
      },
    )
    assert.equal(studentStatusAttempt.status, 403)

    // 12. Invalid status update -> 400
    const invalidStatusRes = await requestJson(
      `/applications/${applicationId}/status`,
      {
        method: 'PATCH',
        cookie: recruiterAReg.cookie,
        body: { status: 'HiredImmediately' },
      },
    )
    assert.equal(invalidStatusRes.status, 400)

    // 13. Valid status update by owning recruiter -> 200
    const validStatusRes = await requestJson(
      `/applications/${applicationId}/status`,
      {
        method: 'PATCH',
        cookie: recruiterAReg.cookie,
        body: { status: 'Shortlisted' },
      },
    )
    assert.equal(validStatusRes.status, 200)
    assert.equal(validStatusRes.data.application.status, 'Shortlisted')
  })

  it('Day 7 Dashboards: non-401 session check, profile editing, company/workMode search, and applicant counts', async () => {
    // 1. Logged-out session probe returns 200 with authenticated: false (no console 401)
    const loggedOutSession = await requestJson('/auth/session')
    assert.equal(loggedOutSession.status, 200)
    assert.equal(loggedOutSession.data.authenticated, false)
    assert.equal(loggedOutSession.data.user, null)

    const studentReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Priya Nair',
        email: 'priya@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    const recruiterReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Vikram Rao',
        email: 'vikram@example.com',
        password: 'Password123',
        role: 'Recruiter',
      },
    })

    // 2. Logged-in session check returns user safely
    const loggedInSession = await requestJson('/auth/session', {
      cookie: studentReg.cookie,
    })
    assert.equal(loggedInSession.status, 200)
    assert.equal(loggedInSession.data.authenticated, true)
    assert.equal(loggedInSession.data.user.email, 'priya@example.com')

    // 3. Profile editing validates URLs and ignores role escalation
    const badProfile = await requestJson('/auth/profile', {
      method: 'PATCH',
      cookie: studentReg.cookie,
      body: { resumeUrl: 'invalid-url' },
    })
    assert.equal(badProfile.status, 400)

    const updatedProfile = await requestJson('/auth/profile', {
      method: 'PATCH',
      cookie: studentReg.cookie,
      body: {
        headline: 'Final Year CS Student',
        location: 'Hyderabad',
        skills: 'React, Node.js, MongoDB',
        resumeUrl: 'https://example.com/priya-resume.pdf',
        role: 'Admin',
      },
    })
    assert.equal(updatedProfile.status, 200)
    assert.equal(updatedProfile.data.user.role, 'Student')
    assert.equal(updatedProfile.data.user.headline, 'Final Year CS Student')
    assert.deepEqual(updatedProfile.data.user.skills, ['React', 'Node.js', 'MongoDB'])

    // 4. Recruiter posts a Remote job; search by company & workMode works; my-jobs includes applicantCount
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const jobRes = await requestJson('/jobs', {
      method: 'POST',
      cookie: recruiterReg.cookie,
      body: {
        title: 'Full-Stack Engineer',
        company: 'NovaCloud Systems',
        description: 'Develop modern cloud-native React and Node.js applications.',
        location: 'Remote',
        workMode: 'Remote',
        jobType: 'Full-time',
        salaryRange: '₹10 – ₹14 LPA',
        requiredSkills: ['React', 'Node.js'],
        experienceLevel: 'Entry-level',
        applicationDeadline: futureDate,
      },
    })
    assert.equal(jobRes.status, 201)
    assert.equal(jobRes.data.job.workMode, 'Remote')

    const companySearch = await requestJson('/jobs?title=NovaCloud&workMode=Remote')
    assert.equal(companySearch.status, 200)
    assert.equal(companySearch.data.jobs.length, 1)

    await requestJson(`/applications/${jobRes.data.job.id}`, {
      method: 'POST',
      cookie: studentReg.cookie,
      body: {
        coverLetter:
          'Excited to apply for the Full-Stack Engineer role at NovaCloud Systems with strong MERN experience.',
      },
    })

    const myJobs = await requestJson('/jobs/my-jobs', { cookie: recruiterReg.cookie })
    assert.equal(myJobs.status, 200)
    assert.equal(myJobs.data.jobs[0].applicantCount, 1)
  })

  it('Day 8 Resume Upload, Notifications, and Admin Moderation + RBAC', async () => {
    const studentReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Kiran Patel',
        email: 'kiran@example.com',
        password: 'Password123',
        role: 'Student',
      },
    })
    const recruiterReg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Meera Kapoor',
        email: 'meera@example.com',
        password: 'Password123',
        role: 'Recruiter',
      },
    })

    // Create an Admin directly in the user store (public /auth/register blocks Admin role)
    const adminDoc = await User.create({
      fullName: 'Site Admin',
      email: 'admin@hireconnect.test',
      password: 'AdminPassword123',
      role: 'Admin',
    })
    const adminToken = jwt.sign(
      { userId: adminDoc._id.toString(), role: 'Admin' },
      process.env.JWT_SECRET,
      { expiresIn: '1d' },
    )
    const adminAuthHeader = `Bearer ${adminToken}`

    // 1. Resume upload rejects spoofed/non-PDF payload and reports missing Cloudinary config honestly
    const nonPdfRes = await fetch(`${baseUrl}/resumes/upload`, {
      method: 'POST',
      headers: {
        Cookie: studentReg.cookie,
        'Content-Type': 'application/pdf',
        'X-File-Name': 'fake.pdf',
      },
      body: Buffer.from('not-actually-a-pdf'),
    })
    assert.equal(nonPdfRes.status, 400)

    const recruiterUploadRes = await fetch(`${baseUrl}/resumes/upload`, {
      method: 'POST',
      headers: {
        Cookie: recruiterReg.cookie,
        'Content-Type': 'application/pdf',
      },
      body: Buffer.from('%PDF-1.4\n...'),
    })
    assert.equal(recruiterUploadRes.status, 403)

    const validPdfMissingCloudRes = await fetch(`${baseUrl}/resumes/upload`, {
      method: 'POST',
      headers: {
        Cookie: studentReg.cookie,
        'Content-Type': 'application/pdf',
        'X-File-Name': 'kiran_resume.pdf',
      },
      body: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'),
    })
    assert.equal(validPdfMissingCloudRes.status, 503)

    // 2. Notifications created on application & status update; cross-user notification access blocked
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const jobRes = await requestJson('/jobs', {
      method: 'POST',
      cookie: recruiterReg.cookie,
      body: {
        title: 'Cloud Security Intern',
        company: 'ShieldOps',
        description: 'Assist with API hardening, audit logging, and security testing.',
        location: 'Bengaluru',
        jobType: 'Internship',
        salaryRange: '₹30,000 / month',
        requiredSkills: ['Node.js', 'Security'],
        experienceLevel: 'Fresher',
        applicationDeadline: futureDate,
      },
    })
    const jobId = jobRes.data.job.id

    const applyRes = await requestJson(`/applications/${jobId}`, {
      method: 'POST',
      cookie: studentReg.cookie,
      body: {
        coverLetter:
          'I enjoy building secure Express APIs and writing integration tests for RBAC and validation.',
      },
    })
    assert.equal(applyRes.status, 201)

    await requestJson(`/applications/${applyRes.data.application.id}/status`, {
      method: 'PATCH',
      cookie: recruiterReg.cookie,
      body: { status: 'Shortlisted' },
    })

    const studentNotifs = await requestJson('/notifications', { cookie: studentReg.cookie })
    assert.equal(studentNotifs.status, 200)
    assert.equal(studentNotifs.data.notifications.length, 2)
    assert.equal(studentNotifs.data.unreadCount, 2)

    const recruiterNotifs = await requestJson('/notifications', { cookie: recruiterReg.cookie })
    assert.equal(recruiterNotifs.status, 200)
    assert.equal(recruiterNotifs.data.notifications.length, 1)

    const forbiddenRead = await requestJson(
      `/notifications/${studentNotifs.data.notifications[0].id}/read`,
      { method: 'PATCH', cookie: recruiterReg.cookie },
    )
    assert.equal(forbiddenRead.status, 403)

    const markAllRes = await requestJson('/notifications/read-all', {
      method: 'PATCH',
      cookie: studentReg.cookie,
    })
    assert.equal(markAllRes.status, 200)

    // 3. Ordinary users cannot access Admin endpoints; Admin can view stats, report/remove jobs & suspend users
    const studentAdminAttempt = await requestJson('/admin/overview', {
      cookie: studentReg.cookie,
    })
    assert.equal(studentAdminAttempt.status, 403)

    const reportRes = await requestJson(`/jobs/${jobId}/report`, {
      method: 'POST',
      cookie: studentReg.cookie,
      body: { reason: 'Duplicate spam posting for testing moderation workflow.' },
    })
    assert.equal(reportRes.status, 200)

    const adminOverview = await requestJson('/admin/overview', {
      authHeader: adminAuthHeader,
    })
    assert.equal(adminOverview.status, 200)
    assert.equal(adminOverview.data.stats.totalStudents, 1)
    assert.equal(adminOverview.data.stats.totalRecruiters, 1)
    assert.equal(adminOverview.data.stats.reportedJobsCount, 1)

    const suspendRes = await requestJson(`/admin/users/${recruiterReg.data.user.id}/status`, {
      method: 'PATCH',
      authHeader: adminAuthHeader,
      body: { isActive: false },
    })
    assert.equal(suspendRes.status, 200)
    assert.equal(suspendRes.data.user.isActive, false)

    const suspendedLogin = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'meera@example.com', password: 'Password123' },
    })
    assert.equal(suspendedLogin.status, 403)

    const adminDeleteJob = await requestJson(`/admin/jobs/${jobId}`, {
      method: 'DELETE',
      authHeader: adminAuthHeader,
    })
    assert.equal(adminDeleteJob.status, 200)
  })

  it('Day 9 Security: headers, NoSQL operator sanitization, and rate limiting', async () => {
    // 1. Endpoint verification: /health, /jobs, /auth/me (401 when logged out)
    const healthRes = await fetch(`${baseUrl}/health`)
    const healthBody = await healthRes.json()
    assert.equal(healthRes.status, 200)
    assert.equal(healthBody.success, true)
    assert.equal(healthBody.message, 'HireConnect API is running')
    assert.equal(healthRes.headers.get('x-powered-by'), null)
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY')

    const publicJobsRes = await requestJson('/jobs?title=MERN&$gt=1')
    assert.equal(publicJobsRes.status, 200)
    assert.equal(publicJobsRes.data.success, true)

    const loggedOutMeRes = await requestJson('/auth/me')
    assert.equal(loggedOutMeRes.status, 401)
    assert.equal(loggedOutMeRes.data.success, false)

    // 2. NoSQL $-operator injection stripped cleanly
    const injectionRes = await requestJson('/auth/login', {
      method: 'POST',
      body: {
        email: { $ne: '' },
        password: { $gt: '' },
      },
    })
    assert.equal(injectionRes.status, 400)

    // 3. Rate limiter triggers 429 when maxRequests is exceeded
    const limiter = createRateLimiter({
      windowMs: 60_000,
      maxRequests: 2,
      skipInTest: false,
    })
    const makeRes = () => ({
      headers: {},
      statusCode: 200,
      setHeader(k, v) {
        this.headers[k] = v
      },
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        this.body = body
        return this
      },
    })

    let nextCount = 0
    const req = { ip: '127.0.0.1' }
    limiter(req, makeRes(), () => {
      nextCount += 1
    })
    limiter(req, makeRes(), () => {
      nextCount += 1
    })
    const thirdRes = makeRes()
    limiter(req, thirdRes, () => {
      nextCount += 1
    })

    assert.equal(nextCount, 2)
    assert.equal(thirdRes.statusCode, 429)
    assert.equal(thirdRes.body.success, false)
  })
})

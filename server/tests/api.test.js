import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it, mock } from 'node:test'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import app from '../src/app.js'
import Job from '../src/models/Job.js'
import User from '../src/models/User.js'

process.env.JWT_SECRET = 'test_only_jwt_secret_for_automated_suite_32chars'
process.env.JWT_EXPIRES_IN = '7d'

let server
let baseUrl

// In-memory store backing mocked Mongoose persistence while still running
// real Mongoose schema validation, bcrypt hashing, JWT signing, and Express routes.
const usersStore = []
const jobsStore = []

function hydrateUserDoc(doc) {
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
              clone.recruiter = { _id: owner._id, fullName: owner.fullName }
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
  })

  function filterJobs(filter) {
    return jobsStore.filter((job) => {
      if (filter.recruiter && job.recruiter.toString() !== filter.recruiter.toString()) {
        return false
      }
      if (filter.jobType && job.jobType !== filter.jobType) {
        return false
      }
      if (filter.experienceLevel && job.experienceLevel !== filter.experienceLevel) {
        return false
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
})

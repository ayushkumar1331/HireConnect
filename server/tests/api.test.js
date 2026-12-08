import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it, mock } from 'node:test'
import jwt from 'jsonwebtoken'
import app from '../src/app.js'
import User from '../src/models/User.js'

process.env.JWT_SECRET = 'test_only_jwt_secret_for_automated_suite_32chars'
process.env.JWT_EXPIRES_IN = '7d'

let server
let baseUrl

// In-memory store backing mocked Mongoose persistence while still running
// real Mongoose schema validation, bcrypt hashing, JWT signing, and Express routes.
const usersStore = []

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

describe('HireConnect Day 4 Auth API Integration Tests (Mocked DB Layer)', () => {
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

      const bcrypt = await import('bcryptjs')
      doc.password = await bcrypt.default.hash(doc.password, 10)
      doc.createdAt = new Date()
      doc.updatedAt = new Date()
      usersStore.push(doc)
      return doc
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
  })

  it('Day 4 Auth: register, duplicate email, validation, login, wrong password, and JWT protection', async () => {
    const missingRes = await requestJson('/auth/register', {
      method: 'POST',
      body: { email: 'test@example.com' },
    })
    assert.equal(missingRes.status, 400)
    assert.equal(missingRes.data.success, false)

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

    const noUserRes = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'Password123' },
    })
    assert.equal(noUserRes.status, 401)

    const wrongPassRes = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'WrongPassword!' },
    })
    assert.equal(wrongPassRes.status, 401)

    const loginRes = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'Password123' },
    })
    assert.equal(loginRes.status, 200)
    assert.equal(loginRes.data.user.role, 'Student')
    assert.equal(loginRes.data.user.password, undefined)
    assert.match(loginRes.cookie, /^hireconnect_token=/)

    const meRes = await requestJson('/auth/me', { cookie: loginRes.cookie })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.data.user.email, 'aarav@example.com')

    const invalidJwtRes = await requestJson('/auth/me', {
      authHeader: 'Bearer invalid.jwt.token',
    })
    assert.equal(invalidJwtRes.status, 401)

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
})

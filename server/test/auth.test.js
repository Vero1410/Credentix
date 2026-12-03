import 'dotenv/config'
import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../src/app.js'

const password = 'TestPass123!'
const unique = `${Date.now()}`
const email = `auth-test-${unique}@example.com`
let accessToken

test('organization registration succeeds with valid input', async () => {
  const response = await request(app).post('/api/auth/register').send({
    organizationName: `Test Organization ${unique}`,
    adminName: 'Test Administrator',
    email,
    password,
  })

  assert.equal(response.status, 201)
  assert.equal(response.body.organization.email, email)
  assert.equal('passwordHash' in response.body.organization, false)
  assert.equal(typeof response.body.accessToken, 'string')
  accessToken = response.body.accessToken
})

test('organization login succeeds with the correct password', async () => {
  const response = await request(app).post('/api/auth/login').send({ email, password })

  assert.equal(response.status, 200)
  assert.equal(typeof response.body.accessToken, 'string')
  assert.equal('passwordHash' in response.body.organization, false)
})

test('organization login rejects an incorrect password', async () => {
  const response = await request(app).post('/api/auth/login').send({
    email,
    password: 'WrongPass123!',
  })

  assert.equal(response.status, 401)
})

test('duplicate email registration is rejected', async () => {
  const response = await request(app).post('/api/auth/register').send({
    organizationName: 'Another Organization',
    adminName: 'Another Administrator',
    email,
    password,
  })

  assert.equal(response.status, 409)
})

test('protected route rejects requests without a token', async () => {
  const response = await request(app).get('/api/auth/me')

  assert.equal(response.status, 401)
})

test('protected route accepts the organization access token', async () => {
  assert.equal(typeof accessToken, 'string')
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${accessToken}`)

  assert.equal(response.status, 200)
  assert.equal(response.body.organization.email, email)
  assert.equal('passwordHash' in response.body.organization, false)
})

test('protected route rejects an expired access token', async () => {
  const expiredToken = jwt.sign(
    { organizationId: '00000000-0000-4000-8000-000000000001', email },
    process.env.JWT_SECRET,
    { expiresIn: -1, issuer: 'credentix', algorithm: 'HS256' },
  )
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`)

  assert.equal(response.status, 401)
})

test('protected route rejects tokens signed by an unaccepted algorithm', async () => {
  const forgedToken = jwt.sign(
    { organizationId: '00000000-0000-4000-8000-000000000001', email },
    process.env.JWT_SECRET,
    { issuer: 'credentix', algorithm: 'HS384' },
  )
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${forgedToken}`)

  assert.equal(response.status, 401)
})

test('logout revokes the access token server-side', async () => {
  const logoutResponse = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${accessToken}`)
  assert.equal(logoutResponse.status, 200)

  const protectedResponse = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${accessToken}`)
  assert.equal(protectedResponse.status, 401)
})

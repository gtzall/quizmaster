import { isAdminRequest } from "@/lib/admin-token"

const req = (token?: string) =>
  new Request("http://x/api/questions", { headers: token ? { "x-admin-token": token } : {} })

describe("isAdminRequest", () => {
  const original = process.env.ADMIN_TOKEN
  afterEach(() => { process.env.ADMIN_TOKEN = original })

  it("stays closed when ADMIN_TOKEN is not set", () => {
    delete process.env.ADMIN_TOKEN
    expect(isAdminRequest(req("anything"))).toBe(false)
  })

  it("rejects a missing or wrong token", () => {
    process.env.ADMIN_TOKEN = "s3cret-token"
    expect(isAdminRequest(req())).toBe(false)
    expect(isAdminRequest(req("s3cret-tokeX"))).toBe(false)
    expect(isAdminRequest(req("short"))).toBe(false)
  })

  it("accepts the right token", () => {
    process.env.ADMIN_TOKEN = "s3cret-token"
    expect(isAdminRequest(req("s3cret-token"))).toBe(true)
  })
})

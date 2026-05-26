import { expect } from "chai";
import sinon from "sinon";
import User from "../models/user.model.js";
import RegistrationToken from "../models/registrationToken.model.js";
import bcrypt from "bcrypt";
import Signup from "../controllers/signUp/Signup.controller.js";
import validateEmail from "../controllers/signUp/validateEmail.controller.js";
import me from "../controllers/signUp/me.controller.js";

const mockReq = (overrides = {}) => ({ body: {}, query: {}, params: {}, ...overrides });
const mockRes = () => {
  const res = {};
  res.status = sinon.stub().returns(res);
  res.send = sinon.stub().returns(res);
  res.json = sinon.stub().returns(res);
  return res;
};

afterEach(() => sinon.restore());

// ========================================================================
// validateEmail
// ========================================================================
describe("SignUp: validateEmail", () => {
  it("returns 400 when email is missing", async () => {
    const res = mockRes();
    await validateEmail(mockReq({ query: {} }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns exists true when user found", async () => {
    sinon.stub(User, "findOne").resolves({ email: "a@b.com" });
    const res = mockRes();
    await validateEmail(mockReq({ query: { email: "a@b.com" } }), res);
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0]).to.deep.equal({ exists: true });
  });

  it("returns exists false when user not found", async () => {
    sinon.stub(User, "findOne").resolves(null);
    const res = mockRes();
    await validateEmail(mockReq({ query: { email: "a@b.com" } }), res);
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0]).to.deep.equal({ exists: false });
  });

  it("returns 500 on error", async () => {
    sinon.stub(User, "findOne").rejects(new Error("db error"));
    const res = mockRes();
    await validateEmail(mockReq({ query: { email: "a@b.com" } }), res);
    expect(res.status.calledWith(500)).to.be.true;
  });
});

// ========================================================================
// Signup
// ========================================================================
describe("SignUp: Signup", () => {
  const validBody = { name: "John", email: "John@test.com", password: "pass123", token: "tok" };

  it("returns 400 when email already exists", async () => {
    sinon.stub(User, "findOne").resolves({ email: "john@test.com" });
    const res = mockRes();
    await Signup(mockReq({ body: validBody }), res);
    expect(res.status.calledWith(400)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/already exists/i);
  });

  it("returns 400 when token is invalid", async () => {
    sinon.stub(User, "findOne").resolves(null);
    sinon.stub(RegistrationToken, "findOne").resolves(null);
    const res = mockRes();
    await Signup(mockReq({ body: validBody }), res);
    expect(res.status.calledWith(400)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/Invalid email or expired signup token/i);
  });

  it("returns 400 when token does not match", async () => {
    sinon.stub(User, "findOne").resolves(null);
    sinon.stub(RegistrationToken, "findOne").resolves({ token: "hashed" });
    sinon.stub(bcrypt, "compare").resolves(false);
    const res = mockRes();
    await Signup(mockReq({ body: validBody }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns 201 on successful signup", async () => {
    sinon.stub(User, "findOne").resolves(null);
    sinon.stub(RegistrationToken, "findOne").resolves({ _id: "tid", token: "hashed" });
    sinon.stub(bcrypt, "compare").resolves(true);
    sinon.stub(bcrypt, "hash").resolves("hashedpass");
    sinon.stub(User, "create").resolves({});
    sinon.stub(RegistrationToken, "deleteOne").resolves({});
    const res = mockRes();
    await Signup(mockReq({ body: validBody }), res);
    expect(res.status.calledWith(201)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/new user created/i);
  });

  it("returns 500 on error", async () => {
    sinon.stub(User, "findOne").rejects(new Error("db"));
    const res = mockRes();
    await Signup(mockReq({ body: validBody }), res);
    expect(res.status.calledWith(500)).to.be.true;
  });
});

// ========================================================================
// me
// ========================================================================
describe("SignUp: me", () => {
  it("returns 200 with req.user", async () => {
    const user = { name: "John", role: "staff" };
    const res = mockRes();
    await me(mockReq({ user }), res);
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0]).to.deep.equal(user);
  });
});
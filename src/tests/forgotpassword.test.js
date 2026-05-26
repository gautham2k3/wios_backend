import { expect } from "chai";
import sinon from "sinon";
import nodemailer from "nodemailer";
import User from "../models/user.model.js";
import Otp from "../models/otp.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import sendOtp from "../controllers/forgotPassword/sendOtp.controller.js";
import verifyOtp from "../controllers/forgotPassword/verifyOtp.controller.js";
import changePassword from "../controllers/forgotPassword/changePassword.controller.js";

const mockReq = (overrides = {}) => ({ body: {}, query: {}, params: {}, headers: {}, ...overrides });
const mockRes = () => {
  const res = {};
  res.status = sinon.stub().returns(res);
  res.send = sinon.stub().returns(res);
  res.json = sinon.stub().returns(res);
  return res;
};

afterEach(() => sinon.restore());

// ========================================================================
// sendOtp
// ========================================================================
describe("ForgotPassword: sendOtp", () => {
  it("returns 400 when email is missing", async () => {
    const res = mockRes();
    await sendOtp(mockReq({ body: {} }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns 200 even when user not found (no leak)", async () => {
    sinon.stub(User, "findOne").resolves(null);
    const res = mockRes();
    await sendOtp(mockReq({ body: { email: "x@y.com" } }), res);
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0].sent).to.equal("success");
  });

  it("returns 200 when mail sent successfully", async () => {
    sinon.stub(User, "findOne").resolves({ email: "x@y.com" });
    sinon.stub(Otp, "deleteMany").resolves({});
    sinon.stub(Otp, "create").resolves({});
    // Stub nodemailer so mailSender succeeds
    sinon.stub(nodemailer, "createTransport").returns({
      sendMail: sinon.stub().resolves({ messageId: "ok" }),
    });
    const res = mockRes();
    await sendOtp(mockReq({ body: { email: "x@y.com" } }), res);
    expect(res.status.calledWith(200)).to.be.true;
  });

  it("returns 502 when mail fails in production", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    sinon.stub(User, "findOne").resolves({ email: "x@y.com" });
    sinon.stub(Otp, "deleteMany").resolves({});
    sinon.stub(Otp, "create").resolves({});
    sinon.stub(nodemailer, "createTransport").returns({
      sendMail: sinon.stub().rejects(new Error("smtp fail")),
    });
    const res = mockRes();
    await sendOtp(mockReq({ body: { email: "x@y.com" } }), res);
    expect(res.status.calledWith(502)).to.be.true;
    process.env.NODE_ENV = originalEnv;
  });

  it("returns 200 with devFallback when mail fails in dev", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    sinon.stub(User, "findOne").resolves({ email: "x@y.com" });
    sinon.stub(Otp, "deleteMany").resolves({});
    sinon.stub(Otp, "create").resolves({});
    sinon.stub(nodemailer, "createTransport").returns({
      sendMail: sinon.stub().rejects(new Error("smtp fail")),
    });
    const res = mockRes();
    await sendOtp(mockReq({ body: { email: "x@y.com" } }), res);
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0].devFallback).to.be.true;
    process.env.NODE_ENV = originalEnv;
  });

  it("returns 500 on unexpected error", async () => {
    sinon.stub(User, "findOne").rejects(new Error("db"));
    const res = mockRes();
    await sendOtp(mockReq({ body: { email: "x@y.com" } }), res);
    expect(res.status.calledWith(500)).to.be.true;
  });
});


// ========================================================================
// verifyOtp
// ========================================================================
describe("ForgotPassword: verifyOtp", () => {
  it("returns 400 when email or otp missing", async () => {
    const res = mockRes();
    await verifyOtp(mockReq({ body: { email: "a@b.com" } }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns 400 when otp doc not found", async () => {
    sinon.stub(Otp, "findOne").resolves(null);
    const res = mockRes();
    await verifyOtp(mockReq({ body: { email: "a@b.com", otp: "123456" } }), res);
    expect(res.status.calledWith(400)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/expired or invalid/i);
  });

  it("returns 400 when otp is expired (>5min)", async () => {
    sinon.stub(Otp, "findOne").resolves({ otp: "123456", issuedAt: new Date(Date.now() - 6 * 60 * 1000) });
    sinon.stub(Otp, "deleteOne").resolves({});
    const res = mockRes();
    await verifyOtp(mockReq({ body: { email: "a@b.com", otp: "123456" } }), res);
    expect(res.status.calledWith(400)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/expired/i);
  });

  it("returns 400 validated false when otp does not match", async () => {
    sinon.stub(Otp, "findOne").resolves({ otp: "111111", issuedAt: new Date() });
    const res = mockRes();
    await verifyOtp(mockReq({ body: { email: "a@b.com", otp: "999999" } }), res);
    expect(res.status.calledWith(400)).to.be.true;
    expect(res.send.firstCall.args[0].validated).to.be.false;
  });

  it("returns 200 with resetToken when otp matches", async () => {
    sinon.stub(Otp, "findOne").resolves({ otp: "123456", issuedAt: new Date() });
    sinon.stub(Otp, "deleteOne").resolves({});
    sinon.stub(jwt, "sign").returns("mock-reset-token");
    const res = mockRes();
    await verifyOtp(mockReq({ body: { email: "a@b.com", otp: "123456" } }), res);
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0].validated).to.be.true;
    expect(res.send.firstCall.args[0].resetToken).to.equal("mock-reset-token");
  });

  it("returns 500 on error", async () => {
    sinon.stub(Otp, "findOne").rejects(new Error("db"));
    const res = mockRes();
    await verifyOtp(mockReq({ body: { email: "a@b.com", otp: "123456" } }), res);
    expect(res.status.calledWith(500)).to.be.true;
  });
});

// ========================================================================
// changePassword
// ========================================================================
// ========================================================================
// changePassword
// ========================================================================
describe("ForgotPassword: changePassword", () => {
  it("returns 400 when both password and resetToken are missing", async () => {
    const res = mockRes();
    await changePassword(mockReq({ body: {} }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns 400 when only password is provided", async () => {
    const res = mockRes();
    await changePassword(mockReq({ body: { password: "new" } }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns 400 when only resetToken is provided", async () => {
    const res = mockRes();
    await changePassword(mockReq({ body: { resetToken: "tok" } }), res);
    expect(res.status.calledWith(400)).to.be.true;
  });

  it("returns 401 when token is invalid or expired", async () => {
    sinon.stub(jwt, "verify").throws(new Error("invalid"));
    const res = mockRes();
    await changePassword(
      mockReq({ body: { password: "new", resetToken: "bad" } }),
      res
    );
    expect(res.status.calledWith(401)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/invalid or expired token/i);
  });

  it("returns 403 when token purpose is not password-reset", async () => {
    sinon.stub(jwt, "verify").returns({ email: "a@b.com", purpose: "login" });
    const res = mockRes();
    await changePassword(
      mockReq({ body: { password: "new", resetToken: "tok" } }),
      res
    );
    expect(res.status.calledWith(403)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/invalid token/i);
  });

  it("returns 404 when user not found (matchedCount === 0)", async () => {
    sinon.stub(jwt, "verify").returns({ email: "a@b.com", purpose: "password-reset" });
    sinon.stub(bcrypt, "hash").resolves("hashed");
    sinon.stub(User, "updateOne").resolves({ matchedCount: 0 });
    const res = mockRes();
    await changePassword(
      mockReq({ body: { password: "new", resetToken: "tok" } }),
      res
    );
    expect(res.status.calledWith(404)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/user not found/i);
  });

  it("returns 200 on successful password change", async () => {
    sinon.stub(jwt, "verify").returns({ email: "a@b.com", purpose: "password-reset" });
    sinon.stub(bcrypt, "hash").resolves("hashed");
    sinon.stub(User, "updateOne").resolves({ matchedCount: 1 });
    const res = mockRes();
    await changePassword(
      mockReq({ body: { password: "new", resetToken: "tok" } }),
      res
    );
    expect(res.status.calledWith(200)).to.be.true;
    expect(res.send.firstCall.args[0].msg).to.match(/updated successfully/i);
  });

  it("hashes the password with bcrypt(salt=10) and updates the correct email", async () => {
    sinon.stub(jwt, "verify").returns({ email: "a@b.com", purpose: "password-reset" });
    const hashStub = sinon.stub(bcrypt, "hash").resolves("hashed-pw");
    const updateStub = sinon.stub(User, "updateOne").resolves({ matchedCount: 1 });
    const res = mockRes();
    await changePassword(
      mockReq({ body: { password: "plain-new", resetToken: "tok" } }),
      res
    );
    expect(hashStub.calledWith("plain-new", 10)).to.be.true;
    expect(updateStub.firstCall.args[0]).to.deep.equal({ email: "a@b.com" });
    expect(updateStub.firstCall.args[1]).to.deep.equal({ password: "hashed-pw" });
  });

  it("returns 500 on unexpected error (e.g. bcrypt throws)", async () => {
    sinon.stub(jwt, "verify").returns({ email: "a@b.com", purpose: "password-reset" });
    sinon.stub(bcrypt, "hash").rejects(new Error("bcrypt boom"));
    const res = mockRes();
    await changePassword(
      mockReq({ body: { password: "new", resetToken: "tok" } }),
      res
    );
    expect(res.status.calledWith(500)).to.be.true;
  });
});
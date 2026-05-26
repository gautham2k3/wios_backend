// tests/helpers.js
// Shared utilities for all controller tests.

import sinon from 'sinon';
import mongoose from 'mongoose';

// Build a fake Express request with sensible defaults.
export const mockReq = (overrides = {}) => ({
  body: {},
  params: {},
  query: {},
  headers: {},
  ...overrides,
});

// Build a fake Express response where status / json / send are Sinon stubs.
// Each returns the res object so chained calls (res.status(200).json(...)) work.
export const mockRes = () => {
  const res = {};
  res.status = sinon.stub().returns(res);
  res.json   = sinon.stub().returns(res);
  res.send   = sinon.stub().returns(res);
  return res;
};

// Fake a Mongoose query chain like Zone.findById(id).select('name')
export const mockChain = (resolvedValue) => ({
  select: sinon.stub().resolves(resolvedValue),
});

// Fresh ObjectId for tests that need a valid one.
export const oid = () => new mongoose.Types.ObjectId();

// tests/supplier.test.js
import { expect } from "chai";
import sinon from "sinon";

import { Supplier } from "../models/supplier.model.js";
import { Product } from "../models/product.model.js";
import mongoose from "mongoose";

import {
  addSupplier,
  updateSupplier,
  deleteSupplier,
  fetchSupplierById,
  updateSupplierRating,
  fetchSupplierByContact,
  getAllSuppliersTicket,
  getSupplierByIdTicket,
  fetchSupplierByZoneid,
  fetchSuppliers,
  fetchOptimalSupplierList,
  fetchProductsByIds,
  mapSuppliersWithProduct,
  unMapSuppliersWithProduct,
  removeProductFromSuppliers,
  removeSupplierFromProducts,
  fetchProductsUsingSupplierId,
} from "../controllers/supplier.controller.js";

import { mockReq, mockRes } from "./helpers.js";

describe("Supplier Controller", () => {
  afterEach(() => sinon.restore());

  describe("addSupplier", () => {
    it("inserts a supplier and returns the fetched record", async () => {
      const inputData = {
        name: "S1",
        email: "s@x.com",
        zoneid: "z1",
        categoryid: "c1",
      };
      const savedData = { _id: "sup1", ...inputData };

      sinon.stub(Supplier, "insertOne").resolves();
      sinon.stub(Supplier, "findOne").resolves(savedData);

      const res = mockRes();
      await addSupplier(mockReq({ body: inputData }), res);

      expect(res.status.calledWith(201)).to.be.true;
      expect(res.json.firstCall.args[0]).to.deep.equal(savedData);
    });

    it("returns 500 on insertOne error", async () => {
      sinon.stub(Supplier, "insertOne").rejects(new Error("dup key"));
      const res = mockRes();
      await addSupplier(mockReq({ body: {} }), res);
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  describe("fetchSupplierById", () => {
    it("returns supplier (with id remapped from _id)", async () => {
      // Plain object so `delete supplier._id` actually works.
      const supplierDoc = { _id: "sup1", name: "S1" };
      sinon.stub(Supplier, "findById").resolves(supplierDoc);
      const res = mockRes();
      await fetchSupplierById(mockReq({ params: { supplierid: "sup1" } }), res);
      expect(res.json.firstCall.args[0]).to.have.property("id", "sup1");
    });

    it("returns 500 on DB error", async () => {
      sinon.stub(Supplier, "findById").rejects(new Error("boom"));
      const res = mockRes();
      await fetchSupplierById(mockReq({ params: { supplierid: "sup1" } }), res);
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  describe("updateSupplier", () => {
    it("updates and returns success message", async () => {
      sinon
        .stub(Supplier, "updateOne")
        .resolves({ acknowledged: true, modifiedCount: 1 });
      const res = mockRes();
      await updateSupplier(
        mockReq({ params: { supplierid: "sup1" }, body: { rating: 4 } }),
        res,
      );
      expect(res.status.calledWith(204)).to.be.true;
    });

    it("returns 500 on update error", async () => {
      sinon.stub(Supplier, "updateOne").rejects(new Error("fail"));
      const res = mockRes();
      await updateSupplier(
        mockReq({ params: { supplierid: "sup1" }, body: {} }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  describe("deleteSupplier", () => {
    it("returns 204 on successful delete", async () => {
      sinon.stub(Supplier, "deleteOne").resolves({ deletedCount: 1 });
      const res = mockRes();
      await deleteSupplier(mockReq({ params: { supplierid: "sup1" } }), res);
      expect(res.status.calledWith(204)).to.be.true;
    });
  });

  describe("updateSupplierRating", () => {
    const ratingToPerf = [
      [1, "Poor"],
      [2, "Average"],
      [3, "Good"],
      [4, "Very Good"],
      [5, "Excellent"],
    ];

    ratingToPerf.forEach(([rating, performance]) => {
      it(`maps rating ${rating} to "${performance}"`, async () => {
        const stub = sinon.stub(Supplier, "findByIdAndUpdate").resolves({});
        const res = mockRes();
        await updateSupplierRating(
          mockReq({ params: { supplierid: "sup1" }, body: { rating } }),
          res,
        );
        expect(stub.calledOnce).to.be.true;
        expect(stub.firstCall.args[1]).to.deep.equal({ rating, performance });
        expect(res.status.calledWith(202)).to.be.true;
      });
    });
  });

  describe("fetchSupplierByContact", () => {
    it("returns 200 with matching supplier list", async () => {
      const found = [{ _id: "s1", contact: "9999" }];
      sinon.stub(Supplier, "find").resolves(found);
      const res = mockRes();
      await fetchSupplierByContact(
        mockReq({ query: { contact: "9999" } }),
        res,
      );
      expect(res.status.calledWith(200)).to.be.true;
      expect(res.json.firstCall.args[0]).to.deep.equal(found);
    });
  });

  describe("getAllSuppliersTicket", () => {
    it("returns formatted supplier list", async () => {
      sinon.stub(Supplier, "find").resolves([
        {
          _id: { toString: () => "s1" },
          name: "S1",
          contact: "1",
          address: "A",
          performance: "Good",
          email: "e@x.com",
          zoneid: { toString: () => "z1" },
          categoryid: { toString: () => "c1" },
          active: true,
          rating: 4,
          productids: [{ toString: () => "p1" }],
        },
      ]);
      const res = mockRes();
      await getAllSuppliersTicket(mockReq(), res);
      const out = res.json.firstCall.args[0];
      expect(out).to.have.lengthOf(1);
      expect(out[0].id).to.equal("s1");
      expect(out[0].productids).to.deep.equal(["p1"]);
    });
  });

  describe("getSupplierByIdTicket", () => {
    it("returns 404 when missing", async () => {
      sinon.stub(Supplier, "findById").resolves(null);
      const res = mockRes();
      await getSupplierByIdTicket(mockReq({ params: { id: "x" } }), res);
      expect(res.status.calledWith(404)).to.be.true;
    });

    it("returns formatted supplier when found", async () => {
      sinon.stub(Supplier, "findById").resolves({
        _id: { toString: () => "s1" },
        name: "S1",
        contact: "1",
        address: "A",
        performance: "Good",
        email: "e@x.com",
        zoneid: { toString: () => "z1" },
        categoryid: { toString: () => "c1" },
        active: true,
        rating: 4,
        productids: [],
      });
      const res = mockRes();
      await getSupplierByIdTicket(mockReq({ params: { id: "s1" } }), res);
      expect(res.status.calledWith(200)).to.be.true;
      expect(res.json.firstCall.args[0].id).to.equal("s1");
    });
  });

  // ── fetchSupplierByZoneid ──────────────────────────────────
  describe("fetchSupplierByZoneid", () => {
    it("returns suppliers for the given zoneid", async () => {
      sinon.stub(Supplier, "find").resolves([{ _id: "s1", name: "S1" }]);
      const res = mockRes();
      await fetchSupplierByZoneid(mockReq({ query: { zoneid: "z1" } }), res);
      expect(res.status.calledWith(201)).to.be.true;
      expect(Supplier.find.calledWith({ zoneid: "z1" })).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Supplier, "find").rejects(new Error("fail"));
      const res = mockRes();
      await fetchSupplierByZoneid(mockReq({ query: { zoneid: "z1" } }), res);
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── fetchSuppliers ─────────────────────────────────────────
  describe("fetchSuppliers", () => {
    it("returns aggregated suppliers", async () => {
      sinon
        .stub(Supplier, "aggregate")
        .resolves([
          { _id: "s1", name: "S1", products: [{ _id: "p1", id: "p1" }] },
        ]);
      const res = mockRes();
      await fetchSuppliers(
        mockReq({
          query: {
            zoneid: new mongoose.Types.ObjectId().toString(),
            categoryid: new mongoose.Types.ObjectId().toString(),
          },
        }),
        res,
      );
      expect(res.status.calledWith(200)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Supplier, "aggregate").rejects(new Error("fail"));
      const res = mockRes();
      await fetchSuppliers(
        mockReq({ query: { zoneid: "bad", categoryid: "bad" } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── fetchOptimalSupplierList ───────────────────────────────
  describe("fetchOptimalSupplierList", () => {
    it("returns sorted supplier list for a product", async () => {
      sinon.stub(Product, "aggregate").resolves([
        {
          suppliers: [
            { _id: "s1", name: "S1", rating: 5 },
            { _id: "s2", name: "S2", rating: 3 },
          ],
        },
      ]);
      const res = mockRes();
      await fetchOptimalSupplierList(
        mockReq({
          query: { productid: new mongoose.Types.ObjectId().toString() },
        }),
        res,
      );
      expect(res.status.calledWith(201)).to.be.true;
      expect(res.json.firstCall.args[0]).to.have.lengthOf(2);
    });

    it("returns 500 on error", async () => {
      sinon.stub(Product, "aggregate").rejects(new Error("fail"));
      const res = mockRes();
      await fetchOptimalSupplierList(
        mockReq({ query: { productid: "bad" } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── fetchProductsByIds ─────────────────────────────────────
  describe("fetchProductsByIds", () => {
    it("returns products for given ids", async () => {
      sinon.stub(Product, "findById").resolves({ _id: "p1", name: "A" });
      const res = mockRes();
      await fetchProductsByIds(mockReq({ query: { ids: ["p1"] } }), res);
      expect(res.status.calledWith(200)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Product, "findById").rejects(new Error("fail"));
      const res = mockRes();
      await fetchProductsByIds(mockReq({ query: { ids: ["p1"] } }), res);
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── mapSuppliersWithProduct ────────────────────────────────
  describe("mapSuppliersWithProduct", () => {
    it("maps suppliers to product and returns 203", async () => {
      sinon.stub(Product, "findByIdAndUpdate").resolves({});
      sinon.stub(Supplier, "updateMany").resolves({});
      const res = mockRes();
      await mapSuppliersWithProduct(
        mockReq({ query: { productid: "p1", supplierids: ["s1", "s2"] } }),
        res,
      );
      expect(res.status.calledWith(203)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Product, "findByIdAndUpdate").rejects(new Error("fail"));
      const res = mockRes();
      await mapSuppliersWithProduct(
        mockReq({ query: { productid: "p1", supplierids: ["s1"] } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── unMapSuppliersWithProduct ──────────────────────────────
  describe("unMapSuppliersWithProduct", () => {
    it("unmaps suppliers from product and returns 203", async () => {
      sinon.stub(Product, "findByIdAndUpdate").resolves({});
      sinon.stub(Supplier, "updateMany").resolves({});
      const res = mockRes();
      await unMapSuppliersWithProduct(
        mockReq({ query: { productid: "p1", supplierids: ["s1"] } }),
        res,
      );
      expect(res.status.calledWith(203)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Product, "findByIdAndUpdate").rejects(new Error("fail"));
      const res = mockRes();
      await unMapSuppliersWithProduct(
        mockReq({ query: { productid: "p1", supplierids: ["s1"] } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── removeProductFromSuppliers ─────────────────────────────
  describe("removeProductFromSuppliers", () => {
    it("removes product from suppliers and returns 202", async () => {
      sinon.stub(Supplier, "updateMany").resolves({});
      const res = mockRes();
      await removeProductFromSuppliers(
        mockReq({ body: { productid: "p1", supplierids: ["s1"] } }),
        res,
      );
      expect(res.status.calledWith(202)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Supplier, "updateMany").rejects(new Error("fail"));
      const res = mockRes();
      await removeProductFromSuppliers(
        mockReq({ body: { productid: "p1", supplierids: ["s1"] } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── removeSupplierFromProducts ─────────────────────────────
  describe("removeSupplierFromProducts", () => {
    it("removes supplier from products and returns 202", async () => {
      sinon.stub(Product, "updateMany").resolves({});
      const res = mockRes();
      await removeSupplierFromProducts(
        mockReq({ body: { productids: ["p1"], supplierid: "s1" } }),
        res,
      );
      expect(res.status.calledWith(202)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Product, "updateMany").rejects(new Error("fail"));
      const res = mockRes();
      await removeSupplierFromProducts(
        mockReq({ body: { productids: ["p1"], supplierid: "s1" } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });

  // ── fetchProductsUsingSupplierId ───────────────────────────
  describe("fetchProductsUsingSupplierId", () => {
    it("returns products for a supplier", async () => {
      sinon.stub(Product, "find").resolves([{ _id: "p1", name: "A" }]);
      const res = mockRes();
      await fetchProductsUsingSupplierId(
        mockReq({ query: { supplierid: "s1" } }),
        res,
      );
      expect(res.status.calledWith(200)).to.be.true;
    });

    it("returns 500 on error", async () => {
      sinon.stub(Product, "find").rejects(new Error("fail"));
      const res = mockRes();
      await fetchProductsUsingSupplierId(
        mockReq({ query: { supplierid: "s1" } }),
        res,
      );
      expect(res.status.calledWith(500)).to.be.true;
    });
  });
});

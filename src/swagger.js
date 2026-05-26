import swaggerJSDoc from "swagger-jsdoc";

// ─────────────────────────────────────────────────────────────────────────────
// Reusable response/parameter helpers (keeps `paths` below readable)
// ─────────────────────────────────────────────────────────────────────────────

const idParam = (name = "id") => ({
  name,
  in: "path",
  required: true,
  schema: { type: "string" },
  description: "Mongo ObjectId",
});

const jsonBody = (ref) => ({
  required: true,
  content: { "application/json": { schema: { $ref: `#/components/schemas/${ref}` } } },
});

const okJson = (ref, isArray = false) => ({
  description: "OK",
  content: {
    "application/json": {
      schema: isArray
        ? { type: "array", items: { $ref: `#/components/schemas/${ref}` } }
        : { $ref: `#/components/schemas/${ref}` },
    },
  },
});

const okMessage = (example = "Success") => ({
  description: "OK",
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: { message: { type: "string", example } },
      },
    },
  },
});

const err = (description) => ({
  description,
  content: {
    "application/json": { schema: { $ref: "#/components/schemas/Error" } },
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Schemas
// ─────────────────────────────────────────────────────────────────────────────

const schemas = {
  Error: {
    type: "object",
    properties: { message: { type: "string", example: "Something went wrong" } },
  },

  // ── Auth / user ──
  LoginRequest: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email:    { type: "string", format: "email", example: "admin@warehouse.com" },
      password: { type: "string", example: "Admin@123" },
    },
  },
  LoginResponse: {
    type: "object",
    properties: {
      token: { type: "string", description: "JWT bearer token" },
      user:  { $ref: "#/components/schemas/UserPublic" },
    },
  },
  UserPublic: {
    type: "object",
    properties: {
      name:  { type: "string", example: "Alice" },
      email: { type: "string", format: "email", example: "alice@warehouse.com" },
      role:  { type: "string", enum: ["admin", "staff"], example: "staff" },
    },
  },
  SignupRequest: {
    type: "object",
    required: ["name", "email", "password", "token"],
    properties: {
      name:     { type: "string", example: "Alice" },
      email:    { type: "string", format: "email", example: "alice@warehouse.com" },
      password: { type: "string", example: "Aa1@aaaa" },
      token:    { type: "string", description: "Staff registration token", example: "abc123" },
    },
  },
  ValidateEmailResponse: {
    type: "object",
    properties: { exists: { type: "boolean", example: true } },
  },
  TokenGenerateRequest: {
    type: "object",
    required: ["email"],
    properties: { email: { type: "string", format: "email" } },
  },
  TokenGenerateResponse: {
    type: "object",
    properties: {
      message:     { type: "string", example: "Token sent to email" },
      devFallback: { type: "boolean", description: "True when email service is in dev fallback mode", example: false },
      token:       { type: "string", description: "Plaintext token (only set when devFallback=true)" },
    },
  },

  // ── Forgot password ──
  SendOtpRequest: {
    type: "object",
    required: ["email"],
    properties: { email: { type: "string", format: "email" } },
  },
  SendOtpResponse: {
    type: "object",
    properties: {
      sent:        { type: "string", example: "ok" },
      devFallback: { type: "boolean" },
      otp:         { type: "string", description: "Plaintext OTP (only set when devFallback=true)" },
    },
  },
  VerifyOtpRequest: {
    type: "object",
    required: ["email", "otp"],
    properties: {
      email: { type: "string", format: "email" },
      otp:   { type: "string", example: "123456" },
    },
  },
  VerifyOtpResponse: {
    type: "object",
    properties: {
      validated:  { type: "boolean", example: true },
      resetToken: { type: "string", description: "Short-lived token for /changePassword (only when validated=true)" },
    },
  },
  ChangePasswordRequest: {
    type: "object",
    required: ["resetToken", "password"],
    properties: {
      resetToken: { type: "string" },
      password:   { type: "string", description: "New plaintext password" },
    },
  },

  // ── Zone ──
  Zone: {
    type: "object",
    properties: {
      id:                 { type: "string", example: "65f1a2b3c4d5e6f7a8b9c0d1" },
      name:               { type: "string", example: "Cold storage" },
      maxcapacity:        { type: "integer", example: 1000 },
      currentcapacity:    { type: "integer", example: 400 },
      availablecapacity:  { type: "integer", description: "Virtual: maxcapacity - currentcapacity", example: 600 },
    },
  },
  ZoneCapacityStatus: {
    type: "object",
    properties: {
      zoneid:            { type: "string" },
      maxcapacity:       { type: "integer" },
      currentcapacity:   { type: "integer" },
      availablecapacity: { type: "integer" },
      status:            { type: "string", enum: ["OK", "FULL", "NEAR_FULL"] },
    },
  },

  // ── Category ──
  Category: {
    type: "object",
    properties: {
      _id:         { type: "string" },
      name:        { type: "string", example: "Dairy" },
      zoneid:      { type: "string" },
      description: { type: "string", example: "Refrigerated dairy products" },
    },
  },

  // ── Product / inventory ──
  InventoryBatch: {
    type: "object",
    properties: {
      _id:        { type: "string" },
      quantity:   { type: "integer", example: 50 },
      expirydate: { type: "string", format: "date-time", example: "2026-12-31T00:00:00.000Z" },
      price:      { type: "number", format: "float", example: 62.5 },
    },
  },
  Product: {
    type: "object",
    properties: {
      _id:         { type: "string" },
      name:        { type: "string", example: "Amul Milk 1L" },
      zoneid:      { type: "string" },
      categoryid:  { type: "string" },
      supplierids: { type: "array", items: { type: "string" } },
      description: { type: "string" },
      inventory:   { type: "array", items: { $ref: "#/components/schemas/InventoryBatch" } },
      createdAt:   { type: "string", format: "date-time" },
      updatedAt:   { type: "string", format: "date-time" },
    },
  },
  CreateProductRequest: {
    type: "object",
    required: ["name", "zoneid", "categoryid", "inventory"],
    properties: {
      name:        { type: "string" },
      zoneid:      { type: "string" },
      categoryid:  { type: "string" },
      supplierids: { type: "array", items: { type: "string" } },
      description: { type: "string" },
      inventory:   { type: "array", items: { $ref: "#/components/schemas/InventoryBatch" } },
    },
  },

  // ── Supplier ──
  Supplier: {
    type: "object",
    properties: {
      id:          { type: "string" },
      name:        { type: "string", example: "Acme Dairy" },
      contact:     { type: "string", example: "9876543210" },
      address:     { type: "string", example: "12 Main St, Bengaluru" },
      performance: { type: "string", example: "Good" },
      email:       { type: "string", format: "email" },
      zoneid:      { type: "string" },
      categoryid:  { type: "string" },
      active:      { type: "boolean", example: true },
      rating:      { type: "number", minimum: 1, maximum: 5, example: 4 },
      productids:  { type: "array", items: { type: "string" } },
    },
  },
  SupplierWithoutId: {
    type: "object",
    required: ["name", "contact", "address", "email", "zoneid", "categoryid"],
    properties: {
      name:        { type: "string" },
      contact:     { type: "string", minLength: 9, maxLength: 10 },
      address:     { type: "string", minLength: 5 },
      performance: { type: "string" },
      email:       { type: "string", format: "email" },
      zoneid:      { type: "string" },
      categoryid:  { type: "string" },
      active:      { type: "boolean" },
      rating:      { type: "number", minimum: 1, maximum: 5 },
      productids:  { type: "array", items: { type: "string" } },
    },
  },

  // ── Ticket ──
  Ticket: {
    type: "object",
    properties: {
      _id:               { type: "string" },
      productid:         { type: "string" },
      productName:       { type: "string" },
      requestedQuantity: { type: "integer" },
      createdAt:         { type: "string", format: "date-time" },
      status:            { type: "string", enum: ["PENDING", "APPROVED", "REJECTED"] },
      updatedat:         { type: "string", format: "date-time" },
      supplierId:        { type: "string" },
    },
  },
  CreateTicketRequest: {
    type: "object",
    required: ["productid", "productName", "requestedQuantity"],
    properties: {
      productid:         { type: "string" },
      productName:       { type: "string" },
      requestedQuantity: { type: "integer", minimum: 1 },
    },
  },
  ApproveTicketRequest: {
    type: "object",
    required: ["supplierId", "expirydate", "price"],
    properties: {
      supplierId: { type: "string" },
      expirydate: { type: "string", format: "date" },
      price:      { type: "number", format: "float" },
    },
  },

  // ── Sale ──
  Sale: {
    type: "object",
    properties: {
      id:          { type: "string" },
      productid:   { type: "string", nullable: true },
      productname: { type: "string", example: "Amul Milk 1L" },
      categoryid:  { type: "string", nullable: true },
      category:    { type: "string", nullable: true },
      quantity:    { type: "integer", example: 5 },
      avgprice:    { type: "number", format: "float", example: 62.5 },
      timestamp:   { type: "string", format: "date-time" },
    },
  },
  CreateSaleRequest: {
    type: "object",
    required: ["productname", "quantity"],
    properties: {
      productname: { type: "string", example: "Amul Milk 1L" },
      quantity:    { type: "integer", minimum: 1, example: 5 },
    },
  },

  // ── Activity ──
  Activity: {
    type: "object",
    properties: {
      _id:       { type: "string" },
      eventname: { type: "string", example: "Supplier Added" },
      eventdesc: { type: "string", example: "Acme Dairy has been added as a supplier" },
      timestamp: { type: "string", format: "date-time" },
    },
  },
  ActivityLogRequest: {
    type: "object",
    required: ["eventname", "eventdesc"],
    properties: {
      eventname: { type: "string" },
      eventdesc: { type: "string" },
      timestamp: { type: "string", format: "date-time" },
    },
  },

  // ── Dashboard / analytics aggregates ──
  ProductSummary: {
    type: "object",
    properties: {
      products: { type: "integer", example: 124 },
      quantity: { type: "integer", example: 5430 },
    },
  },
  ZonesSummary: {
    type: "object",
    properties: {
      totalZones:              { type: "integer" },
      totalMaximumCapacity:    { type: "integer" },
      totalCurrentCapacity:    { type: "integer" },
      totalAvailableCapacity:  { type: "integer" },
    },
  },
  TodaySalesSummary: {
    type: "object",
    properties: {
      date:           { type: "string", format: "date-time" },
      totalQuantity:  { type: "integer" },
      totalRevenue:   { type: "number", format: "float" },
    },
  },
  TicketSummary: {
    type: "object",
    properties: {
      count:   { type: "integer" },
      tickets: { type: "array", items: { $ref: "#/components/schemas/Ticket" } },
    },
  },
  RecentActivity: {
    type: "object",
    properties: {
      data: { type: "array", items: { $ref: "#/components/schemas/Activity" } },
    },
  },
  ExpiringProductSummary: {
    type: "object",
    properties: {
      count: { type: "integer" },
      expiringItems: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name:       { type: "string" },
            id:         { type: "string" },
            expirydate: { type: "string", format: "date-time" },
            quantity:   { type: "integer" },
          },
        },
      },
    },
  },
  DailyRevenue: {
    type: "object",
    properties: {
      dates:   { type: "array", items: { type: "string", format: "date-time" } },
      revenue: { type: "array", items: { type: "number", format: "float" } },
    },
  },
  StockInOut: {
    type: "object",
    properties: {
      dates:    { type: "array", items: { type: "string", format: "date-time" } },
      stockIn:  { type: "array", items: { type: "integer" } },
      stockOut: { type: "array", items: { type: "integer" } },
    },
  },
  CategoryDistributionItem: {
    type: "object",
    properties: {
      categoryName: { type: "string" },
      percentage:   { type: "number", format: "float" },
    },
  },
  CategoryAnalytic: {
    type: "object",
    properties: {
      productId:   { type: "string" },
      productName: { type: "string" },
      category:    { type: "string" },
      value:       { type: "number", format: "float" },
    },
  },
  ProductOverview: {
    type: "object",
    properties: {
      revenue:        { type: "number", format: "float" },
      revenuePrev:    { type: "number", format: "float" },
      unitsSold:      { type: "integer" },
      unitsSoldPrev:  { type: "integer" },
      avgPrice:       { type: "number", format: "float" },
      avgPricePrev:   { type: "number", format: "float" },
    },
  },
  ProductPerformanceData: {
    type: "object",
    properties: {
      productName: { type: "string" },
      revenue:     { type: "array", items: { type: "number", format: "float" }, description: "12 months (Jan-Dec)" },
      units:       { type: "array", items: { type: "integer" }, description: "12 months" },
      heatmap:     {
        type: "array",
        items: { type: "array", items: { type: "integer" } },
        description: "[12 months][7 weekdays]",
      },
    },
  },
  ProductDailySale: {
    type: "object",
    properties: {
      dates:    { type: "array", items: { type: "string", format: "date-time" } },
      quantity: { type: "array", items: { type: "integer" } },
    },
  },
  WeeklyCategorySales: {
    type: "object",
    properties: {
      dates:  { type: "array", items: { type: "string" } },
      series: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            data: { type: "array", items: { type: "number", format: "float" } },
          },
        },
      },
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Paths
// ─────────────────────────────────────────────────────────────────────────────

const t = (tag) => [tag];

const paths = {
  // ── Auth ──
  "/auth/login": {
    post: {
      tags: t("Auth"),
      summary: "Log in with email + password",
      security: [],
      requestBody: jsonBody("LoginRequest"),
      responses: {
        200: okJson("LoginResponse"),
        401: err("Invalid credentials"),
      },
    },
  },

  // ── User / signup / staff token ──
  "/user/Signup": {
    post: {
      tags: t("User"),
      summary: "Create a new staff account using a staff-registration token",
      security: [],
      requestBody: jsonBody("SignupRequest"),
      responses: {
        201: okMessage("Signup successful"),
        400: err("Validation error or invalid/expired token"),
      },
    },
  },
  "/user/validate-email": {
    get: {
      tags: t("User"),
      summary: "Check whether an account exists for the given email",
      security: [],
      parameters: [
        { name: "email", in: "query", required: true, schema: { type: "string", format: "email" } },
      ],
      responses: { 200: okJson("ValidateEmailResponse") },
    },
  },
  "/user/me": {
    get: {
      tags: t("User"),
      summary: "Return the currently authenticated user's profile",
      responses: {
        200: okJson("UserPublic"),
        401: err("Missing or invalid token"),
      },
    },
  },
  "/user/generate-staff-token": {
    post: {
      tags: t("User"),
      summary: "Generate a staff-registration token and email it",
      security: [],
      requestBody: jsonBody("TokenGenerateRequest"),
      responses: {
        200: okJson("TokenGenerateResponse"),
        400: err("Email already registered or invalid"),
      },
    },
  },
  "/user/resend-staff-token": {
    post: {
      tags: t("User"),
      summary: "Resend the staff-registration token for an email",
      security: [],
      requestBody: jsonBody("TokenGenerateRequest"),
      responses: {
        200: okJson("TokenGenerateResponse"),
        404: err("No prior token found for this email"),
      },
    },
  },

  // ── Forgot password ──
  "/forgotPassword/sendOtp": {
    post: {
      tags: t("Forgot password"),
      summary: "Send a one-time password to the user's email",
      security: [],
      requestBody: jsonBody("SendOtpRequest"),
      responses: {
        200: okJson("SendOtpResponse"),
        404: err("No account with that email"),
      },
    },
  },
  "/forgotPassword/verifyOtp": {
    post: {
      tags: t("Forgot password"),
      summary: "Verify the OTP and return a short-lived reset token",
      security: [],
      requestBody: jsonBody("VerifyOtpRequest"),
      responses: {
        200: okJson("VerifyOtpResponse"),
        400: err("OTP expired or invalid"),
      },
    },
  },
  "/forgotPassword/changePassword": {
    patch: {
      tags: t("Forgot password"),
      summary: "Change the password using a reset token from verifyOtp",
      security: [],
      requestBody: jsonBody("ChangePasswordRequest"),
      responses: {
        200: okMessage("Password updated"),
        401: err("Reset token expired or invalid"),
      },
    },
  },

  // ── Zones ──
  "/zones": {
    get: {
      tags: t("Zones"),
      summary: "List all zones (admin only)",
      responses: { 200: okJson("Zone", true) },
    },
  },
  "/zones/{id}": {
    get: {
      tags: t("Zones"),
      summary: "Get a single zone by id (admin only)",
      parameters: [idParam()],
      responses: { 200: okJson("Zone"), 404: err("Not found") },
    },
  },
  "/zones/{id}/capacity-status": {
    get: {
      tags: t("Zones"),
      summary: "Report whether a zone is OK / NEAR_FULL / FULL",
      parameters: [idParam()],
      responses: { 200: okJson("ZoneCapacityStatus"), 404: err("Not found") },
    },
  },
  "/zones/zone-supplier": {
    get: {
      tags: t("Zones"),
      summary: "Zones joined with their categories and suppliers (admin only)",
      responses: {
        200: {
          description: "OK",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: {
                  allOf: [
                    { $ref: "#/components/schemas/Zone" },
                    {
                      type: "object",
                      properties: {
                        categories: { type: "array", items: { $ref: "#/components/schemas/Category" } },
                        suppliers:  { type: "array", items: { $ref: "#/components/schemas/Supplier" } },
                      },
                    },
                  ],
                },
              },
            },
          },
        },
      },
    },
  },
  "/zones/zone-supplier/{zoneid}": {
    get: {
      tags: t("Zones"),
      summary: "Single zone joined with its categories and suppliers",
      parameters: [idParam("zoneid")],
      responses: { 200: okJson("Zone") },
    },
  },
  "/zones/ticket": {
    get: {
      tags: t("Zones"),
      summary: "List all zones (available to admin + staff for ticket flows)",
      responses: { 200: okJson("Zone", true) },
    },
  },
  "/zones/ticket/{id}": {
    get: {
      tags: t("Zones"),
      summary: "Get zone by id (admin + staff for ticket flows)",
      parameters: [idParam()],
      responses: { 200: okJson("Zone"), 404: err("Not found") },
    },
  },

  // ── Categories ──
  "/categories": {
    get: {
      tags: t("Categories"),
      summary: "List all categories (optionally scoped by zoneid)",
      parameters: [
        { name: "zoneid", in: "query", required: false, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Category", true) },
    },
  },
  "/categories/{id}": {
    get: {
      tags: t("Categories"),
      summary: "Get a single category by id",
      parameters: [idParam()],
      responses: { 200: okJson("Category"), 404: err("Not found") },
    },
  },
  "/categories/all": {
    get: {
      tags: t("Categories"),
      summary: "Lightweight list of all categories (id + name)",
      responses: { 200: okJson("Category", true) },
    },
  },
  "/categories/category-supplier": {
    get: {
      tags: t("Categories"),
      summary: "Categories joined with their suppliers (admin only)",
      parameters: [
        { name: "zoneid", in: "query", required: false, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Category", true) },
    },
  },
  "/categories/ticket": {
    get: {
      tags: t("Categories"),
      summary: "List categories (admin + staff for ticket flows)",
      responses: { 200: okJson("Category", true) },
    },
  },
  "/categories/ticket/{id}": {
    get: {
      tags: t("Categories"),
      summary: "Get category by id (admin + staff for ticket flows)",
      parameters: [idParam()],
      responses: { 200: okJson("Category") },
    },
  },

  // ── Products ──
  "/products": {
    get: {
      tags: t("Products"),
      summary: "List products (filterable by zoneid and/or categoryid)",
      parameters: [
        { name: "zoneid",     in: "query", required: false, schema: { type: "string" } },
        { name: "categoryid", in: "query", required: false, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Product", true) },
    },
    post: {
      tags: t("Products"),
      summary: "Create a new product (admin only)",
      requestBody: jsonBody("CreateProductRequest"),
      responses: {
        201: okJson("Product"),
        400: err("Validation error"),
        409: err("Zone capacity exceeded"),
      },
    },
  },
  "/products/{id}": {
    get: {
      tags: t("Products"),
      summary: "Get a single product by id (admin only)",
      parameters: [idParam()],
      responses: { 200: okJson("Product"), 404: err("Not found") },
    },
    patch: {
      tags: t("Products"),
      summary: "Update a product (admin only)",
      parameters: [idParam()],
      requestBody: jsonBody("Product"),
      responses: {
        200: okJson("Product"),
        409: err("Zone capacity exceeded"),
      },
    },
    delete: {
      tags: t("Products"),
      summary: "Delete a product (admin only)",
      parameters: [idParam()],
      responses: { 200: okMessage("Deleted") },
    },
  },
  "/products/{id}/batch/{batchId}": {
    delete: {
      tags: t("Products"),
      summary: "Remove a single inventory batch from a product",
      parameters: [idParam(), idParam("batchId")],
      responses: { 200: okMessage("Batch removed") },
    },
  },
  "/products/all": {
    get: {
      tags: t("Products"),
      summary: "Lightweight list of all products (id, name, category)",
      responses: {
        200: {
          description: "OK",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    _id:      { type: "string" },
                    name:     { type: "string" },
                    category: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  "/products/ticket": {
    get: {
      tags: t("Products"),
      summary: "List products (filterable by name/zone/category) for ticket flows",
      parameters: [
        { name: "name",       in: "query", required: false, schema: { type: "string" } },
        { name: "zoneid",     in: "query", required: false, schema: { type: "string" } },
        { name: "categoryid", in: "query", required: false, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Product", true) },
    },
  },
  "/products/ticket/{id}": {
    get: {
      tags: t("Products"),
      summary: "Get product by id (ticket flow)",
      parameters: [idParam()],
      responses: { 200: okJson("Product") },
    },
    patch: {
      tags: t("Products"),
      summary: "Patch a product (ticket flow)",
      parameters: [idParam()],
      requestBody: jsonBody("Product"),
      responses: { 200: okJson("Product") },
    },
  },

  // ── Suppliers ──
  "/suppliers": {
    get: {
      tags: t("Suppliers"),
      summary: "List suppliers (filterable by zoneid/categoryid)",
      parameters: [
        { name: "zoneid",     in: "query", required: false, schema: { type: "string" } },
        { name: "categoryid", in: "query", required: false, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Supplier", true) },
    },
    post: {
      tags: t("Suppliers"),
      summary: "Create a new supplier",
      requestBody: jsonBody("SupplierWithoutId"),
      responses: { 201: okJson("Supplier"), 400: err("Validation error") },
    },
  },
  "/suppliers/{supplierid}": {
    get: {
      tags: t("Suppliers"),
      summary: "Get a supplier by id",
      parameters: [idParam("supplierid")],
      responses: { 200: okJson("Supplier"), 404: err("Not found") },
    },
    put: {
      tags: t("Suppliers"),
      summary: "Replace a supplier's details",
      parameters: [idParam("supplierid")],
      requestBody: jsonBody("SupplierWithoutId"),
      responses: { 200: okJson("Supplier") },
    },
    delete: {
      tags: t("Suppliers"),
      summary: "Delete a supplier",
      parameters: [idParam("supplierid")],
      responses: { 200: okMessage("Deleted") },
    },
  },
  "/suppliers/{supplierid}/updaterating": {
    patch: {
      tags: t("Suppliers"),
      summary: "Update a supplier's rating (1-5)",
      parameters: [idParam("supplierid")],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["rating"],
              properties: { rating: { type: "number", minimum: 1, maximum: 5 } },
            },
          },
        },
      },
      responses: { 200: okJson("Supplier") },
    },
  },
  "/suppliers/supplierbycontact": {
    get: {
      tags: t("Suppliers"),
      summary: "Look up a supplier by contact number",
      parameters: [
        { name: "contact", in: "query", required: true, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Supplier") },
    },
  },
  "/suppliers/optimal": {
    get: {
      tags: t("Suppliers"),
      summary: "Best supplier to fulfil a stock request for a product (sorted by rating)",
      parameters: [
        { name: "productid", in: "query", required: true, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Supplier") },
    },
  },
  "/suppliers/getproductsbysupplierid": {
    get: {
      tags: t("Suppliers"),
      summary: "List products supplied by a given supplier",
      parameters: [
        { name: "supplierid", in: "query", required: true, schema: { type: "string" } },
      ],
      responses: { 200: okJson("Product", true) },
    },
  },
  "/suppliers/getroducts": {
    get: {
      tags: t("Suppliers"),
      summary: "Fetch products by supplier ids (multi-value query)",
      parameters: [
        {
          name: "ids",
          in: "query",
          required: true,
          schema: { type: "array", items: { type: "string" } },
          style: "form",
          explode: true,
        },
      ],
      responses: { 200: okJson("Product", true) },
    },
  },
  "/suppliers/sup_pro_match": {
    patch: {
      tags: t("Suppliers"),
      summary: "Match a product with one or more suppliers",
      parameters: [
        { name: "productid",   in: "query", required: true, schema: { type: "string" } },
        { name: "supplierids", in: "query", required: true, schema: { type: "array", items: { type: "string" } }, explode: true },
      ],
      responses: { 200: okMessage("Match recorded") },
    },
  },
  "/suppliers/sup_pro_remove_product": {
    patch: {
      tags: t("Suppliers"),
      summary: "Remove a product from the productids list of multiple suppliers",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                productid:   { type: "string" },
                supplierids: { type: "array", items: { type: "string" } },
              },
            },
          },
        },
      },
      responses: { 200: okMessage("Updated") },
    },
  },
  "/suppliers/sup_pro_remove_supplier": {
    patch: {
      tags: t("Suppliers"),
      summary: "Remove a supplier from the supplierids list of multiple products",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                supplierid:  { type: "string" },
                productids:  { type: "array", items: { type: "string" } },
              },
            },
          },
        },
      },
      responses: { 200: okMessage("Updated") },
    },
  },
  "/suppliers/ticket": {
    get: {
      tags: t("Suppliers"),
      summary: "List suppliers (ticket flow)",
      responses: { 200: okJson("Supplier", true) },
    },
  },
  "/suppliers/ticket/{id}": {
    get: {
      tags: t("Suppliers"),
      summary: "Get supplier by id (ticket flow)",
      parameters: [idParam()],
      responses: { 200: okJson("Supplier") },
    },
  },

  // ── Tickets ──
  "/tickets": {
    get: {
      tags: t("Tickets"),
      summary: "List all stock-request tickets (admin only)",
      responses: { 200: okJson("Ticket", true) },
    },
    post: {
      tags: t("Tickets"),
      summary: "Create a new stock-request ticket (admin + staff)",
      requestBody: jsonBody("CreateTicketRequest"),
      responses: {
        201: okJson("Ticket"),
        409: err("Zone capacity exceeded"),
      },
    },
  },
  "/tickets/{id}": {
    get: {
      tags: t("Tickets"),
      summary: "Get a single ticket",
      parameters: [idParam()],
      responses: { 200: okJson("Ticket"), 404: err("Not found") },
    },
    patch: {
      tags: t("Tickets"),
      summary: "Update fields on a ticket (status, supplierId, requestedQuantity, ...)",
      parameters: [idParam()],
      requestBody: jsonBody("Ticket"),
      responses: { 200: okJson("Ticket") },
    },
  },
  "/tickets/{id}/approve": {
    post: {
      tags: t("Tickets"),
      summary: "Approve a ticket - records supplier, expirydate and price",
      parameters: [idParam()],
      requestBody: jsonBody("ApproveTicketRequest"),
      responses: {
        200: okJson("Ticket"),
        409: err("Zone is full"),
      },
    },
  },
  "/tickets/{id}/disapprove": {
    post: {
      tags: t("Tickets"),
      summary: "Reject a ticket",
      parameters: [idParam()],
      responses: {
        200: {
          description: "OK",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  message: { type: "string" },
                  ticket:  { $ref: "#/components/schemas/Ticket" },
                },
              },
            },
          },
        },
      },
    },
  },
  "/tickets/check-stock": {
    post: {
      tags: t("Tickets"),
      summary: "Background check: auto-create tickets for low-stock products",
      responses: { 200: okMessage("Stock check complete") },
    },
  },

  // ── Sales ──
  "/sales": {
    get: {
      tags: t("Sales"),
      summary: "List all sales",
      responses: { 200: okJson("Sale", true) },
    },
    post: {
      tags: t("Sales"),
      summary: "Record a new sale (decrements oldest non-expired batches first)",
      requestBody: jsonBody("CreateSaleRequest"),
      responses: {
        201: okJson("Sale"),
        400: err("Validation error or insufficient stock"),
      },
    },
  },

  // ── Activity ──
  "/activity/log": {
    post: {
      tags: t("Activity"),
      summary: "Log an audit-trail activity event",
      requestBody: jsonBody("ActivityLogRequest"),
      responses: { 200: okMessage("Logged") },
    },
  },

  // ── Analytics ──
  "/analytics/categories/weekly-sales": {
    get: {
      tags: t("Analytics"),
      summary: "Weekly sales totals per category over the last N days",
      parameters: [
        { name: "days", in: "query", required: false, schema: { type: "integer", default: 30 } },
      ],
      responses: { 200: okJson("WeeklyCategorySales") },
    },
  },
  "/analytics/categories/{categoryid}/top-products": {
    get: {
      tags: t("Analytics"),
      summary: "Best- or worst-performing products in a category",
      parameters: [
        idParam("categoryid"),
        { name: "days", in: "query", required: true, schema: { type: "integer" } },
        { name: "type", in: "query", required: true, schema: { type: "string", enum: ["best", "worst"] } },
      ],
      responses: { 200: okJson("CategoryAnalytic", true) },
    },
  },
  "/analytics/categories/{categoryid}/daily-sales": {
    get: {
      tags: t("Analytics"),
      summary: "Daily revenue series for a single category",
      parameters: [
        idParam("categoryid"),
        { name: "days", in: "query", required: true, schema: { type: "integer" } },
      ],
      responses: { 200: okJson("DailyRevenue") },
    },
  },
  "/analytics/products/{productid}/daily-sales": {
    get: {
      tags: t("Analytics"),
      summary: "Daily quantity-sold series for a single product",
      parameters: [
        idParam("productid"),
        { name: "days", in: "query", required: true, schema: { type: "integer" } },
      ],
      responses: { 200: okJson("ProductDailySale") },
    },
  },
  "/analytics/products/{productid}/overview": {
    get: {
      tags: t("Analytics"),
      summary: "KPI overview for a product vs. the previous window",
      parameters: [
        idParam("productid"),
        { name: "days", in: "query", required: false, schema: { type: "integer", default: 30 } },
      ],
      responses: { 200: okJson("ProductOverview") },
    },
  },
  "/analytics/products/{productid}/performance": {
    get: {
      tags: t("Analytics"),
      summary: "12-month revenue/units + day-of-week heatmap for a product",
      parameters: [idParam("productid")],
      responses: { 200: okJson("ProductPerformanceData") },
    },
  },

  // ── Dashboard ──
  "/dashboard/productSummary": {
    get: {
      tags: t("Dashboard"),
      summary: "Total product count + total inventory units across all batches",
      responses: { 200: okJson("ProductSummary") },
    },
  },
  "/dashboard/todaySalesSummary": {
    get: {
      tags: t("Dashboard"),
      summary: "Total quantity + revenue for sales recorded today",
      responses: { 200: okJson("TodaySalesSummary") },
    },
  },
  "/dashboard/zonesSummary": {
    get: {
      tags: t("Dashboard"),
      summary: "Aggregate capacity stats across all zones",
      responses: { 200: okJson("ZonesSummary") },
    },
  },
  "/dashboard/ticketSummary": {
    get: {
      tags: t("Dashboard"),
      summary: "Pending tickets + count",
      responses: { 200: okJson("TicketSummary") },
    },
  },
  "/dashboard/recentActivity": {
    get: {
      tags: t("Dashboard"),
      summary: "Recent activity log entries (last N days)",
      parameters: [
        { name: "days", in: "query", required: false, schema: { type: "integer", default: 1 } },
      ],
      responses: { 200: okJson("RecentActivity") },
    },
  },
  "/dashboard/expiringProducts": {
    get: {
      tags: t("Dashboard"),
      summary: "Products with batches expiring in the next N days",
      parameters: [
        { name: "days", in: "query", required: false, schema: { type: "integer", default: 7 } },
      ],
      responses: { 200: okJson("ExpiringProductSummary") },
    },
  },
  "/dashboard/salesSummary": {
    get: {
      tags: t("Dashboard"),
      summary: "Daily revenue series for the last N days",
      parameters: [
        { name: "days", in: "query", required: false, schema: { type: "integer", default: 30 } },
      ],
      responses: { 200: okJson("DailyRevenue") },
    },
  },
  "/dashboard/stockInStockOut": {
    get: {
      tags: t("Dashboard"),
      summary: "Daily stock-in vs. stock-out series",
      responses: { 200: okJson("StockInOut") },
    },
  },
  "/dashboard/getCategoryDistrubitionByZoneId": {
    get: {
      tags: t("Dashboard"),
      summary: "Category distribution (by stock value) for a given zone",
      parameters: [
        { name: "zoneid", in: "query", required: true, schema: { type: "string" } },
      ],
      responses: { 200: okJson("CategoryDistributionItem", true) },
    },
  },
  "/dashboard/zones": {
    get: {
      tags: t("Dashboard"),
      summary: "Lightweight list of all zones (id + name)",
      responses: {
        200: {
          description: "OK",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id:   { type: "string" },
                    name: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Final OpenAPI definition
// ─────────────────────────────────────────────────────────────────────────────

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title:   "Inventory, Sales & Tickets API",
      version: "1.0.0",
      description:
        "Backend for the warehouse management system: auth, products, " +
        "zones, suppliers, sales, tickets, activity log, dashboard KPIs " +
        "and performance analytics.\n\n" +
        "All endpoints except `/auth/*`, `/user/Signup`, `/user/validate-email`, " +
        "`/user/generate-staff-token`, `/user/resend-staff-token` and " +
        "`/forgotPassword/*` require a JWT bearer token.",
    },
    servers: [
      { url: "http://localhost:4040", description: "Local dev" },
    ],
    tags: [
      { name: "Auth",            description: "Login" },
      { name: "User",            description: "Signup, profile, staff-registration tokens" },
      { name: "Forgot password", description: "OTP-based password reset flow" },
      { name: "Zones",           description: "Warehouse zones / storage areas" },
      { name: "Categories",      description: "Product categories" },
      { name: "Products",        description: "Products + inventory batches" },
      { name: "Suppliers",       description: "Supplier records and product mappings" },
      { name: "Tickets",         description: "Low-stock request approval workflow" },
      { name: "Sales",           description: "Point-of-sale records" },
      { name: "Activity",        description: "Audit-trail event log" },
      { name: "Analytics",       description: "Per-product / per-category analytics" },
      { name: "Dashboard",       description: "Dashboard KPI aggregates" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas,
    },
    // Default: all endpoints require bearer auth. Public endpoints override
    // this with `security: []` on their operation.
    security: [{ bearerAuth: [] }],
    paths,
  },
  // Left in place so JSDoc @swagger blocks in routes/controllers (if added
  // later) get merged in. The glob is fixed to resolve from the backend root.
  apis: ["./src/routes/*.js", "./src/controllers/**/*.js"],
};

export const swaggerSpec = swaggerJSDoc(options);

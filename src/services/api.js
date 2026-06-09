// src/services/api.js
import axios from 'axios'

const BASE_URL = 'http://localhost:3000/api'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// ── Request interceptor: attach JWT ──────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('erp_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error),
)

// ── Response interceptor: unwrap data + handle 401 ───────────────
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('erp_token')
      localStorage.removeItem('erp_user')
      window.location.href = '/login'
    }
    const msg =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Request failed'
    return Promise.reject(new Error(msg))
  },
)

export default api

// ── Auth ──────────────────────────────────────────────────────────
export const authApi = {
  login:   (data)  => api.post('/auth/login', data),
  me:      ()      => api.get('/auth/me'),
  register:(data)  => api.post('/auth/register', data),
}

// ── Users ─────────────────────────────────────────────────────────
export const usersApi = {
  list:    (p)  => api.get('/users', { params: p }),
  get:     (id) => api.get(`/users/${id}`),
  create:  (d)  => api.post('/users', d),
  update:  (id, d) => api.patch(`/users/${id}`, d),
  remove:  (id) => api.delete(`/users/${id}`),
}

// ── Roles & Permissions ───────────────────────────────────────────
export const rolesApi = {
  list:              ()      => api.get('/roles'),
  create:            (d)     => api.post('/roles', d),
  listPermissions:   (p)     => api.get('/permissions', { params: p }),
  createPermission:  (d)     => api.post('/permissions', d),
  assignPermissions: (d)     => api.post('/roles/assign-permissions', d),
  assignToUser:      (d)     => api.post('/roles/assign-to-user', d),
  userRoles:         (uid)   => api.get(`/users/${uid}/roles`),
}

// ── Organization ──────────────────────────────────────────────────
export const orgApi = {
  listCompanies:   ()    => api.get('/companies'),
  createCompany:   (d)   => api.post('/companies', d),
  getCompany:      (id)  => api.get(`/companies/${id}`),
  listBranches:    (p)   => api.get('/branches', { params: p }),
  createBranch:    (d)   => api.post('/branches', d),
  listDepts:       (p)   => api.get('/departments', { params: p }),
  createDept:      (d)   => api.post('/departments', d),
}

// ── Workflows ─────────────────────────────────────────────────────
export const workflowApi = {
  list:            (p)   => api.get('/workflows', { params: p }),
  create:          (d)   => api.post('/workflows', d),
  get:             (id)  => api.get(`/workflows/${id}`),
  addStep:         (id, d) => api.post(`/workflows/${id}/steps`, d),
  trigger:         (d)   => api.post('/workflows/trigger', d),
  listInstances:   (p)   => api.get('/workflows/instances', { params: p }),
  getStatus:       (id)  => api.get(`/workflows/instances/${id}/status`),
  approve:         (id, d) => api.post(`/workflows/instances/${id}/approve`, d),
  reject:          (id, d) => api.post(`/workflows/instances/${id}/reject`, d),
  myPending:       ()    => api.get('/workflows/instances/my-pending'),
}

// ── Finance — Accounts ────────────────────────────────────────────
export const accountsApi = {
  list:    (p)  => api.get('/accounts', { params: p }),
  create:  (d)  => api.post('/accounts', d),
  get:     (id) => api.get(`/accounts/${id}`),
  hierarchy: (companyId) => api.get('/accounts/hierarchy', { params: { companyId } }),
}

// ── Finance — Journals ────────────────────────────────────────────
export const journalsApi = {
  list:    (p)  => api.get('/journals', { params: p }),
  create:  (d)  => api.post('/journals', d),
  get:     (id) => api.get(`/journals/${id}`),
  post:    (id) => api.post(`/journals/${id}/post`),
}

// ── Finance — AR (Customers + Invoices) ───────────────────────────
export const arApi = {
  listCustomers:  (p)   => api.get('/customers', { params: p }),
  createCustomer: (d)   => api.post('/customers', d),
  getCustomer:    (id)  => api.get(`/customers/${id}`),
  listInvoices:   (p)   => api.get('/invoices', { params: p }),
  createInvoice:  (d)   => api.post('/invoices', d),
  getInvoice:     (id)  => api.get(`/invoices/${id}`),
  postInvoice:    (id)  => api.post(`/invoices/${id}/post`),
}

// ── Finance — AP (Vendors + Bills) ───────────────────────────────
export const apApi = {
  listVendors:  (p)  => api.get('/vendors', { params: p }),
  createVendor: (d)  => api.post('/vendors', d),
  listBills:    (p)  => api.get('/bills', { params: p }),
  createBill:   (d)  => api.post('/bills', d),
  postBill:     (id) => api.post(`/bills/${id}/post`),
}

// ── Finance — Payments ────────────────────────────────────────────
export const paymentsApi = {
  list:   (p) => api.get('/payments', { params: p }),
  create: (d) => api.post('/payments', d),
}

// ── Finance — Reports ─────────────────────────────────────────────
export const reportsApi = {
  trialBalance: (p) => api.get('/reports/trial-balance', { params: p }),
  balanceSheet: (p) => api.get('/reports/balance-sheet', { params: p }),
  profitLoss:   (p) => api.get('/reports/profit-loss', { params: p }),
  arAging:      (p) => api.get('/reports/ar-aging', { params: p }),
}

// ── Inventory ─────────────────────────────────────────────────────
export const inventoryApi = {
  listProducts:    (p)  => api.get('/products', { params: p }),
  createProduct:   (d)  => api.post('/products', d),
  listWarehouses:  (p)  => api.get('/warehouses', { params: p }),
  createWarehouse: (d)  => api.post('/warehouses', d),
  goodsReceipt:    (d)  => api.post('/stock-moves/goods-receipt', d),
  delivery:        (d)  => api.post('/stock-moves/delivery', d),
  transfer:        (d)  => api.post('/stock-moves/transfer', d),
  adjustment:      (d)  => api.post('/stock-moves/adjustment', d),
  listMoves:       (p)  => api.get('/stock-moves', { params: p }),
  stockBalance:    (p)  => api.get('/stock/balance', { params: p }),
  stockLedger:     (p)  => api.get('/stock/ledger', { params: p }),
  valuation:       (p)  => api.get('/stock/valuation', { params: p }),
  listUoM:         (p)  => api.get('/uom', { params: p }),
  createUoM:       (d)  => api.post('/uom', d),
  addLocation:     (id, d) => api.post(`/warehouses/${id}/locations`, d),
}

// ── Procurement ───────────────────────────────────────────────────
export const procurementApi = {
  // Vendors
  listVendorProfiles:  (p)  => api.get('/vendors', { params: p }),
  createVendorProfile: (d)  => api.post('/vendors', d),
  approveVendor:       (id) => api.post(`/vendors/${id}/approve`),
  // PR
  listPRs:     (p)  => api.get('/pr', { params: p }),
  createPR:    (d)  => api.post('/pr', d),
  submitPR:    (id) => api.post(`/pr/${id}/submit`),
  approvePR:   (id) => api.post(`/pr/${id}/approve`),
  rejectPR:    (id, reason) => api.post(`/pr/${id}/reject`, { reason }),
  // RFQ
  listRFQs:    (p)  => api.get('/rfq', { params: p }),
  createRFQ:   (d)  => api.post('/rfq', d),
  sendRFQ:     (id) => api.post(`/rfq/${id}/send`),
  addVendor:   (id, vendorId) => api.post(`/rfq/${id}/add-vendor`, { vendorId }),
  submitQuote: (id, d) => api.post(`/rfq/${id}/submit-quote`, d),
  rfqComparison: (id) => api.get(`/rfq/${id}/comparison`),
  awardRFQ:    (id, d) => api.post(`/rfq/${id}/award`, d),
  // PO
  listPOs:     (p)  => api.get('/po', { params: p }),
  createPO:    (d)  => api.post('/po', d),
  approvePO:   (id) => api.post(`/po/${id}/approve`),
  // GRN
  listGRNs:    (p)  => api.get('/grn', { params: p }),
  createGRN:   (d)  => api.post('/grn', d),
  postGRN:     (id, d) => api.post(`/grn/${id}/post`, d),
  // Bills
  listBills:   (p)  => api.get('/procurement-bills', { params: p }),
  createBill:  (d)  => api.post('/procurement-bills', d),
  matchBill:   (id) => api.post(`/procurement-bills/${id}/match`),
  postBill:    (id, d) => api.post(`/procurement-bills/${id}/post`, d),
}

// ── Audit Logs ────────────────────────────────────────────────────
export const auditApi = {
  list:     (p) => api.get('/audit-logs', { params: p }),
  entity:   (id, entityName) => api.get(`/audit-logs/entity/${id}`, { params: { entityName } }),
  user:     (id, p) => api.get(`/audit-logs/user/${id}`, { params: p }),
  summary:  (p) => api.get('/audit-logs/summary', { params: p }),
  login:    (p) => api.get('/login-logs', { params: p }),
  system:   (p) => api.get('/system-logs', { params: p }),
}

// ── Analytics / BI ────────────────────────────────────────────────
export const analyticsApi = {
  executive:    (p) => api.get('/dashboard/executive',   { params: p }),
  finance:      (p) => api.get('/dashboard/finance',     { params: p }),
  inventory:    (p) => api.get('/dashboard/inventory',   { params: p }),
  procurement:  (p) => api.get('/dashboard/procurement', { params: p }),
  manufacturing:(p) => api.get('/dashboard/manufacturing', { params: p }),
  hr:           (p) => api.get('/dashboard/hr',          { params: p }),
  maintenance:  (p) => api.get('/dashboard/maintenance', { params: p }),
  alerts:       (p) => api.get('/dashboard/alerts',      { params: p }),
  kpis:         (p) => api.get('/kpis',                  { params: p }),
  kpisLatest:   (p) => api.get('/kpis/latest',           { params: p }),
  kpiHistory:   (id, limit) => api.get(`/kpis/${id}/history`, { params: { limit } }),
  seedKpis:     (companyId) => api.post('/kpis/seed', { companyId }),
  aggregate:    (companyId) => api.post('/analytics/aggregate/all', { companyId }),
  exportExcel:  (p) => api.get('/reports/export/excel', { params: p }),
  availableReports: () => api.get('/reports/export/available'),
}
// ── Currency / FX ────────────────────────────────────────────────
export const currencyApi = {
  seed:          ()    => api.post('/currencies/seed'),
  list:          ()    => api.get('/currencies'),
  create:        (d)   => api.post('/currencies', d),
  getSettings:   (cId) => api.get(`/currency-settings/${cId}`),
  saveSettings:  (d)   => api.post('/currency-settings', d),
  upsertSettings:(d)   => api.post('/currency-settings', d),  // alias
  listRates:     (cId) => api.get('/exchange-rates', { params: { companyId: cId } }),
  setRate:       (d)   => api.post('/exchange-rates', d),
  convert:       (p)   => api.get('/exchange-rates/convert', { params: p }),
  rateHistory:   (p)   => api.get('/exchange-rates/history', { params: p }),
  fxReport:      (p)   => api.get('/fx/report', { params: p }),
  fxExposure:    (cId) => api.get('/reports/multicurrency/fx-exposure', { params: { companyId: cId } }),
  mcTrialBalance:(p)   => api.get('/reports/multicurrency/trial-balance', { params: p }),
}

// ── Gateway / Integration Hub ─────────────────────────────────────
// ── Gateway / Integration Hub ─────────────────────────────────────
export const gatewayApi = {
  // API Clients
  listClients:    (p)   => api.get('/api-clients', { params: p }),
  createClient:   (d)   => api.post('/api-clients', d),
  rotateKey:      (id)  => api.post(`/api-clients/${id}/rotate-key`),
  apiStats:       (p)   => api.get('/api-clients/stats', { params: p }),
  // Webhooks
  listWebhooks:   (p)   => api.get('/webhooks', { params: p }),
  createWebhook:  (d)   => api.post('/webhooks', d),
  testWebhook:    (id)  => api.post(`/webhooks/${id}/test`),
  getDeliveries:  (id)  => api.get(`/webhooks/${id}/deliveries`),
  availableEvents:()    => api.get('/webhooks/events'),
  // Notifications
  listTemplates:  (p)   => api.get('/notifications/templates', { params: p }),
  createTemplate: (d)   => api.post('/notifications/templates', d),
  sendNotif:      (d)   => api.post('/notifications/send', d),
  listNotifs:     (p)   => api.get('/notifications', { params: p }),
  seedNotifTemplates: (cId) => api.post('/notifications/templates/seed', { companyId: cId }),
  getPending:     (p)   => api.get('/notifications/pending', { params: p }),
  // Payments
  listTxns:       (p)   => api.get('/payments', { params: p }),
  initPayment:    (d)   => api.post('/payments/initiate', d),
  reconcile:      (d)   => api.post('/payments/reconcile', d),
  getPaymentStats:(p)   => api.get('/payments/stats', { params: p }),
  // IoT / Devices
  listDevices:    (p)   => api.get('/devices', { params: p }),
  registerDevice: (d)   => api.post('/devices', d),
  getTelemetry:   (p)   => api.get('/devices/telemetry', { params: p }),
  sendCommand:    (id,d)=> api.post(`/devices/${id}/command`, d),
  activateDevice: (id)  => api.patch(`/devices/${id}/activate`),
  deviceStats:    (p)   => api.get('/devices/stats', { params: p }),
  deactivateWH:   (id)  => api.patch(`/webhooks/${id}/deactivate`),
  revokeClient:   (id)  => api.delete(`/api-clients/${id}`),
  integrationLogs:(p)   => api.get('/api-clients/logs', { params: p }),
}

// ── Platform Admin ────────────────────────────────────────────────
export const platformApi = {
  // Tenants
  listTenants:      (p)   => api.get('/tenants', { params: p }),
  createTenant:     (d)   => api.post('/tenants', d),
  seedModules:      ()    => api.post('/tenants/seed-modules'),
  activateModule:   (d)   => api.post('/tenant-modules/activate', d),
  listModules:      (p)   => api.get('/tenant-modules', { params: p }),
  markOnboarded:    (id)  => api.patch(`/tenants/${id}/onboarded`),
  // Dynamic Fields
  listFields:       (p)   => api.get('/dynamic-fields', { params: p }),
  createField:      (d)   => api.post('/dynamic-fields', d),
  deleteField:      (id)  => api.delete(`/dynamic-fields/${id}`),
  // Document Templates
  listDocTemplates: (p)   => api.get('/document-templates', { params: p }),
  createDocTemplate:(d)   => api.post('/document-templates', d),
  // Branding
  getBranding:      (cId) => api.get(`/branding/${cId}`),
  upsertBranding:   (d)   => api.post('/branding', d),
  // System Settings
  getSettings:      (cId) => api.get(`/system-settings/${cId}`),
  getAllSettings:    (cId) => api.get('/system-settings', { params: { companyId: cId } }),
  upsertSetting:    (d)   => api.post('/system-settings', d),
  // Portal Access
  listPortalAccess: (p)   => api.get('/portals', { params: p }),
  createPortalAccess:(d)  => api.post('/portals', d),
  revokePortal:     (id)  => api.delete(`/portals/${id}`),
  bulkSettings:     (d)   => api.post('/system-settings/bulk', d),
  deactivateModule: (d)   => api.post('/tenant-modules/deactivate', d),
  getModuleStatus:  (p)   => api.get('/tenant-modules/status', { params: p }),
}

// ── HR Governance (Phase 14) ──────────────────────────────────────
export const hrmApi = {
  // Recruitment
  listJobs:        (p)     => api.get('/recruitment/jobs', { params: p }),
  createJob:       (d)     => api.post('/recruitment/jobs', d),
  getJob:          (id)    => api.get(`/recruitment/jobs/${id}`),
  updateJobStatus: (id,s)  => api.patch(`/recruitment/jobs/${id}/status`, { status: s }),
  getPipeline:     (p)     => api.get('/recruitment/jobs/pipeline', { params: p }),
  // Candidates
  addCandidate:    (d)     => api.post('/recruitment/candidates', d),
  moveCandidate:   (id,d)  => api.patch(`/recruitment/candidates/${id}/move`, d),
  makeOffer:       (id,d)  => api.post(`/recruitment/candidates/${id}/offer`, d),
  // Interviews
  scheduleInterview: (d)   => api.post('/recruitment/interviews', d),
  recordFeedback:  (id,d)  => api.patch(`/recruitment/interviews/${id}/feedback`, d),
  // Onboarding
  createOnboardingTemplate: (d) => api.post('/onboarding/templates', d),
  listOnboardingTemplates:  (cId) => api.get('/onboarding/templates', { params: { companyId: cId } }),
  startOnboarding: (d)     => api.post('/onboarding/start', d),
  getOnboardingTasks: (eId) => api.get('/onboarding/tasks', { params: { employeeId: eId } }),
  getOnboardingProgress: (eId) => api.get('/onboarding/progress', { params: { employeeId: eId } }),
  updateOnboardingTask: (id,d) => api.patch(`/onboarding/tasks/${id}`, d),
  // Performance
  listCycles:      (cId)   => api.get('/performance/cycles', { params: { companyId: cId } }),
  createCycle:     (d)     => api.post('/performance/cycles', d),
  listPerfTemplates: (cId) => api.get('/performance/templates', { params: { companyId: cId } }),
  createPerfTemplate: (d)  => api.post('/performance/templates', d),
  initiateReviews: (d)     => api.post('/performance/reviews/initiate', d),
  selfSubmit:      (id,d)  => api.post(`/performance/reviews/${id}/self-submit`, d),
  managerSubmit:   (id,d)  => api.post(`/performance/reviews/${id}/manager-submit`, d),
  getEmployeeReviews: (p)  => api.get('/performance/reviews', { params: p }),
  getCycleReviews: (id)    => api.get(`/performance/cycles/${id}/reviews`),
  // Movements
  listMovements:   (p)     => api.get('/employee-movements', { params: p }),
  createMovement:  (d)     => api.post('/employee-movements', d),
  approveMovement: (id)    => api.post(`/employee-movements/${id}/approve`),
  implementMovement: (id)  => api.post(`/employee-movements/${id}/implement`),
  // Disciplinary
  listCases:       (p)     => api.get('/disciplinary-cases', { params: p }),
  createCase:      (d)     => api.post('/disciplinary-cases', d),
  issueChargeSheet: (id,d) => api.post(`/disciplinary-cases/${id}/charge-sheet`, d),
  scheduleHearing: (d)     => api.post('/disciplinary-cases/hearings', d),
  resolveCase:     (id,d)  => api.post(`/disciplinary-cases/${id}/resolve`, d),
  // Recognition
  listRecognitions: (p)    => api.get('/recognitions', { params: p }),
  nominate:         (d)    => api.post('/recognitions', d),
  approveRecognition: (id) => api.post(`/recognitions/${id}/approve`),
  announceRecognition: (id) => api.post(`/recognitions/${id}/announce`),
  getLeaderboard:   (cId)  => api.get('/recognitions/leaderboard', { params: { companyId: cId } }),
  // Payroll Components
  listComponents:   (p)    => api.get('/payroll-components', { params: p }),
  createComponent:  (d)    => api.post('/payroll-components', d),
  seedComponents:   (cId)  => api.post('/payroll-components/seed', { companyId: cId }),
  computePay:       (p)    => api.get('/payroll-components/compute', { params: p }),
  // Tax Rules
  listTaxRules:     (cId)  => api.get('/tax-rules', { params: { companyId: cId } }),
  createTaxRule:    (d)    => api.post('/tax-rules', d),
  seedNigeriaRules: (cId)  => api.post('/tax-rules/seed-nigeria', { companyId: cId }),
  // Salary Structures
  listSalaryStructures: (cId) => api.get('/salary-structures', { params: { companyId: cId } }),
  createSalaryStructure: (d)  => api.post('/salary-structures', d),
  listIncrements:   (p)    => api.get('/salary-structures/increments', { params: p }),
  // Training
  listTrainingPrograms: (cId) => api.get('/training-programs', { params: { companyId: cId } }),
  createTraining:   (d)    => api.post('/training-programs', d),
  enroll:           (d)    => api.post('/training-programs/enroll', d),
  completeTraining: (id,d) => api.post(`/training-programs/enrollments/${id}/complete`, d),
  listCertifications: (p)  => api.get('/training-programs/certifications', { params: p }),
  expiringCerts:    (p)    => api.get('/training-programs/certifications/expiring', { params: p }),
  // HR Policies
  listPolicies:     (p)    => api.get('/hr-policies', { params: p }),
  createPolicy:     (d)    => api.post('/hr-policies', d),
  publishPolicy:    (id)   => api.post(`/hr-policies/${id}/publish`),
  acknowledgePolicy: (id,d) => api.post(`/hr-policies/${id}/acknowledge`, d),
  pendingAcknowledgments: (p) => api.get('/hr-policies/pending-acknowledgments', { params: p }),
  // Employee Documents
  listDocs:         (p)    => api.get('/employee-documents', { params: p }),
  uploadDoc:        (d)    => api.post('/employee-documents', d),
  expiringDocs:     (p)    => api.get('/employee-documents/expiring', { params: p }),
  archiveDoc:       (id)   => api.patch(`/employee-documents/${id}/archive`),
}

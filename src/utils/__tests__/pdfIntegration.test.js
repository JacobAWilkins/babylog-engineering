import { generatePDFReport, generateMedicalReportPDF } from '../reportGenerator'
import { generateDoctorVisitPDF } from '../doctorReportGenerator'
import DOMPurify from 'dompurify'

// Use the actual serializer here. Other suites keep their lightweight jsPDF mock.
jest.mock('jspdf', () => {
  const { TextEncoder, TextDecoder } = require('node:util')
  Object.assign(globalThis, { TextEncoder, TextDecoder })
  return jest.requireActual('jspdf/dist/jspdf.node.min.js').jsPDF
})

const name = 'Fictional (Example)'
const range = { startDate: '2025-03-01', endDate: '2025-03-07' }
const activities = [{ date: '2025-03-03', type: 'feeding', amount: 100 }]

test.each([
  ['activity', () => generatePDFReport(activities, name, range)],
  ['medical', () => generateMedicalReportPDF(name, {}, activities)],
  ['visit', () => generateDoctorVisitPDF({
    babyName: name, babyBirthDate: '2025-01-01', babyGender: 'girl',
    visitDate: range.endDate, dateRange: range, selectedSections: {}, activities,
  })],
])('%s report serializes the display name as escaped PDF text', (_, generate) => {
  const data = generate().output()
  expect(data).toMatch(/^%PDF-/)
  expect(data).toContain('Fictional \\(Example\\)')
  expect(data.trim()).toMatch(/%%EOF$/)
})

// Dependency smoke test only. BabyLog's reports use text, not the HTML plugin.
test('the installed HTML sanitizer preserves text and strips active attributes', () => {
  expect(DOMPurify.sanitize('<b onclick="unused()">Example</b>')).toBe('<b>Example</b>')
})

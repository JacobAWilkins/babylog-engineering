// Mock for jsPDF in tests
export default class jsPDF {
  constructor() {
    this.content = []
  }

  text(text, x, y) {
    this.content.push({ text, x, y })
  }

  setFontSize(size) {
    this.fontSize = size
  }

  setFont(font, style) {
    this.font = font
    this.fontStyle = style
  }

  addPage() {
    this.content.push({ type: 'page-break' })
  }

  save(filename) {
    this.savedAs = filename
  }

  setTextColor(r, g, b) {
    this.textColor = { r, g, b }
  }

  setLineWidth(width) {
    this.lineWidth = width
  }

  line(x1, y1, x2, y2) {
    this.content.push({ type: 'line', x1, y1, x2, y2 })
  }
}

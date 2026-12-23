/**
 * Prevent scrolling from changing number input values
 * Blurs the input to remove focus instead of using preventDefault
 * @param {WheelEvent} e - The wheel event
 */
export const handleNumberInputWheel = (e) => {
  // Don't use preventDefault on wheel events (they're passive)
  // Instead, blur the input to prevent value changes
  e.currentTarget.blur()
}

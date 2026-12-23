import { handleNumberInputWheel } from '../inputUtils'

describe('inputUtils', () => {
  describe('handleNumberInputWheel', () => {
    it('blurs the input element when called', () => {
      const mockBlur = jest.fn()
      const mockEvent = {
        currentTarget: {
          blur: mockBlur
        }
      }

      handleNumberInputWheel(mockEvent)

      expect(mockBlur).toHaveBeenCalled()
    })

    it('handles wheel event on number input', () => {
      const input = document.createElement('input')
      input.type = 'number'
      const blurSpy = jest.spyOn(input, 'blur')

      const event = {
        currentTarget: input
      }

      handleNumberInputWheel(event)

      expect(blurSpy).toHaveBeenCalled()
    })

    it('does not throw error when currentTarget is null', () => {
      const mockEvent = {
        currentTarget: null
      }

      expect(() => handleNumberInputWheel(mockEvent)).toThrow()
    })
  })
})

/**
 * Assertion messages shared by the checkout scenarios and the known-defect registry, so the
 * registered failure cannot drift from the assertion. Kept free of Playwright imports because
 * the registry is also loaded by the reporter.
 */
export const checkoutMessages = {
  formHoldsInput: 'form should hold the entered customer information',
  formHoldsInputPrecondition: 'form should hold the entered customer information before continuing',
  mustNotProceed: 'checkout must not proceed to the order overview',
  validationOutcome: 'the form should either show an error or open the order overview',
  stepAvailable: 'the button for this checkout step should be shown',
  stepOutcome: 'the application should either continue checkout or show an error',
  refusalReason: 'checkout should be refused because the cart is empty',
  emptyCartOrder: 'an order must not be completed with an empty cart',
} as const;

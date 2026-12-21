/**
 * Assertion messages shared by the checkout scenarios and the known-defect registry, so the
 * registered failure cannot drift from the assertion. Kept free of Playwright imports because
 * the registry is also loaded by the reporter.
 */
export const checkoutMessages = {
  formHoldsInput: 'form should hold the entered customer information',
  formHoldsInputPrecondition: 'form should hold the entered customer information before continuing',
  mustNotProceed: 'checkout must not proceed to the order overview',
  emptyCartOrder: 'an order must not be completed with an empty cart',
} as const;

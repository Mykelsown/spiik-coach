/** ?mock=busy in the address shows that error. It only does anything in mock mode. */
export function mockScenario(): string | null {
  return new URLSearchParams(window.location.search).get("mock");
}

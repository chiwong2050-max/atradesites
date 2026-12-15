it('allows again after the window passes', async () => {
  const key = `test-expiry-${Math.random()}`;
  expect(rateLimit(key, 1, 5)).toBe(true);
  expect(rateLimit(key, 1, 5)).toBe(false);
  await new Promise((r) => setTimeout(r, 10));
  expect(rateLimit(key, 1, 5)).toBe(true);
});

// Regression runs can target the live game. Keep their simulated players
// out of UsageAnalytics, including reloads and new pages in the same context.
export async function isolateAnalytics(page) {
  const session = crypto.randomUUID()
  await page
    .context()
    .route('**/buttie-rp/api/analytics/*', (route) =>
      route.fulfill({ json: route.request().url().endsWith('/session') ? { session } : { ok: true } }),
    )
}

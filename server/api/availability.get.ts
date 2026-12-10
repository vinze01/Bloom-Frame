export default defineEventHandler(async (event) => {
  const { config, publishing, checkout } = deployment(event)
  let adFree = false
  let verified = true
  try {
    adFree = await hasEntitlement(event)
  } catch {
    verified = false
  }
  return {
    publishing,
    checkout,
    adFree,
    ads:
      verified &&
      !adFree &&
      config.adsEnabled &&
      /^ca-pub-\d+$/.test(config.adsClient) &&
      /^\d+$/.test(config.adsJournalSlot)
        ? { client: config.adsClient, journal: config.adsJournalSlot }
        : null,
  }
})

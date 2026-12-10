export default defineEventHandler((event) => {
  const { publishing, localOrigin } = deployment(event)
  return { publishing, local: localOrigin }
})

export const avatarUrl = (key) => {
  const filename = key || 'default'
  return `/avatars/${filename.endsWith('.png') ? filename : `${filename}.png`}`
}

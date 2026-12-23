import { useEffect, useState } from 'react'
import { getSignedUrl } from './storageService'

export function usePhotoSource(photo) {
  const path = photo?.storagePath
  const [link, setLink] = useState(null)
  useEffect(() => {
    if (!path) return
    let active = true
    const refresh = async () => {
      const url = await getSignedUrl(path)
      if (active) setLink({ path, url })
    }
    refresh()
    const timer = setInterval(refresh, 240000)
    return () => { active = false; clearInterval(timer) }
  }, [path])
  if (path) return (link?.path === path && link.url) || photo.thumbnail || undefined
  return typeof photo === 'string' ? photo : photo?.image || photo?.url
}

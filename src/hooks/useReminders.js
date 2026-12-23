import { useEffect } from 'react'
import { scheduleFeedingReminder, scheduleDiaperReminder, scheduleBedtimeReminder } from '../utils/notifications'

export default function useReminders(enabled, settings, baby) {
  const activities = baby?.activities
  const babyId = baby?.id

  useEffect(() => {
    if (!enabled || !settings.enabled || babyId == null) return

    const latest = type => activities?.filter(activity => activity.type === type)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0]
    const feeding = latest('feeding')
    const diaper = latest('diaper')
    const feedingTimer = feeding && settings.feeding.enabled
      ? scheduleFeedingReminder(feeding, settings, () => console.log('Feeding reminder triggered'))
      : null
    const diaperTimer = diaper && settings.diaper.enabled
      ? scheduleDiaperReminder(diaper, settings, () => console.log('Diaper reminder triggered'))
      : null
    const bedtimeTimer = settings.sleep.enabled && settings.sleep.bedtimeReminder
      ? scheduleBedtimeReminder(settings, () => console.log('Bedtime reminder triggered'))
      : null

    return () => {
      clearTimeout(feedingTimer)
      clearTimeout(diaperTimer)
      clearInterval(bedtimeTimer)
    }
  }, [enabled, settings, babyId, activities])
}

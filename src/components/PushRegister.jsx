import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { supabase } from '../lib/supabase'

export default function PushRegister() {
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return

    PushNotifications.addListener('registration', async (token) => {
      alert('Token ricevuto: ' + token.value.substring(0, 20) + '...')
      
      const { error } = await supabase.from('push_tokens').upsert({
        token: token.value,
        platform: 'android',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'token' })

      if (error) {
        alert('Errore salvataggio: ' + error.message)
      } else {
        alert('Token salvato!')
      }
    })

    PushNotifications.addListener('registrationError', (err) => {
      alert('Errore registrazione: ' + JSON.stringify(err))
    })

    PushNotifications.requestPermissions().then((result) => {
      if (result.receive === 'granted') {
        PushNotifications.register()
      }
    })
  }, [])

  return null
}
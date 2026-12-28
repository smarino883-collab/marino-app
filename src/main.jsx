import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { supabase } from './lib/supabase'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (Capacitor.getPlatform() === 'android') {
  PushNotifications.addListener('registration', async (token) => {
    const { error } = await supabase.from('push_tokens').upsert({
      token: token.value,
      platform: 'android',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'token' })
    if (error) console.error(error)
  })

  PushNotifications.requestPermissions().then((result) => {
    if (result.receive === 'granted') {
      PushNotifications.register()
    }
  })
}
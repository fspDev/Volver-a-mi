import { getToken } from 'firebase/messaging';
import { messagingPromise } from '../lib/firebase';
import { firebaseService } from './firebaseService';

let swRegistration: ServiceWorkerRegistration | null = null;

async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  if (swRegistration) return swRegistration;
  try {
    // Usa BASE_URL de Vite para que funcione tanto en local como en GitHub Pages
    swRegistration = await navigator.serviceWorker.register(
      `${import.meta.env.BASE_URL}firebase-messaging-sw.js`
    );
    return swRegistration;
  } catch (err) {
    console.error('Error registrando service worker:', err);
    return null;
  }
}

export const notificationService = {
  requestPermission: async () => {
    if (!('Notification' in window)) {
      console.log('Este navegador no soporta notificaciones de escritorio');
      return false;
    }
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  },

  registerFCMToken: async (userId: string): Promise<void> => {
    try {
      const messaging = await messagingPromise;
      if (!messaging) return;
      const vapidKey = import.meta.env.VITE_VAPID_KEY;
      if (!vapidKey) return;
      const registration = await getServiceWorkerRegistration();
      if (!registration) return;
      const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
      if (token) {
        await firebaseService.updateUser(userId, { fcm_token: token });
      }
    } catch (err) {
      console.error('Error registrando token FCM:', err);
    }
  },

  sendNotification: async (title: string, options?: NotificationOptions) => {
    if (Notification.permission !== 'granted') return;
    const registration = await getServiceWorkerRegistration();
    if (registration) {
      registration.showNotification(title, {
        icon: `${import.meta.env.BASE_URL}flower-icon.png`,
        badge: `${import.meta.env.BASE_URL}flower-icon.png`,
        ...options,
      });
    } else {
      new Notification(title, options);
    }
  },

  getPermissionStatus: () => {
    return 'Notification' in window ? Notification.permission : 'unsupported';
  },
};

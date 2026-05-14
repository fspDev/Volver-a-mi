import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

const DB_ID = 'ai-studio-776d3fbc-d255-4a2a-b6af-a6adef0df6f0';

async function getAllTokens(): Promise<string[]> {
  const snapshot = await db.collection('users').get();
  const tokens: string[] = [];
  snapshot.forEach(doc => {
    const token = doc.data().fcm_token as string | undefined;
    if (token) tokens.push(token);
  });
  return tokens;
}

async function getGroupTokens(areaOfWork: string): Promise<string[]> {
  const snapshot = await db.collection('users')
    .where('areas_of_work', 'array-contains', areaOfWork)
    .get();
  const tokens: string[] = [];
  snapshot.forEach(doc => {
    const token = doc.data().fcm_token as string | undefined;
    if (token) tokens.push(token);
  });
  return tokens;
}

async function getUserToken(userId: string): Promise<string | null> {
  const docSnap = await db.collection('users').doc(userId).get();
  return (docSnap.data()?.fcm_token as string) ?? null;
}

async function sendToTokens(
  tokens: string[],
  notification: { title: string; body: string }
): Promise<void> {
  if (tokens.length === 0) return;
  // FCM allows max 500 tokens per multicast
  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500);
    await messaging.sendEachForMulticast({
      tokens: batch,
      notification,
      webpush: {
        notification: {
          icon: '/flower-icon.png',
          badge: '/flower-icon.png',
          vibrate: [100, 50, 100],
        },
        fcmOptions: { link: '/' },
      },
    });
  }
}

// Nuevo mensaje diario → notificar a todas las usuarias
export const onNewDailyMessage = onDocumentCreated(
  { document: 'daily_messages/{messageId}', database: DB_ID },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    const tokens = await getAllTokens();
    await sendToTokens(tokens, {
      title: 'Mensaje de tu Alma',
      body: (data.message_content as string).slice(0, 120),
    });
  }
);

// Nuevo evento → notificar según targetType
export const onNewEvent = onDocumentCreated(
  { document: 'events/{eventId}', database: DB_ID },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    let tokens: string[] = [];
    if (data.targetType === 'all') {
      tokens = await getAllTokens();
    } else if (data.targetType === 'group' && data.targetId) {
      tokens = await getGroupTokens(data.targetId as string);
    } else if (data.targetType === 'user' && data.targetId) {
      const token = await getUserToken(data.targetId as string);
      if (token) tokens = [token];
    }

    await sendToTokens(tokens, {
      title: `¡Nuevo Encuentro! ${data.title as string}`,
      body: `${data.date as string} a las ${data.time as string} hs — ${(data.description as string).slice(0, 60)}`,
    });
  }
);

// Nuevo objetivo global → notificar a todas las usuarias
export const onNewGlobalObjective = onDocumentCreated(
  { document: 'global_objectives/{objId}', database: DB_ID },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    const tokens = await getAllTokens();
    await sendToTokens(tokens, {
      title: 'Nueva tarea de tu coach',
      body: data.title as string,
    });
  }
);

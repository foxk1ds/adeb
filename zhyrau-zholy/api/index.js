// Vercel функциясы: сол Express API. Клиентті Vercel статика ретінде өзі таратады.
import { createApp } from '../server/app.js';

// shortcut: Vercel-де тек /tmp жазылады, тілектер функция қайта іске қосылғанда жоғалады; тұрақты сақтау керек болса — Vercel Blob не дерекқор
const app = createApp({ wishesFile: '/tmp/wishes.json' });
app.set('trust proxy', 1); // жиілік шектеуі әр келушінің IP-іне есептелсін
export default app;

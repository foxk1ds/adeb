// Қорғауға арналған сервер: http://localhost:3000
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.join(here, '..', 'client', 'dist');
const port = Number(process.env.PORT) || 3000;

if (!existsSync(clientDir)) {
  console.warn('Ескерту: client/dist жоқ. Алдымен "npm run build" орындаңыз. Әзірге тек API жұмыс істейді.');
}

createApp({ clientDir }).listen(port, () => {
  console.log(`«Жырау жолы» іске қосылды: http://localhost:${port}`);
});

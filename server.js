import 'dotenv/config';
import { once } from 'node:events';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import Letter from './models/Letter.js';
const required = '26.15.0';
async function start() {
  if (process.versions.node !== required) throw new Error(`Node.js v${required} is required; found ${process.version}. Install the pinned version before starting.`);
  const port = Number(process.env.PORT ?? 3000);
  const trustProxy = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
  if (!Number.isInteger(trustProxy) || trustProxy < 0 || trustProxy > 10) throw new Error('TRUST_PROXY_HOPS must be an integer from 0 to 10.');
  await connectDatabase(process.env.MONGODB_URI);
  try { await Letter.init(); } catch { throw new Error('MongoDB index initialization failed. Check database permissions and existing indexes.'); }
  const server = createApp({production: process.env.NODE_ENV === 'production', trustProxy}).listen(port,'0.0.0.0');
  try { await once(server,'listening'); } catch { throw new Error('HTTP server could not start. Check PORT and whether it is already in use.'); }
  let stopping = false;
  function stop() {
    if (stopping) return;
    stopping = true;
    setTimeout(() => process.exit(1),10000).unref();
    server.close(async () => { try { await disconnectDatabase(); } catch { process.exitCode = 1; } });
  }
  process.on('SIGINT',stop); process.on('SIGTERM',stop);
  console.log(`Kaisha Letter — Every Message Has a Story. | Aldwin Padronia (https://www.facebook.com/Katagaki.n) | Listening on port ${port}`);
}
start().catch(async error => { console.error(`Kaisha Letter: ${error.message}`); process.exitCode = 1; await disconnectDatabase().catch(() => {}); });

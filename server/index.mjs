import http from 'node:http';
import { getSarvamApiKey, getServerConfig } from './config/env.mjs';
import { handleApiRequest } from './app.mjs';

const config = getServerConfig();
const server = http.createServer(handleApiRequest);

server.listen(config.port, config.host, () => {
  console.log(
    `[JeevanSetu API] Universal Healthcare Navigator server listening on http://${config.host}:${config.port} (Sarvam configured: ${Boolean(getSarvamApiKey())}, Gemini active: false)`
  );
});

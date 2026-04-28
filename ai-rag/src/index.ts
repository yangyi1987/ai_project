import 'dotenv/config';
import { createServer } from './server/index.js';

const PORT = Number(process.env.PORT) || 3001;

const app = createServer();

app.listen(PORT, () => {
  console.log(`[ai-rag] Server running on http://localhost:${PORT}`);
});

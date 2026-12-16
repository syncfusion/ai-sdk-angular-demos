import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createAiProxy } from '../server/ai-proxy.ts';
import { loadEnvironment, sdkRoot } from '../server/environment.mjs';

loadEnvironment();
const handler = createAiProxy(sdkRoot());
const proxy = createServer((request, response) => {
  void handler(request, response, () => { response.writeHead(404).end(); });
});
await new Promise((resolve, reject) => {
  proxy.once('error', reject);
  proxy.listen(0, '127.0.0.1', resolve);
});

const child = spawn(process.execPath, ['node_modules/@angular/cli/bin/ng.js', 'serve', '--host', '127.0.0.1',
  '--proxy-config', 'server/angular-proxy.cjs', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, SAMPLE_AI_PROXY_PORT: String(proxy.address().port) }
});
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => child.kill(signal));
child.on('exit', (code) => {
  proxy.close();
  process.exitCode = code ?? 0;
});

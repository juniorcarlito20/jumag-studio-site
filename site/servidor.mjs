// Sobe o site estático (pasta dist) na porta que a Railway informa em PORT.
// Usa o serve instalado no projeto. Funciona igual no Windows e no Linux da Railway.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cli = require.resolve('serve/build/main.js');
const porta = process.env.PORT || '3000';

const filho = spawn(process.execPath, [cli, 'dist', '-l', `tcp://0.0.0.0:${porta}`], { stdio: 'inherit' });
filho.on('exit', (codigo) => process.exit(codigo ?? 0));
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => filho.kill(sinal));

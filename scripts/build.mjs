import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { TOKENS } from '../src/palette.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const source = await readFile(path.join(root, 'src/client.js'), 'utf8');
const details = await readFile(path.join(root, 'src/details.js'), 'utf8');
const conversation = await readFile(path.join(root, 'src/conversation.js'), 'utf8');
const css = (await Promise.all(['skin.css', 'surfaces.css'].map((name) => readFile(path.join(root, 'src', name), 'utf8')))).join('\n');
const video = async (name) => `data:video/mp4;base64,${(await readFile(path.join(root, 'assets', name))).toString('base64')}`;
const image = async (name) => `data:image/png;base64,${(await readFile(path.join(root, 'assets', name))).toString('base64')}`;
const opening = await readFile(path.join(root, 'assets', 'opening.mp4'));
// Keep the DSH wordmark when sharing artwork with the Codex skin.
if (createHash('sha256').update(opening).digest('hex') !== '4011e80dd3290f598dab992c19d12b70d653ecaa2b507a7d06d39ffdbb9a5ff4') {
  throw new Error('Expected the reviewed Xiaomu DSH opening video.');
}
const config = {
  tokens: TOKENS,
  css,
  assets: {
    idle: await image('q-idle.png'),
    reading: await image('q-reading.png'),
    thinking: await image('q-think.png'),
    poster: await image('window.png'),
    background: await video('window.mp4'),
    opening: `data:video/mp4;base64,${opening.toString('base64')}`,
  },
};

if (source.split('__XIAOMU_BUNDLE__').length !== 2) throw new Error('Expected one build configuration marker.');
if (source.split('__XIAOMU_DETAILS__').length !== 2) throw new Error('Expected one detail module marker.');
if (source.split('__XIAOMU_CONVERSATION__').length !== 2) throw new Error('Expected one conversation module marker.');
await mkdir(path.join(root, 'lib'), { recursive: true });
await writeFile(path.join(root, 'lib/client.js'), source.replace('__XIAOMU_BUNDLE__', JSON.stringify(config)).replace('__XIAOMU_DETAILS__', details.trim()).replace('__XIAOMU_CONVERSATION__', conversation.trim()));
await writeFile(path.join(root, 'lib/index.js'), "export const name = 'xiaomu-skin';\nexport function apply() {}\n");
console.log(`Built dsh-xiaomu-skin ${version} for the native DSH client.`);

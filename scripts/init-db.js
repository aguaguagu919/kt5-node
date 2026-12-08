require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.DATABASE_URL;
if (!url?.startsWith('file:')) throw new Error('Expected a SQLite file URL in DATABASE_URL');
const file = path.resolve(__dirname, '../Prisma', url.slice(5));
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.closeSync(fs.openSync(file, 'a'));
require('node:child_process').execFileSync(process.execPath, [require.resolve('prisma'), 'migrate', 'deploy'], { stdio: 'inherit' });

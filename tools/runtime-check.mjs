// Runs the probe program against a local imitation of Lambda's runtime API and of an AWS service.
// Usage: node tools/runtime-check.mjs <probe binary>
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import http from 'node:http';

const IDLE_MS = 12_000;
const KEY = 'AKIAIOSFODNN7EXAMPLE';
const SECRET = 'example-secret-only-for-this-check';
const binary = process.argv[2];
if (!binary) { console.error('usage: node tools/runtime-check.mjs <probe binary>'); process.exit(2); }

const failures = [];
const expect = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`);
  if (!ok) failures.push(name);
};

// --- A service that checks the signature of the request as it arrived.
const hmac = (key, text, out) => crypto.createHmac('sha256', key).update(text).digest(out);
const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const encodeTwice = (path) => path.split('/').map(encodeURIComponent).join('/');
function signatureIsValid(req, body) {
  const auth = req.headers.authorization ?? '';
  const [, key, day, region, service, names, signature] =
    auth.match(/Credential=([^/]+)\/(\d+)\/([^/]+)\/([^/]+)\/aws4_request, SignedHeaders=([^,]+), Signature=(\w+)/) ?? [];
  if (key !== KEY || req.headers['x-amz-content-sha256'] !== sha(body)) return false;
  const [path, query = ''] = req.url.split('?');
  const headers = names.split(';').map((n) => `${n}:${req.headers[n]}\n`).join('');
  const canonical = [req.method, encodeTwice(path), query.split('&').sort().join('&'), headers, names, sha(body)].join('\n');
  const scope = `${day}/${region}/${service}/aws4_request`;
  const text = ['AWS4-HMAC-SHA256', req.headers['x-amz-date'], scope, sha(canonical)].join('\n');
  const signing = [day, region, service, 'aws4_request'].reduce((k, part) => hmac(k, part), `AWS4${SECRET}`);
  return hmac(signing, text, 'hex') === signature;
}
let serviceReplies = [];
const arrived = [];
const service = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c)).on('end', () => {
    arrived.push({ at: performance.now(), valid: signatureIsValid(req, Buffer.concat(chunks)), url: req.url });
    const [status, body] = serviceReplies.shift() ?? [200, 'sent'];
    if (status === 'hang') return;
    if (status === 'drop') { req.socket.destroy(); return; }
    res.writeHead(status).end(body);
  });
});
await new Promise((done) => service.listen(0, '127.0.0.1', done));
const host = `127.0.0.1:${service.address().port}`;
const throttled = [400, '{"__type":"x#ThrottlingException"}'];

// --- Lambda's runtime API.
const isError = (type) => (a) => a.path === 'error' && a.type === type;
const isAnswer = (body) => (a) => a.path === 'response' && a.body === body;
const normal = (i) => ({ name: `normal event ${i}`, event: { action: 'echo' }, echo: true });
const steps = [
  ...Array.from({ length: 50 }, (_, i) => ({ ...normal(i), quiet: i })),
  { name: 'failing event is reported', event: { action: 'fail' }, check: isError('Function.Requested') },
  { name: 'event that is not understood is reported', event: 'nonsense', check: isError('Function.BadEvent') },
  { name: 'slow event within its deadline is answered', event: { action: 'wait', ms: 2000 }, echo: true, atLeast: 1900 },
  { name: 'late event is reported before Lambda would stop it', event: { action: 'wait', ms: 30_000 }, deadline: 2000, check: isError('Function.TimedOut'), atMost: 1990 },
  { name: 'call that never answers is stopped at the deadline', event: { action: 'call', host }, replies: [['hang']], deadline: 2000, check: isError('Function.TimedOut'), atMost: 1990 },
  { name: 'retries stop at the deadline', event: { action: 'call', host }, replies: [throttled, throttled, ['hang']], deadline: 2000, check: isError('Function.TimedOut'), atMost: 1990 },
  normal('after the late ones'),
  { ...normal('after an idle wait'), idle: IDLE_MS },
  { name: 'signed call is accepted', event: { action: 'call', host }, check: isAnswer('sent'), calls: 1 },
  { name: 'throttled call is retried', event: { action: 'call', host, repeatable: false }, replies: [throttled, throttled], check: isAnswer('sent'), calls: 3 },
  { name: 'dropped call is retried when repeatable', event: { action: 'call', host }, replies: [['drop']], check: isAnswer('sent'), calls: 2 },
  { name: 'dropped call is not retried otherwise', event: { action: 'call', host, repeatable: false }, replies: [['drop']], check: isError('Function.AwsError'), calls: 1 },
];
let current = -1;
let sentAt = 0;
let callsBefore = 0;
const times = [];
let quiet = 0;
const lambda = http.createServer((req, res) => {
  if (req.url === '/2018-06-01/runtime/invocation/next') {
    const step = steps[++current];
    if (!step) { res.writeHead(500).end(); return; }
    setTimeout(() => {
      sentAt = performance.now();
      callsBefore = arrived.length;
      serviceReplies = [...(step.replies ?? [])];
      res.writeHead(200, {
        'Lambda-Runtime-Aws-Request-Id': `request-${current}`,
        'Lambda-Runtime-Invocation-Id': `attempt-${current}`,
        'Lambda-Runtime-Deadline-Ms': String(Date.now() + (step.deadline ?? 10_000)),
      }).end(JSON.stringify(step.event));
    }, step.idle ?? 0);
    return;
  }
  let body = '';
  req.on('data', (c) => (body += c)).on('end', () => {
    const step = steps[current];
    const ms = performance.now() - sentAt;
    const answer = { path: req.url.split('/').at(-1), body, type: req.headers['lambda-runtime-function-error-type'] };
    const right = (step.echo ? isAnswer(JSON.stringify(step.event)) : step.check)(answer);
    const matched = req.url.includes(`/request-${current}/`) && req.headers['lambda-runtime-invocation-id'] === `attempt-${current}`;
    const inTime = ms >= (step.atLeast ?? 0) && ms <= (step.atMost ?? Infinity);
    const calls = arrived.slice(callsBefore);
    const callsRight = step.calls === undefined || (calls.length === step.calls && calls.every((c) => c.valid));
    if (step.name.startsWith('normal event')) times.push(ms);
    const ok = right && matched && inTime && callsRight;
    if (ok && typeof step.quiet === 'number') quiet++;
    else expect(step.name, ok, JSON.stringify({ ...answer, ms: Math.round(ms), matched, calls }));
    res.writeHead(202).end();
  });
});
await new Promise((done) => lambda.listen(0, '127.0.0.1', done));

const child = spawn(binary, {
  stdio: ['ignore', 'inherit', 'pipe'],
  env: {
    AWS_LAMBDA_RUNTIME_API: `127.0.0.1:${lambda.address().port}`,
    AWS_REGION: 'us-east-1', AWS_ACCESS_KEY_ID: KEY, AWS_SECRET_ACCESS_KEY: SECRET,
  },
});
let errors = '';
child.stderr.on('data', (c) => (errors += c));
const limit = setTimeout(() => { expect('finished in time', false, `stuck at "${steps[current]?.name}"`); child.kill('SIGKILL'); }, 60_000);
const code = await new Promise((done) => child.on('exit', done));
clearTimeout(limit);
expect('the program exits when Lambda refuses', code === 1 && errors.includes('stopped:'), JSON.stringify({ code, errors }));
expect('every event was sent', current === steps.length, `${current} of ${steps.length}`);
expect('the secret is not printed', !errors.includes(SECRET));
expect('50 normal events are answered', quiet === 50, `${quiet}`);
times.sort((a, b) => a - b);
console.log(`normal events: median ${times[times.length >> 1]?.toFixed(1)} ms, slowest ${times.at(-1)?.toFixed(1)} ms`);
for (const server of [lambda, service]) { server.closeAllConnections(); server.close(); }
console.log(failures.length ? `${failures.length} failed` : 'all passed');
process.exitCode = failures.length ? 1 : 0;

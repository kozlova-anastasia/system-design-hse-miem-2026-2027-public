// Чистый seed, разные места одного мероприятия. Чередуем четыре сектора lite.
import http from 'k6/http';
import exec from 'k6/execution';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { BASE_URL, EVENT_ID, SEAT_MIN, uuid, hold, createOrder, pay, tickets } from './lib.js';

const errors = new Rate('server_errors');
const completed = new Counter('purchases');
const thresholds = {
  checks: ['rate==1'],
  http_req_failed: ['rate==0'],
  server_errors: ['rate==0'],
  purchases: ['count>=1000'],
  dropped_iterations: ['count==0'],
};
for (const name of ['queue_join', 'hold', 'order', 'pay', 'tickets']) {
  thresholds[`http_req_duration{name:${name}}`] = [name === 'pay' ? 'p(99)<800' : 'p(99)<500'];
}

export const options = {
  scenarios: {
    pricing: { executor: 'constant-arrival-rate', rate: 40, timeUnit: '1s',
      duration: '25s', preAllocatedVUs: 80, maxVUs: 150 },
  },
  thresholds,
  summaryTrendStats: ['avg', 'p(50)', 'p(95)', 'p(99)', 'max'],
};

function valid(response, label, predicate) {
  errors.add(response.status >= 500 && response.status < 600);
  return check(response, { [label]: predicate });
}

export default function () {
  const user = uuid();
  const admission = http.post(`${BASE_URL}/v1/events/${EVENT_ID}/queue/join`, JSON.stringify({ user_id: user }), {
    headers: { 'Content-Type': 'application/json' }, tags: { name: 'queue_join' },
  });
  if (!valid(admission, 'допуск', r => r.status === 200 && !!r.json('token'))) return;
  const i = exec.scenario.iterationInTest;
  const h = hold(user, admission.json('token'), SEAT_MIN + (i % 4) * 1000 + Math.floor(i / 4));
  if (!valid(h, 'цена ступени', r => r.status === 201 &&
    r.json('price_minor') === 500000 + Math.floor(r.json('sold_before') / 25) * 25000)) return;
  const price = h.json('price_minor');
  const o = createOrder(user, [h.json('id')]);
  if (!valid(o, 'цена заказа', r => r.status === 201 && r.json('amount_minor') === price)) return;
  const p = pay(o.json('id'), uuid());
  if (!valid(p, 'оплачена исходная сумма', r => r.status === 200 &&
    r.json('status') === 'paid' && r.json('amount_minor') === price)) return;
  if (valid(tickets(user), 'один билет', r => r.status === 200 && r.json('tickets').length === 1)) {
    completed.add(1);
  }
}

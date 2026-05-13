import http from "k6/http";
import { check, sleep } from "k6";
import { Trend, Rate } from "k6/metrics";

const responseTime = new Trend("response_time");
const errorRate = new Rate("error_rate");

export const options = {
  stages: [
    { duration: "10s", target: 300 },
    { duration: "2m",  target: 300 },
    { duration: "10s", target: 0 },
    { duration: "5m",  target: 0 },
  ],
  thresholds: {
    response_time: ["p(95)<3000"],
    error_rate: ["rate<0.1"],
  },
};

const BASE_URL = __ENV.API_URL || "<http://localhost>";

export default function () {
  const res = http.get(`${BASE_URL}/work`, { timeout: "15s" });
  const success = check(res, {
    "status is 200": (r) => r.status === 200,
  });
  responseTime.add(res.timings.duration);
  errorRate.add(!success);
  sleep(Math.random() * 0.3);
}

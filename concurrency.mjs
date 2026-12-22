const send = () =>
  fetch("http://localhost:3001/api/credits/1/payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount: 1000, paymentDate: "2026-12-22", reference: "REF-003" }),
  }).then(async (r) => ({ status: r.status, ...(await r.json()) }));

for (const r of await Promise.all([send(), send()])) {
  console.log(r.status, r.data?.duplicated, r.data?.outstandingBalance, r.error ?? "");
}

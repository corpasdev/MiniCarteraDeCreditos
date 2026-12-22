"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DarkThemeToggle,
  Label,
  Navbar,
  NavbarBrand,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  TabItem,
  Tabs,
  TextInput,
} from "flowbite-react";
import type { CreditDetail as CreditDetailBase, CreditSummary as CreditSummaryBase, InstallmentWithStatus, Payment } from "@/types";

type CreditSummary = CreditSummaryBase & { statusLabel: string };
type CreditDetail = CreditDetailBase & {
  statusLabel: string;
  installments: (InstallmentWithStatus & { statusLabel: string })[];
};

type ApiResponse<T> = { success: boolean; data?: T; error?: string };
type PaymentResponse = {
  success: boolean;
  error?: string;
  data?: {
    duplicated: boolean;
    payment: Payment;
    outstandingBalance: number;
  };
};

const money = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const formatMoney = (amount: number) => money.format(amount);

function labelColor(label: string): "success" | "failure" | "warning" | "info" | "gray" {
  switch (label) {
    case "Al día":
    case "Pagada":
      return "success";
    case "En mora":
      return "failure";
    case "Terminado":
      return "info";
    case "Pendiente":
      return "warning";
    default:
      return "gray";
  }
}

function StatusBadge({ label }: { label: string }) {
  return <Badge color={labelColor(label)}>{label}</Badge>;
}

export default function CreditsDashboard() {
  const [credits, setCredits] = useState<CreditSummary[]>([]);
  const [nationalId, setNationalId] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<CreditDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "warning" | "error"; text: string } | null>(null);

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setPaymentDate(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date()));
  }, []);

  const loadCredits = useCallback(async (filter = "") => {
    setLoading(true);
    setError(null);
    try {
      const query = filter ? `?nationalId=${encodeURIComponent(filter)}` : "";
      const res = await fetch(`/api/credits${query}`);
      const json: ApiResponse<CreditSummary[]> = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "No se pudieron cargar los créditos");
      }
      setCredits(json.data);
      setSelectedId((current) => (current && json.data?.some((c) => c.id === current) ? current : null));
    } catch (err) {
      setError((err as Error).message);
      setCredits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: number) => {
    setLoadingDetail(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/credits/${id}`);
      const json: ApiResponse<CreditDetail> = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "No se pudo cargar el detalle del crédito");
      }
      setDetail(json.data);
    } catch (err) {
      setDetail(null);
      setError((err as Error).message);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadCredits();
  }, [loadCredits]);

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null);
      return;
    }
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    void loadCredits(nationalId.trim());
  };

  const handlePayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedId === null) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/credits/${selectedId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(paymentAmount),
          paymentDate,
          reference: reference.trim(),
        }),
      });
      const json: PaymentResponse = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error ?? "No se pudo registrar el pago");
      }

      if (json.data?.duplicated) {
        setFeedback({ type: "warning", text: "Pago duplicado: la referencia ya estaba registrada; el saldo no cambió." });
      } else {
        setFeedback({
          type: "success",
          text: `Pago registrado por ${formatMoney(json.data?.payment.amount ?? Number(paymentAmount))}.`,
        });
      }

      setPaymentAmount("");
      setReference("");
      await Promise.all([loadDetail(selectedId), loadCredits(nationalId.trim())]);
    } catch (err) {
      setFeedback({ type: "error", text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const totalBalance = credits.reduce((sum, c) => sum + c.outstandingBalance, 0);
  const overdueCount = credits.filter((c) => c.statusLabel === "En mora").length;
  const currentCount = credits.filter((c) => c.statusLabel === "Al día").length;
  const completedCount = credits.filter((c) => c.statusLabel === "Terminado").length;

  return (
    <div className="min-h-screen bg-app-bg text-app-text">
      <Navbar fluid rounded className="relative border-b border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
        <NavbarBrand href="/" className="w-full justify-center text-center">
          <span className="whitespace-nowrap text-xl font-semibold text-app-text">
            Celutecn Creditos
          </span>
        </NavbarBrand>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-3">
          <span className="hidden text-sm text-app-muted sm:inline">
            Cartera de créditos
          </span>
          <DarkThemeToggle />
        </div>
      </Navbar>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-app-text">
            Créditos
          </h1>
          <p className="mt-1 text-sm text-app-muted">
            Consulta el saldo, el estado y el detalle de cuotas y pagos de cada crédito.
          </p>
        </div>

        {error && (
          <Alert color="failure" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
            <p className="text-sm font-medium text-app-muted">Créditos</p>
            <p className="text-2xl font-bold text-app-text">{credits.length}</p>
          </Card>
          <Card className="border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
            <p className="text-sm font-medium text-app-muted">Saldo pendiente</p>
            <p className="text-2xl font-bold text-app-text">{formatMoney(totalBalance)}</p>
          </Card>
          <Card className="border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-app-muted">Al día / En mora</p>
              <Badge color="failure">{overdueCount} en mora</Badge>
            </div>
            <p className="text-2xl font-bold text-app-text">
              {currentCount} / {overdueCount}
            </p>
          </Card>
          <Card className="border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
            <p className="text-sm font-medium text-app-muted">Terminados</p>
            <p className="text-2xl font-bold text-app-text">{completedCount}</p>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="border-app-border bg-app-card dark:border-app-border dark:bg-app-card lg:col-span-2">
            <form onSubmit={handleSearch} className="mb-4 flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <Label htmlFor="nationalId" className="text-app-text">Cédula</Label>
                <TextInput
                  id="nationalId"
                  placeholder="Ej. 9000000005"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="bg-app-primary text-white hover:bg-[#c50510] focus:ring-app-primary/30"
              >
                Buscar
              </Button>
              {nationalId && (
                <Button
                  type="button"
                  className="bg-app-secondary text-white hover:bg-[#00004d] focus:ring-app-secondary/30 dark:border dark:border-[#3A3E8F] dark:hover:bg-[#252980]"
                  onClick={() => {
                    setNationalId("");
                    void loadCredits();
                  }}
                >
                  Limpiar
                </Button>
              )}
            </form>

            {loading ? (
              <div className="flex items-center justify-center py-10">
                <Spinner size="lg" />
              </div>
            ) : credits.length === 0 ? (
              <p className="py-8 text-center text-app-muted">
                No se encontraron créditos.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table hoverable>
                  <TableHead className="bg-app-surface text-app-text dark:bg-app-surface dark:text-app-text">
                    <TableRow className="border-app-border bg-app-surface dark:border-app-border dark:bg-app-surface">
                      <TableHeadCell className="bg-app-surface text-app-text dark:bg-app-surface dark:text-app-text">ID</TableHeadCell>
                      <TableHeadCell className="bg-app-surface text-app-text dark:bg-app-surface dark:text-app-text">Cédula</TableHeadCell>
                      <TableHeadCell className="bg-app-surface text-app-text dark:bg-app-surface dark:text-app-text">Cliente</TableHeadCell>
                      <TableHeadCell className="bg-app-surface text-right text-app-text dark:bg-app-surface dark:text-app-text">Saldo pendiente</TableHeadCell>
                      <TableHeadCell className="bg-app-surface text-app-text dark:bg-app-surface dark:text-app-text">Estado</TableHeadCell>
                    </TableRow>
                  </TableHead>
                  <TableBody className="divide-y divide-app-border">
                    {credits.map((credit) => (
                      <TableRow
                        key={credit.id}
                        onClick={() => setSelectedId(credit.id)}
                        className={`cursor-pointer border-app-border hover:bg-app-surface dark:border-app-border dark:hover:bg-app-surface ${
                          selectedId === credit.id ? "bg-app-surface dark:bg-app-surface" : "bg-app-card dark:bg-app-card"
                        }`}
                      >
                        <TableCell className="font-medium text-app-text">
                          {credit.id}
                        </TableCell>
                        <TableCell className="text-app-muted">{credit.nationalId}</TableCell>
                        <TableCell className="text-app-text">{credit.clientName}</TableCell>
                        <TableCell className="text-right font-medium text-app-text">
                          {formatMoney(credit.outstandingBalance)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge label={credit.statusLabel} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>

          <Card className="border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
            {selectedId === null ? (
              <p className="py-10 text-center text-app-muted">
                Selecciona un crédito de la tabla para ver sus cuotas y pagos.
              </p>
            ) : loadingDetail ? (
              <div className="flex items-center justify-center py-10">
                <Spinner size="lg" />
              </div>
            ) : detail ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-app-text">
                        {detail.client.name}
                      </h2>
                      <p className="text-sm text-app-muted">
                        Crédito #{detail.id} · Cédula {detail.client.nationalId}
                      </p>
                    </div>
                    <StatusBadge label={detail.statusLabel} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-app-border bg-app-surface p-3 text-sm text-app-text">
                    <span>Valor equipo: <strong>{formatMoney(detail.devicePrice)}</strong></span>
                    <span>Cuota inicial: <strong>{formatMoney(detail.downPayment)}</strong></span>
                    <span>Cuotas: <strong>{detail.installmentCount}</strong></span>
                    <span>Inicio: <strong>{detail.startDate}</strong></span>
                    <span className="col-span-2">
                      Saldo pendiente: <strong>{formatMoney(detail.outstandingBalance)}</strong>
                    </span>
                  </div>
                </div>

                {feedback && (
                  <Alert color={feedback.type} onDismiss={() => setFeedback(null)}>
                    {feedback.text}
                  </Alert>
                )}

                <Tabs
                  variant="underline"
                  theme={{
                    tablist: {
                      variant: {
                        underline: "-mb-px flex-wrap border-b border-app-border",
                      },
                      tabitem: {
                        variant: {
                          underline: {
                            active: {
                              on: "rounded-t-lg border-b-2 border-app-active text-app-active",
                              off: "border-b-2 border-transparent text-app-muted hover:border-app-border hover:text-app-text",
                            },
                          },
                        },
                      },
                    },
                  }}
                >
                  <TabItem title={`Cuotas (${detail.installments.length})`}>
                    <div className="space-y-2">
                      {detail.installments.map((installment) => (
                        <div
                          key={installment.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-app-border bg-app-surface p-2 text-sm"
                        >
                          <div>
                            <p className="font-medium text-app-text">
                              Cuota {installment.number} · {installment.dueDate}
                            </p>
                            <p className="text-app-muted">
                              {formatMoney(installment.amount)} · Pagado {formatMoney(installment.paidAmount)}
                            </p>
                          </div>
                          <StatusBadge label={installment.statusLabel} />
                        </div>
                      ))}
                    </div>
                  </TabItem>
                  <TabItem title={`Pagos (${detail.payments.length})`}>
                    {detail.payments.length === 0 ? (
                      <p className="py-4 text-center text-sm text-app-muted">
                        Aún no hay pagos registrados.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {detail.payments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-app-border bg-app-surface p-2 text-sm"
                          >
                            <div>
                              <p className="font-medium text-app-text">
                                {formatMoney(payment.amount)}
                              </p>
                              <p className="text-app-muted">
                                {payment.paymentDate} · {payment.reference}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabItem>
                </Tabs>

                <form onSubmit={handlePayment} className="space-y-3 border-t border-app-border pt-4">
                  <h3 className="text-base font-semibold text-app-text">
                    Registrar pago
                  </h3>
                  <div>
                    <Label htmlFor="paymentAmount" className="text-app-text">Monto (COP)</Label>
                    <TextInput
                      id="paymentAmount"
                      type="number"
                      min="1"
                      required
                      placeholder="Ej. 202500"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="paymentDate" className="text-app-text">Fecha del pago</Label>
                    <TextInput
                      id="paymentDate"
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="reference" className="text-app-text">Referencia</Label>
                    <TextInput
                      id="reference"
                      required
                      maxLength={80}
                      placeholder="Ej. REF-100-1"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    fullSized
                    className="bg-app-primary text-white hover:bg-[#c50510] focus:ring-app-primary/30"
                  >
                    {submitting ? "Registrando..." : "Registrar pago"}
                  </Button>
                </form>
              </div>
            ) : null}
          </Card>
        </div>
      </main>
    </div>
  );
}

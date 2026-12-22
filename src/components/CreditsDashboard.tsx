"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DarkThemeToggle,
  Label,
  Navbar,
  NavbarBrand,
  Pagination,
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
  Timeline,
  TimelineBody,
  TimelineContent,
  TimelineItem,
  TimelinePoint,
  TimelineTime,
  TimelineTitle,
  Toast,
  ToastToggle,
} from "flowbite-react";
import type { CreditDetail as CreditDetailBase, CreditSummary as CreditSummaryBase, InstallmentWithStatus, Payment } from "@/types";
import CreateCreditModal from "@/components/CreateCreditModal";
import { exportCreditPdf } from "@/utils/export-credit-pdf";

type CreditSummary = CreditSummaryBase & { statusLabel: string };
type CreditDetail = CreditDetailBase & {
  statusLabel: string;
  installments: (InstallmentWithStatus & { statusLabel: string })[];
};

type ApiResponse<T> = { success: boolean; data?: T; error?: string };
type PaymentAllocation = {
  id: number;
  paymentId: number;
  installmentId: number;
  installmentNumber: number;
  appliedAmount: number;
};

type PaymentResponse = {
  success: boolean;
  error?: string;
  data?: {
    duplicated: boolean;
    payment: Payment;
    allocations?: PaymentAllocation[];
    outstandingBalance: number;
  };
};

const PAGE_SIZE = 5;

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

function timelinePointColor(label: string): string {
  switch (label) {
    case "Pagada":
      return "bg-emerald-500 border-app-card dark:border-app-card";
    case "En mora":
      return "bg-app-primary border-app-card dark:border-app-card";
    case "Pendiente":
      return "bg-amber-400 border-app-card dark:border-app-card";
    default:
      return "bg-app-muted border-app-card dark:border-app-card";
  }
}

function StatusBadge({ label }: { label: string }) {
  return <Badge color={labelColor(label)} className="rounded-xl">{label}</Badge>;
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
  const [submitting, setSubmitting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [panelTab, setPanelTab] = useState<"detail" | "payment">("detail");
  const [appliedAllocations, setAppliedAllocations] = useState<PaymentAllocation[] | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "warning";
    title: string;
    subtitle?: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    const allocationsAlert = appliedAllocations && (
    <Alert
      color="info"
      className="rounded-xl border border-app-border shadow-none"
      onDismiss={() => setAppliedAllocations(null)}
    >
      <p className="font-medium">Pago aplicado a:</p>
      <ul className="mt-1 list-disc pl-5 text-sm">
        {appliedAllocations.map((allocation) => (
          <li key={allocation.id}>
            Cuota {allocation.installmentNumber}: <strong>{formatMoney(allocation.appliedAmount)}</strong>
          </li>
        ))}
      </ul>
    </Alert>
  );

  return () => clearTimeout(timer);
  }, [toast]);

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
      setCurrentPage(1);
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
    setAppliedAllocations(null);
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
    setAppliedAllocations(null);
    try {
      const res = await fetch(`/api/credits/${selectedId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(paymentAmount),
          paymentDate,
        }),
      });
      const json: PaymentResponse = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error ?? "No se pudo registrar el pago");
      }

      if (json.data?.duplicated) {
        setToast({
          type: "warning",
          title: "Pago duplicado",
          subtitle: "La referencia ya estaba registrada; el saldo no cambió.",
        });
      } else {
        setAppliedAllocations(
          json.data?.allocations && json.data.allocations.length > 0 ? json.data.allocations : null,
        );
        setToast({
          type: "success",
          title: `Pago registrado por ${formatMoney(json.data?.payment.amount ?? Number(paymentAmount))}`,
          subtitle: json.data?.payment.reference ? `Ref: ${json.data.payment.reference}` : undefined,
        });
      }

      setPaymentAmount("");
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
  const totalPages = Math.max(1, Math.ceil(credits.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedCredits = credits.slice(startIndex, startIndex + PAGE_SIZE);

  const allocationsAlert = appliedAllocations && (
    <Alert
      color="info"
      className="rounded-xl border border-app-border shadow-none"
      onDismiss={() => setAppliedAllocations(null)}
    >
      <p className="font-medium">Pago aplicado a:</p>
      <ul className="mt-1 list-disc pl-5 text-sm">
        {appliedAllocations.map((allocation) => (
          <li key={allocation.id}>
            Cuota {allocation.installmentNumber}: <strong>{formatMoney(allocation.appliedAmount)}</strong>
          </li>
        ))}
      </ul>
    </Alert>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen overflow-x-hidden bg-app-bg text-app-text">
      <Navbar fluid className="relative border-b border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card">
        <NavbarBrand href="/" className="w-full justify-center px-12 text-center">
          <span className="whitespace-nowrap text-xl font-bold tracking-tight text-app-text sm:text-2xl md:text-3xl">
            Celutecn Creditos
          </span>
        </NavbarBrand>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center">
          <DarkThemeToggle className="rounded-xl border border-app-border bg-app-surface text-app-text shadow-none hover:bg-app-surface focus:ring-2 focus:ring-app-primary/30 dark:border-app-border dark:bg-app-surface dark:text-app-text dark:hover:bg-app-surface dark:focus:ring-app-primary/30" />
        </div>
      </Navbar>

      <main className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:space-y-6 sm:px-4 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-app-text sm:text-3xl">
              Créditos
            </h1>
            <p className="mt-1 text-sm text-app-muted">
              Consulta el saldo, el estado y el detalle de cuotas y pagos de cada crédito.
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <Button
              type="button"
              disabled={selectedId === null || loadingDetail || !detail}
              onClick={() => {
                if (selectedId === null || !detail) return;
                exportCreditPdf(detail);
              }}
              title={
                selectedId === null
                  ? "Selecciona un crédito de la lista para exportar"
                  : "Exportar crédito a PDF"
              }
              className="flex-1 rounded-xl bg-app-secondary text-white shadow-none hover:bg-[#00004d] focus:ring-app-secondary/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border dark:border-[#3A3E8F] dark:hover:bg-[#252980] sm:flex-none"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mr-2 h-4 w-4"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M12 18v-6" />
                <path d="m9 15 3 3 3-3" />
              </svg>
              Exportar PDF
            </Button>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex-1 rounded-xl bg-app-primary text-white shadow-none hover:bg-[#c50510] focus:ring-app-primary/30 sm:flex-none"
            >
              + Crear crédito
            </Button>
          </div>
        </div>

        {error && (
          <Alert color="failure" className="rounded-xl border border-app-border shadow-none" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <div className="hidden">
          <Card className="rounded-2xl border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card">
            <p className="text-sm font-medium text-app-muted">Créditos</p>
            <p className="text-2xl font-bold text-app-text">{credits.length}</p>
          </Card>
          <Card className="rounded-2xl border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card">
            <p className="text-sm font-medium text-app-muted">Saldo pendiente</p>
            <p className="text-2xl font-bold text-app-text">{formatMoney(totalBalance)}</p>
          </Card>
          <Card className="rounded-2xl border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-app-muted">Al día / En mora</p>
              <Badge color="failure" className="rounded-xl">{overdueCount} en mora</Badge>
            </div>
            <p className="text-2xl font-bold text-app-text">
              {currentCount} / {overdueCount}
            </p>
          </Card>
          <Card className="rounded-2xl border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card">
            <p className="text-sm font-medium text-app-muted">Terminados</p>
            <p className="text-2xl font-bold text-app-text">{completedCount}</p>
          </Card>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          <Card
            theme={{ root: { children: "flex h-full flex-col justify-start gap-4 p-4 sm:p-6" } }}
            className="min-w-0 rounded-2xl border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card lg:col-span-2"
          >
            <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full sm:min-w-[220px] sm:flex-1">
                <Label htmlFor="nationalId" className="text-app-text">Cédula</Label>
                <TextInput
                  id="nationalId"
                  inputMode="numeric"
                  pattern="\d*"
                  title="No se permite texto, solo dígitos"
                  className="[&_input]:rounded-xl"
                  placeholder="Ej. 9000000005"
                  value={nationalId}
                  onChange={(e) => {
                    e.currentTarget.setCustomValidity("");
                    setNationalId(e.target.value);
                  }}
                  onInvalid={(e) => {
                    e.currentTarget.setCustomValidity("No se permite texto, solo dígitos.");
                  }}
                />
                {/\D/.test(nationalId) && (
                  <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                    No se permite texto, solo dígitos.
                  </p>
                )}
              </div>
              <Button
                type="submit"
                className="w-full rounded-xl bg-app-primary text-white shadow-none hover:bg-[#c50510] focus:ring-app-primary/30 sm:w-auto"
              >
                Buscar
              </Button>
              {nationalId && (
                <Button
                  type="button"
                  className="w-full rounded-xl bg-app-secondary text-white shadow-none hover:bg-[#00004d] focus:ring-app-secondary/30 dark:border dark:border-[#3A3E8F] dark:hover:bg-[#252980] sm:w-auto"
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
              <>
              <div className="w-full min-w-0 overflow-x-auto rounded-2xl border border-app-border">
                <Table hoverable className="min-w-[540px] rounded-2xl shadow-none drop-shadow-none">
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
                    {paginatedCredits.map((credit) => (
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
              {credits.length > PAGE_SIZE && (
                <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
                  <p className="text-xs text-app-muted sm:text-sm">
                    Mostrando {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, credits.length)} de {credits.length} créditos
                  </p>
                  <div className="max-w-full overflow-x-auto">
                    <Pagination
                      currentPage={safePage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                      previousLabel="Anterior"
                    nextLabel="Siguiente"
                    showIcons
                    theme={{
                      pages: {
                        base: "inline-flex items-center -space-x-px",
                        previous: {
                          base: "ml-0 rounded-l-xl border border-app-border bg-app-card px-3 py-2 leading-tight text-app-muted enabled:hover:bg-app-surface enabled:hover:text-app-text dark:border-app-border dark:bg-app-card dark:text-app-muted enabled:dark:hover:bg-app-surface enabled:dark:hover:text-app-text",
                        },
                        next: {
                          base: "rounded-r-xl border border-app-border bg-app-card px-3 py-2 leading-tight text-app-muted enabled:hover:bg-app-surface enabled:hover:text-app-text dark:border-app-border dark:bg-app-card dark:text-app-muted enabled:dark:hover:bg-app-surface enabled:dark:hover:text-app-text",
                        },
                        selector: {
                          base: "w-10 border border-app-border bg-app-card py-2 leading-tight text-app-muted enabled:hover:bg-app-surface enabled:hover:text-app-text dark:border-app-border dark:bg-app-card dark:text-app-muted enabled:dark:hover:bg-app-surface enabled:dark:hover:text-app-text",
                          active: "bg-app-surface font-semibold text-app-active hover:bg-app-surface hover:text-app-active dark:border-app-border dark:bg-app-surface dark:text-app-active",
                        },
                      },
                    }}
                  />
                  </div>
                </div>
              )}
              </>
            )}
          </Card>

          <Card
            theme={{ root: { children: "flex h-full flex-col justify-start gap-4 p-4 sm:p-6" } }}
            className="min-w-0 rounded-2xl border-app-border bg-app-card shadow-none dark:border-app-border dark:bg-app-card"
          >
            {selectedId === null ? (
              <p className="py-10 text-center text-app-muted">
                Selecciona un crédito de la tabla para ver sus cuotas y pagos.
              </p>
            ) : loadingDetail ? (
              <div className="flex items-center justify-center py-10">
                <Spinner size="lg" />
              </div>
            ) : detail ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={detail.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="space-y-4"
                >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="break-words text-lg font-bold text-app-text sm:text-xl">
                        {detail.client.name}
                      </h2>
                      <p className="text-sm text-app-muted">
                        Crédito #{detail.id} · Cédula {detail.client.nationalId}
                      </p>
                    </div>
                    <StatusBadge label={detail.statusLabel} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-app-border bg-app-surface p-1">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setPanelTab("detail")}
                      className={`rounded-xl shadow-none transition-colors ${
                        panelTab === "detail"
                          ? "bg-app-primary text-white hover:bg-[#c50510]"
                          : "bg-transparent text-app-muted hover:bg-app-card hover:text-app-text"
                      }`}
                    >
                      Plan de cuotas
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setPanelTab("payment")}
                      className={`rounded-xl shadow-none transition-colors ${
                        panelTab === "payment"
                          ? "bg-app-primary text-white hover:bg-[#c50510]"
                          : "bg-transparent text-app-muted hover:bg-app-card hover:text-app-text"
                      }`}
                    >
                      Registrar pago
                    </Button>
                  </div>
                </div>

                {feedback && (
                  <Alert color={feedback.type} className="rounded-xl border border-app-border shadow-none" onDismiss={() => setFeedback(null)}>
                    {feedback.text}
                  </Alert>
                )}

                <AnimatePresence mode="wait">
                  {panelTab === "detail" ? (
                    <motion.div
                      key="detail"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 gap-2 rounded-xl border border-app-border bg-app-surface p-3 text-sm text-app-text sm:grid-cols-2">
                        <span>Valor equipo: <strong>{formatMoney(detail.devicePrice)}</strong></span>
                        <span>Cuota inicial: <strong>{formatMoney(detail.downPayment)}</strong></span>
                        <span>Cuotas: <strong>{detail.installmentCount}</strong></span>
                        <span>Inicio: <strong>{detail.startDate}</strong></span>
                        <span className="sm:col-span-2">
                          Saldo pendiente: <strong>{formatMoney(detail.outstandingBalance)}</strong>
                        </span>
                      </div>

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
                          <div className="max-h-96 overflow-y-auto pr-2">
                            <Timeline className="ml-2 border-app-border dark:border-app-border">
                              {detail.installments.map((installment) => (
                                <TimelineItem key={installment.id} className="mb-5 ml-6 last:mb-0">
                                  <TimelinePoint
                                    theme={{
                                      marker: {
                                        base: {
                                          vertical: `absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 ${timelinePointColor(installment.statusLabel)}`,
                                        },
                                      },
                                    }}
                                  />
                                  <TimelineContent className="rounded-xl border border-app-border bg-app-surface p-3">
                                    <TimelineTime className="mb-1 text-xs font-medium text-app-muted dark:text-app-muted">
                                      Vence: {installment.dueDate}
                                    </TimelineTime>
                                    <TimelineTitle className="flex items-center justify-between gap-2 text-sm font-semibold text-app-text dark:text-app-text">
                                      <span>Cuota {installment.number}</span>
                                      <StatusBadge label={installment.statusLabel} />
                                    </TimelineTitle>
                                    <TimelineBody className="mb-0 mt-1 text-sm text-app-muted dark:text-app-muted">
                                      Valor: <strong className="text-app-text">{formatMoney(installment.amount)}</strong> · Pagado:{" "}
                                      <strong className="text-app-text">{formatMoney(installment.paidAmount)}</strong>
                                    </TimelineBody>
                                  </TimelineContent>
                                </TimelineItem>
                              ))}
                            </Timeline>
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
                                  className="flex items-center justify-between gap-2 rounded-xl border border-app-border bg-app-surface p-3 text-sm"
                                >
                                  <div className="min-w-0">
                                    <p className="font-medium text-app-text">
                                      {formatMoney(payment.amount)}
                                    </p>
                                    <p className="break-all text-xs text-app-muted sm:text-sm">
                                      {payment.paymentDate} · {payment.reference}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </TabItem>
                      </Tabs>
                    </motion.div>
                  ) : detail.outstandingBalance <= 0 ? (
                    <motion.div
                      key="paid-off"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-800/60 dark:bg-emerald-950/40"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-100 text-emerald-600 dark:border-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-400">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6"
                          aria-hidden="true"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </div>
                      <div className="space-y-1">
                        <p className="text-base font-semibold text-emerald-800 dark:text-emerald-200">
                          Crédito terminado
                        </p>
                        <p className="text-sm text-emerald-700 dark:text-emerald-300">
                          Este crédito ya fue pagado en su totalidad. Saldo pendiente: <strong>{formatMoney(0)}</strong>.
                        </p>
                      </div>
                      {allocationsAlert}
                    </motion.div>
                  ) : (
                    <motion.form
                      key="payment"
                      onSubmit={handlePayment}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="space-y-3"
                    >
                      <div className="rounded-xl border border-app-border bg-app-surface p-3 text-sm text-app-text">
                        Saldo pendiente actual: <strong>{formatMoney(detail.outstandingBalance)}</strong>
                      </div>
                      {allocationsAlert}
                      <div>
                        <Label htmlFor="paymentAmount" className="text-app-text">Monto (COP)</Label>
                        <TextInput
                          id="paymentAmount"
                          type="number"
                          min="1"
                          required
                          className="[&_input]:rounded-xl"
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
                          className="[&_input]:rounded-xl"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                        />
                      </div>
                      <p className="text-xs text-app-muted">
                        La referencia del pago se generará automáticamente al confirmar.
                      </p>
                      <Button
                        type="submit"
                        disabled={submitting}
                        fullSized
                        className="rounded-xl bg-app-primary text-white shadow-none hover:bg-[#c50510] focus:ring-app-primary/30"
                      >
                        {submitting ? "Registrando..." : "Registrar pago"}
                      </Button>
                    </motion.form>
                  )}
                </AnimatePresence>
                </motion.div>
              </AnimatePresence>
            ) : null}
          </Card>
        </div>
      </main>

      <CreateCreditModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={async (createdId) => {
          setToast({
            type: "success",
            title: "Crédito creado correctamente",
            subtitle: createdId ? `Crédito #${createdId} registrado.` : undefined,
          });
          await loadCredits(nationalId.trim());
          if (createdId) {
            setSelectedId(createdId);
          }
        }}
      />

      <div className="fixed bottom-4 left-4 right-4 z-50 sm:bottom-5 sm:left-auto sm:right-5">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={`${toast.type}-${toast.title}-${toast.subtitle ?? ""}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <Toast className="rounded-2xl border border-app-border bg-app-card text-app-text shadow-none dark:border-app-border dark:bg-app-card dark:text-app-text">
                <div
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    toast.type === "success"
                      ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-400"
                      : "bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-400"
                  }`}
                >
                  {toast.type === "success" ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M12 9v4" />
                      <path d="M12 17h.01" />
                      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                    </svg>
                  )}
                </div>
                <div className="ml-3 text-sm font-normal">
                  <p className="font-semibold text-app-text">{toast.title}</p>
                  {toast.subtitle && (
                    <p className="mt-0.5 text-xs text-app-muted">{toast.subtitle}</p>
                  )}
                </div>
                <ToastToggle
                  onDismiss={() => setToast(null)}
                  className="ml-2 rounded-xl bg-transparent text-app-muted hover:bg-app-surface hover:text-app-text dark:bg-transparent dark:text-app-muted dark:hover:bg-app-surface dark:hover:text-app-text"
                />
              </Toast>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
    </MotionConfig>
  );
}

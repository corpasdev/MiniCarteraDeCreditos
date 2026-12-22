"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  TextInput,
} from "flowbite-react";

type CreateCreditModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (creditId?: number) => Promise<void> | void;
};

type CreateCreditResponse = {
  success: boolean;
  error?: string;
  data?: { id?: number };
};

export default function CreateCreditModal({ open, onClose, onCreated }: CreateCreditModalProps) {
  const [nationalId, setNationalId] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [devicePrice, setDevicePrice] = useState("");
  const [downPayment, setDownPayment] = useState("");
  const [installmentCount, setInstallmentCount] = useState("6");
  const [startDate, setStartDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStartDate(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date()));
  }, []);

  const resetForm = () => {
    setNationalId("");
    setClientName("");
    setClientPhone("");
    setDevicePrice("");
    setDownPayment("");
    setInstallmentCount("6");
    setError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nationalId: nationalId.trim(),
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          devicePrice: Number(devicePrice),
          downPayment: Number(downPayment),
          installmentCount: Number(installmentCount),
          startDate,
        }),
      });

      const json: CreateCreditResponse = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error ?? "No se pudo crear el crédito");
      }

      const createdId = json.data?.id;
      resetForm();
      onClose();
      await onCreated(createdId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      show={open}
      onClose={handleClose}
      size="lg"
      theme={{
        content: {
          inner: "relative flex max-h-[90dvh] flex-col rounded-2xl border border-app-border bg-app-card shadow-none",
        },
      }}
    >
      <ModalHeader className="rounded-t-2xl border-app-border bg-app-card text-app-text dark:border-app-border dark:bg-app-card dark:text-app-text">
        <span className="text-app-text">Crear crédito</span>
      </ModalHeader>
      <form onSubmit={handleSubmit}>
        <ModalBody className="space-y-4 bg-app-card text-app-text dark:bg-app-card dark:text-app-text">
          {error && (
            <Alert color="failure" className="rounded-xl border border-app-border shadow-none" onDismiss={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="createNationalId" className="text-app-text">
                Cédula
              </Label>
              <TextInput
                id="createNationalId"
                required
                inputMode="numeric"
                minLength={6}
                maxLength={10}
                pattern="\d{6,10}"
                title="No se permite texto, solo dígitos (6 a 10)"
                className="[&_input]:rounded-xl"
                placeholder="Ej. 9000000010"
                value={nationalId}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity("");
                  setNationalId(e.target.value);
                }}
                onInvalid={(e) => {
                  if (/\D/.test(e.currentTarget.value)) {
                    e.currentTarget.setCustomValidity("No se permite texto, solo dígitos.");
                  }
                }}
              />
              {/\D/.test(nationalId) && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  No se permite texto, solo dígitos.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="createClientName" className="text-app-text">
                Nombre del cliente
              </Label>
              <TextInput
                id="createClientName"
                required
                maxLength={120}
                className="[&_input]:rounded-xl"
                placeholder="Ej. Laura Gómez"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="createClientPhone" className="text-app-text">
                Teléfono de contacto
              </Label>
              <TextInput
                id="createClientPhone"
                required
                inputMode="numeric"
                minLength={10}
                maxLength={10}
                pattern="3\d{9}"
                title="Debe ser un celular colombiano de 10 dígitos (ej. 3001234567)"
                className="[&_input]:rounded-xl"
                placeholder="Ej. 3001234567"
                value={clientPhone}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity("");
                  setClientPhone(e.target.value);
                }}
                onInvalid={(e) => {
                  if (/\D/.test(e.currentTarget.value)) {
                    e.currentTarget.setCustomValidity("No se permite texto, solo dígitos.");
                  } else if (!/^3\d{9}$/.test(e.currentTarget.value)) {
                    e.currentTarget.setCustomValidity(
                      "Debe ser un celular colombiano válido de 10 dígitos (ej. 3001234567).",
                    );
                  }
                }}
              />
              {/\D/.test(clientPhone) && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  No se permite texto, solo dígitos.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="createDevicePrice" className="text-app-text">
                Valor del equipo (COP)
              </Label>
              <TextInput
                id="createDevicePrice"
                type="number"
                min="2"
                required
                className="[&_input]:rounded-xl"
                placeholder="Ej. 1500000"
                value={devicePrice}
                onChange={(e) => setDevicePrice(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="createDownPayment" className="text-app-text">
                Cuota inicial (COP)
              </Label>
              <TextInput
                id="createDownPayment"
                type="number"
                min="1"
                required
                className="[&_input]:rounded-xl"
                placeholder="Ej. 300000"
                value={downPayment}
                onChange={(e) => setDownPayment(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="createInstallmentCount" className="text-app-text">
                Número de cuotas (1 a 12)
              </Label>
              <TextInput
                id="createInstallmentCount"
                type="number"
                min="1"
                max="12"
                required
                className="[&_input]:rounded-xl"
                value={installmentCount}
                onChange={(e) => setInstallmentCount(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="createStartDate" className="text-app-text">
                Fecha de inicio
              </Label>
              <TextInput
                id="createStartDate"
                type="date"
                required
                className="[&_input]:rounded-xl"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
          </div>
        </ModalBody>

        <ModalFooter className="justify-end rounded-b-2xl border-app-border bg-app-card dark:border-app-border dark:bg-app-card">
          <Button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="rounded-xl bg-app-secondary text-white shadow-none hover:bg-[#00004d] focus:ring-app-secondary/30 dark:border dark:border-[#3A3E8F] dark:hover:bg-[#252980]"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-app-primary text-white shadow-none hover:bg-[#c50510] focus:ring-app-primary/30"
          >
            {submitting ? "Creando..." : "Crear crédito"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

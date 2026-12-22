# MiniCarteraDeCreditos

A Next.js project built with TypeScript and React.

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the result.

## Project Structure

```text
src/
├── app/            # Next.js App Router (páginas y endpoints API)
├── config/         # Configuration
├── data/           # Acceso a MySQL
├── services/       # Reglas de negocio
├── tests/          # Pruebas
├── types/          # Type definitions
├── utils/          # Utilities
└── validators/     # Validators
```

## Supuestos

- La cuota inicial es obligatoria y mayor que cero (`0 < cuota inicial < valor del equipo`). No se fija un mínimo porcentual porque el enunciado no lo pide.

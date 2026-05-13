"use client";

import { useState, useRef, useEffect } from "react";
import { TextField, ThemeToggle, Toaster, toast, Alert, Badge } from "lopes-ui";
import {
  Search,
  Package,
  AlertTriangle,
  Info,
  ClipboardList,
  ChevronDown,
  X,
  CheckCircle,
  ArrowRight,
} from "lucide-react";

// ─── types ────────────────────────────────────────────────────────────────────
interface Option {
  value: string;
  label: string;
}
interface CfopItem {
  codigo: string;
  descricao: string;
  justificativa: string;
  natureza: string;
  regime_st?: "com_st" | "sem_st" | "nao_aplicavel";
}
interface CfopResponse {
  cfops: CfopItem[];
  observacoes?: string;
  alertas?: string[];
}

// ─── data ─────────────────────────────────────────────────────────────────────
const ESTADOS: Option[] = [
  { value: "AC", label: "AC — Acre" },
  { value: "AL", label: "AL — Alagoas" },
  { value: "AP", label: "AP — Amapá" },
  { value: "AM", label: "AM — Amazonas" },
  { value: "BA", label: "BA — Bahia" },
  { value: "CE", label: "CE — Ceará" },
  { value: "DF", label: "DF — Distrito Federal" },
  { value: "ES", label: "ES — Espírito Santo" },
  { value: "GO", label: "GO — Goiás" },
  { value: "MA", label: "MA — Maranhão" },
  { value: "MT", label: "MT — Mato Grosso" },
  { value: "MS", label: "MS — Mato Grosso do Sul" },
  { value: "MG", label: "MG — Minas Gerais" },
  { value: "PA", label: "PA — Pará" },
  { value: "PB", label: "PB — Paraíba" },
  { value: "PR", label: "PR — Paraná" },
  { value: "PE", label: "PE — Pernambuco" },
  { value: "PI", label: "PI — Piauí" },
  { value: "RJ", label: "RJ — Rio de Janeiro" },
  { value: "RN", label: "RN — Rio Grande do Norte" },
  { value: "RS", label: "RS — Rio Grande do Sul" },
  { value: "RO", label: "RO — Rondônia" },
  { value: "RR", label: "RR — Roraima" },
  { value: "SC", label: "SC — Santa Catarina" },
  { value: "SP", label: "SP — São Paulo" },
  { value: "SE", label: "SE — Sergipe" },
  { value: "TO", label: "TO — Tocantins" },
  { value: "EX", label: "EX — Exterior" },
];

const OPERACOES: Option[] = [
  {
    value: "Venda de mercadoria adquirida de terceiros para revenda",
    label: "Venda — mercadoria de terceiros p/ revenda",
  },
  { value: "Venda de produção própria", label: "Venda — produção própria" },
  {
    value: "Transferência de mercadoria entre filiais",
    label: "Transferência entre filiais",
  },
  { value: "Devolução de compra", label: "Devolução de compra" },
  { value: "Devolução de venda", label: "Devolução de venda" },
  { value: "Compra de mercadoria para revenda", label: "Compra para revenda" },
  {
    value: "Compra de matéria-prima para industrialização",
    label: "Compra — matéria-prima p/ industrialização",
  },
  { value: "Compra para uso e consumo", label: "Compra para uso e consumo" },
  {
    value: "Compra de ativo imobilizado",
    label: "Compra de ativo imobilizado",
  },
  { value: "Venda de ativo imobilizado", label: "Venda de ativo imobilizado" },
  {
    value: "Remessa para conserto ou reparo",
    label: "Remessa para conserto / reparo",
  },
  {
    value: "Retorno de conserto ou reparo",
    label: "Retorno de conserto / reparo",
  },
  {
    value: "Remessa em bonificação (brinde)",
    label: "Remessa em bonificação (brinde)",
  },
  { value: "Exportação de mercadoria", label: "Exportação de mercadoria" },
  { value: "Importação de mercadoria", label: "Importação de mercadoria" },
  {
    value: "Remessa por conta e ordem de terceiros",
    label: "Remessa p/ conta e ordem de terceiros",
  },
  {
    value: "Transferência de produção própria entre filiais",
    label: "Transf. de produção própria entre filiais",
  },
];

const OPCOES_ST: Option[] = [
  { value: "sim", label: "Sim — produto sujeito a ST" },
  { value: "nao", label: "Não — produto sem ST" },
  { value: "nao_sei", label: "Não sei / verificar" },
];

// ─── Combo: select com busca (dark-mode aware) ─────────────────────────────────
function Combo({
  label,
  options,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const chosen = options.find((o) => o.value === value);
  const filtered = q
    ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))
    : options;

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQ("");
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div ref={ref} className="relative">
      <label className="block text-[11px] font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <button
        type="button"
        onClick={() => {
          setOpen((p) => !p);
          setQ("");
        }}
        className="w-full h-10 px-3 rounded-xl border text-sm text-left flex items-center justify-between gap-2 transition
                   bg-white dark:bg-zinc-800
                   border-slate-300 dark:border-zinc-600
                   hover:border-blue-400 dark:hover:border-blue-500
                   focus:outline-none focus:ring-2 focus:ring-blue-500/30"
      >
        <span
          className={
            chosen
              ? "text-slate-900 dark:text-zinc-100 truncate"
              : "text-slate-400 dark:text-zinc-500 truncate"
          }
        >
          {chosen ? chosen.label : (placeholder ?? "Selecione")}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {value && (
            <span
              onMouseDown={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="text-slate-400 hover:text-red-400 transition rounded p-0.5"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown
            className={
              "w-4 h-4 text-slate-400 transition-transform duration-150" +
              (open ? " rotate-180" : "")
            }
          />
        </div>
      </button>
      {open && (
        <div
          className="absolute z-50 top-full mt-1 w-full rounded-xl shadow-xl overflow-hidden
                        bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-600"
        >
          <div className="p-2 border-b border-slate-100 dark:border-zinc-700">
            <input
              autoFocus
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar..."
              className="w-full h-8 px-3 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:ring-blue-400
                         bg-slate-50 dark:bg-zinc-700 border-slate-200 dark:border-zinc-600
                         text-slate-800 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-500"
            />
          </div>
          <div className="max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <p className="text-xs text-slate-400 py-4 text-center">
                Nenhum resultado
              </p>
            )}
            {filtered.map((o) => (
              <button
                key={o.value}
                type="button"
                onMouseDown={() => {
                  onChange(o.value);
                  setOpen(false);
                  setQ("");
                }}
                className={
                  "w-full text-left px-3 py-2 text-sm transition " +
                  (o.value === value
                    ? "bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-semibold"
                    : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-700/60")
                }
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── page ──────────────────────────────────────────────────────────────────────
export default function Home() {
  const [ncm, setNcm] = useState("");
  const [origem, setOrigem] = useState("");
  const [destino, setDestino] = useState("");
  const [operacao, setOperacao] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CfopResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [temST, setTemST] = useState("");
  const [isZFM, setIsZFM] = useState(false);

  const isInterestadual =
    origem &&
    destino &&
    origem !== destino &&
    origem !== "EX" &&
    destino !== "EX";
  const isInternacional = origem === "EX" || destino === "EX";
  const tipoLabel = isInternacional
    ? "Internacional"
    : isInterestadual
      ? "Interestadual"
      : origem && destino
        ? "Intraestadual"
        : null;
  const tipoVariant = isInternacional
    ? "violet"
    : isInterestadual
      ? "warning"
      : "teal";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ncm.trim() || !origem || !destino || !operacao) {
      toast.error("Preencha todos os campos.");
      return;
    }
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch("/api/cfop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ncm,
          origem,
          destino,
          tipoOperacao: operacao,
          temST,
          isZFM,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro desconhecido.");
        return;
      }
      setResult(data);
      const n = data.cfops?.length ?? 0;
      toast.success(n + " CFOP(s) encontrado(s)");
    } catch {
      setError("Falha na comunicação com o servidor.");
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setNcm("");
    setOrigem("");
    setDestino("");
    setOperacao("");
    setTemST("");
    setIsZFM(false);
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col min-h-screen md:h-screen md:overflow-hidden bg-slate-100 dark:bg-zinc-900">
      <Toaster position="top-right" />

      {/* ── header ── */}
      <header className="flex-shrink-0 h-14 bg-white dark:bg-zinc-800 border-b border-slate-200 dark:border-zinc-700 flex items-center px-6 gap-3">
        <img src="/icon.png" alt="Qual o CFOP" className="w-8 h-8" />
        <span className="font-bold text-slate-900 dark:text-zinc-100 text-sm">
          Qual o CFOP?
        </span>
        <span className="text-xs text-slate-400 hidden md:inline">
          — Consulta tributária via IA
        </span>
        <div className="ml-auto flex items-center gap-3">
          <ThemeToggle />
        </div>
      </header>

      {/* ── body ── */}
      <div className="flex flex-col md:flex-row md:flex-1 md:overflow-hidden">
        {/* ── sidebar ── */}
        <aside className="w-full md:w-80 md:flex-shrink-0 bg-white dark:bg-zinc-800 border-b md:border-b-0 md:border-r border-slate-200 dark:border-zinc-700 flex flex-col">
          <div className="p-6 flex-1">
            <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-5">
              Dados da operação
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField
                label="NCM"
                placeholder="Ex: 8471.60.53"
                value={ncm}
                onChange={(e) => setNcm(e.target.value)}
                maxLength={10}
                leftIcon={<Package className="w-4 h-4" />}
                size="md"
              />

              <Combo
                label="Estado de Origem"
                options={ESTADOS}
                value={origem}
                onChange={setOrigem}
              />
              <Combo
                label="Estado de Destino"
                options={ESTADOS}
                value={destino}
                onChange={setDestino}
              />

              {tipoLabel && (
                <div className="flex items-center gap-2">
                  <Badge
                    variant={tipoVariant as "violet" | "warning" | "teal"}
                    size="sm"
                    label={tipoLabel}
                  />
                  <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-zinc-400">
                    {origem} <ArrowRight className="w-3 h-3" /> {destino}
                  </span>
                </div>
              )}

              <Combo
                label="Tipo de Operação"
                options={OPERACOES}
                value={operacao}
                onChange={setOperacao}
              />

              <Combo
                label="Produto com ST?"
                options={OPCOES_ST}
                value={temST}
                onChange={setTemST}
                placeholder="Selecione (opcional)"
              />

              {/* Toggle ZFM */}
              <label
                className="flex items-center gap-3 cursor-pointer select-none rounded-xl border px-3 py-2.5
                                border-amber-200 bg-amber-50 dark:border-amber-800/50 dark:bg-amber-950/30
                                hover:border-amber-300 dark:hover:border-amber-700 transition"
              >
                <input
                  type="checkbox"
                  checked={isZFM}
                  onChange={(e) => setIsZFM(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 flex-shrink-0"
                />
                <span className="text-xs font-medium text-amber-800 dark:text-amber-300 leading-snug">
                  Empresa na Zona Franca de Manaus
                </span>
              </label>

              <div className="pt-1 space-y-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold
                             flex items-center justify-center gap-2 transition shadow-sm
                             disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Consultando...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" /> Consultar CFOP
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={loading}
                  className="w-full h-9 rounded-xl border text-sm transition disabled:opacity-40
                             border-slate-200 dark:border-zinc-600
                             text-slate-500 dark:text-zinc-400
                             hover:bg-slate-50 dark:hover:bg-zinc-700/50
                             hover:text-slate-700 dark:hover:text-zinc-200"
                >
                  Limpar campos
                </button>
              </div>
            </form>
          </div>

          <div className="p-4 border-t border-slate-100 dark:border-zinc-700">
            <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-relaxed">
              Consulta orientativa. Confirme sempre com um contador ou
              especialista tributário.
            </p>
          </div>
        </aside>

        {/* ── results ── */}
        <main className="flex-1 overflow-y-auto bg-slate-100 dark:bg-zinc-900 md:min-h-0">
          {!result && !error && !loading && (
            <div className="min-h-[220px] md:h-full flex flex-col items-center justify-center gap-4 text-center px-8">
              <div className="w-20 h-20 rounded-3xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 shadow-sm flex items-center justify-center">
                <ClipboardList className="w-9 h-9 text-slate-300 dark:text-zinc-600" />
              </div>
              <div>
                <p className="text-base font-bold text-slate-500 dark:text-zinc-400">
                  Nenhuma consulta ainda
                </p>
                <p className="text-sm text-slate-400 dark:text-zinc-500 mt-1">
                  Preencha os dados e clique em Consultar CFOP
                </p>
              </div>
            </div>
          )}

          {loading && (
            <div className="min-h-[200px] md:h-full flex flex-col items-center justify-center gap-4">
              <div className="w-10 h-10 border-[3px] border-blue-200 dark:border-blue-900 border-t-blue-500 rounded-full animate-spin" />
              <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium">
                Consultando a IA...
              </p>
            </div>
          )}

          {error && (
            <div className="p-6">
              <Alert
                variant="danger"
                title="Erro na consulta"
                description={error}
                icon={AlertTriangle}
              />
            </div>
          )}

          {result && (
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {result.cfops.map((item, i) => {
                  const saida =
                    item.natureza === "saída" || item.natureza === "saida";
                  return (
                    <div
                      key={i}
                      className="bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-sm overflow-hidden"
                    >
                      <div className="px-5 pt-5 pb-4 border-b border-slate-100 dark:border-zinc-700 flex items-center gap-3">
                        <span className="text-4xl font-mono font-black text-blue-600 dark:text-blue-400 tracking-tight leading-none">
                          {item.codigo}
                        </span>
                        <Badge
                          variant={saida ? "orange" : "success"}
                          size="sm"
                          label={saida ? "↑ Saída" : "↓ Entrada"}
                        />
                        {item.regime_st === "com_st" && (
                          <Badge variant="warning" size="sm" label="ST" />
                        )}
                        {item.regime_st === "sem_st" && (
                          <Badge variant="default" size="sm" label="Sem ST" />
                        )}
                      </div>
                      <div className="px-5 py-4 space-y-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 leading-snug">
                          {item.descricao}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                          {item.justificativa}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {result.observacoes && (
                <Alert
                  variant="info"
                  title="Observações"
                  description={result.observacoes}
                  icon={Info}
                />
              )}

              {result.alertas && result.alertas.length > 0 && (
                <Alert
                  variant="warning"
                  title="Atenção"
                  icon={AlertTriangle}
                  description={
                    <ul className="space-y-1 mt-1">
                      {result.alertas.map((a, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-sm"
                        >
                          <span className="mt-0.5">•</span>
                          {a}
                        </li>
                      ))}
                    </ul>
                  }
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

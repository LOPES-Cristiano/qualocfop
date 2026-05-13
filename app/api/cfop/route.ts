import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const model = genAI.getGenerativeModel(
  { model: "gemini-2.5-flash" },
  { apiVersion: "v1beta" },
);

const GENERATION_CONFIG = {
  thinkingConfig: { thinkingBudget: 0 },
  maxOutputTokens: 2048,
  temperature: 0.1,
  responseMimeType: "application/json",
} as const;

export async function POST(req: NextRequest) {
  const { ncm, origem, destino, tipoOperacao, temST, isZFM } =
    await req.json();

  if (!ncm || !origem || !destino || !tipoOperacao) {
    return NextResponse.json(
      { error: "Preencha todos os campos obrigatórios." },
      { status: 400 },
    );
  }

  const isIntra = origem === destino;
  const isExterior = origem === "EX" || destino === "EX";
  const envolveAM = origem === "AM" || destino === "AM";
  const envolveRO = origem === "RO" || destino === "RO";

  const tipoLabel = isExterior
    ? "Internacional — prefixo 3.xxx (entrada) / 7.xxx (saída)"
    : isIntra
      ? "Intraestadual — prefixo 1.xxx (entrada) / 5.xxx (saída)"
      : "Interestadual — prefixo 2.xxx (entrada) / 6.xxx (saída)";

  const contextoST =
    temST === "sim"
      ? "PRODUTO SUJEITO A ST: Sim"
      : temST === "nao"
        ? "PRODUTO SUJEITO A ST: Não — usar CFOPs sem ST"
        : "PRODUTO SUJEITO A ST: Não informado — se pertinente, oriente sobre ambas as situações nos alertas";

  const contextoZFM = isZFM
    ? "EMPRESA NA ZFM: Sim — a empresa emissora está localizada na Zona Franca de Manaus"
    : "";

  const blocoZFM =
    envolveAM || isZFM
      ? `
=== ZONA FRANCA DE MANAUS — REGRAS OBRIGATÓRIAS ===
- A ZFM é área de livre comércio em Manaus/AM (Decreto-Lei 288/67, Lei 5.173/66).
- Operações COM DESTINO à ZFM: ISENÇÃO total de ICMS (Convênio ICMS 65/88) e NÃO há cobrança de ICMS-ST.
- O substituto tributário que já reteve ICMS-ST e posteriormente remete à ZFM tem DIREITO AO RESSARCIMENTO do imposto retido.
- CFOPs exclusivos para saídas destinadas à ZFM e Áreas de Livre Comércio (ALC):
    6.109 — Venda de produção própria destinada à ZFM/ALC (isenta de ICMS)
    6.110 — Venda de mercadoria adquirida de terceiros destinada à ZFM/ALC (isenta de ICMS)
    6.111 — Venda de produção própria em consignação para a ZFM
    6.112 — Venda de mercadoria de terceiros em consignação para a ZFM
    6.113 — Venda de produção própria com ST enviada anteriormente à ZFM
    6.114 — Venda de mercadoria de terceiros com ST enviada anteriormente à ZFM
- CFOPs para entradas COM ORIGEM na ZFM/ALC:
    1.109 / 2.109 — Compra de mercadoria produzida na ZFM com benefício fiscal
    1.116 / 2.116 — Compra de produção por encomenda realizada em ZFM
- Nota fiscal de remessa para ZFM DEVE conter: "Isento de ICMS conforme Decreto-Lei 288/67 e Convênio ICMS 65/88" e o número de inscrição do destinatário na SUFRAMA.
- Devolução de mercadoria para a ZFM: CFOP 5.109 ou 5.110 (intraestadual), 6.109 ou 6.110 (interestadual).
`
      : "";

  const blocoRO = envolveRO
    ? `
=== RONDÔNIA — REGRAS DE ST ===
- RO possui participação LIMITADA em Protocolos e Convênios ICMS de substituição tributária.
- Muitos produtos que têm ST em estados como SP, MG, PR NÃO possuem ST nas operações com destino a RO.
- A adesão de RO deve ser verificada individualmente para cada produto/NCM no Protocolo ou Convênio ICMS aplicável.
- Na ausência de protocolo bilateral entre o estado de origem e RO para o NCM em questão: usar CFOP SEM ST e alertar o usuário para confirmar com a SEFIN-RO.
- Indique nos alertas a necessidade de verificação do protocolo ICMS vigente entre ${origem} e RO.
`
    : "";

  const prompt = `Você é especialista em legislação tributária brasileira: CFOP, ICMS, ICMS-ST, Zona Franca de Manaus, Simples Nacional.
Retorne SOMENTE o JSON solicitado, sem markdown, sem texto extra antes ou depois.

=== OPERAÇÃO ===
NCM: ${ncm}
Fluxo: ${origem} → ${destino}
Tipo: ${tipoLabel}
Operação: ${tipoOperacao}
${contextoST}
${contextoZFM}
${blocoZFM}${blocoRO}
=== SUBSTITUIÇÃO TRIBUTÁRIA — REFERÊNCIA RÁPIDA ===
SAÍDAS COM ST (substituto retém imposto na fonte):
  5.401 / 6.401 — Venda de produção própria com ST (substituto)
  5.403 / 6.403 — Venda de mercadoria de terceiros com ST (substituto)
SAÍDAS SEM ST ou SUBSTITUÍDO (ICMS-ST já retido na etapa anterior):
  5.101 / 6.101 — Venda de produção própria sem ST
  5.102 / 6.102 — Venda de mercadoria de terceiros sem ST
  5.402 / 6.402 — Venda de produção própria (substituído — ST já retida)
  5.405 / 6.405 — Venda de mercadoria de terceiros (substituído — ST já retida)
ENTRADAS COM ST:
  1.401 / 2.401 — Compra para industrialização com ST
  1.403 / 2.403 — Compra para uso e consumo com ST
  1.406 / 2.406 — Compra de ativo imobilizado com ST
ENTRADAS SEM ST:
  1.101 / 2.101 — Compra de produção própria do fornecedor para industrialização
  1.102 / 2.102 — Compra de mercadoria de terceiros para revenda
DEVOLUÇÕES:
  5.201 / 6.201 — Devolução de compra de produção do fornecedor
  5.202 / 6.202 — Devolução de compra de mercadoria de terceiros
  1.201 / 2.201 — Devolução de venda de produção própria
  1.202 / 2.202 — Devolução de venda de mercadoria de terceiros
  5.410 / 6.410 — Devolução de compra com ST (substituto)
  1.410 / 2.410 — Devolução de compra de mercadoria com ST (entrada)

=== FORMATO DE RESPOSTA (JSON puro, sem markdown) ===
{
  "cfops": [
    {
      "codigo": "X.XXX",
      "descricao": "Descrição oficial do CFOP conforme AJUSTE SINIEF 07/01",
      "justificativa": "Explicação objetiva de por que este CFOP se aplica, citando as regras específicas (ZFM, ST, etc.)",
      "natureza": "entrada ou saída",
      "regime_st": "com_st ou sem_st ou nao_aplicavel"
    }
  ],
  "observacoes": "Observações gerais sobre a operação, incluindo obrigações acessórias relevantes",
  "alertas": ["alerta pontual 1", "alerta pontual 2"]
}`;

  try {
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: GENERATION_CONFIG as Record<string, unknown>,
    });
    const text = result.response.text().trim();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: "Resposta inválida da IA. Tente novamente." },
        { status: 500 },
      );
    }

    const data = JSON.parse(jsonMatch[0]);
    return NextResponse.json(data);
  } catch (err) {
    console.error("Gemini error:", err);
    return NextResponse.json(
      { error: "Erro ao consultar a IA. Verifique a chave de API." },
      { status: 500 },
    );
  }
}

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const ETAPAS = ["Prospecto", "Contactado", "Demo Agendada", "Propuesta Enviada", "Negociación", "Cerrado ✓", "Perdido"];
const TIPOS = ["Médico Independiente", "Grupo Médico / Red", "Clínica Privada"];
const ESPECIALIDADES = ["Radiología", "Cardiología", "Oncología", "Medicina Interna", "Urgencias", "UCI", "Patología", "Otra"];
const CIUDADES = ["Bogotá", "Medellín", "Cali", "Barranquilla", "Bucaramanga", "Pereira", "Manizales", "Otra"];

const ETAPA_COLORS = {
  "Prospecto": "#3b82f6",
  "Contactado": "#8b5cf6",
  "Demo Agendada": "#f59e0b",
  "Propuesta Enviada": "#06b6d4",
  "Negociación": "#f97316",
  "Cerrado ✓": "#10b981",
  "Perdido": "#6b7280"
};

const DEMO_PROSPECTOS = [
  { id: 1, nombre: "Dr. Carlos Mendoza", tipo: "Médico Independiente", especialidad: "Radiología", ciudad: "Medellín", email: "c.mendoza@clinicaejemplo.com", telefono: "+57 300 123 4567", etapa: "Demo Agendada", fechaContacto: "2026-03-15", notas: "Muy interesado en módulo de rayos X. Demo el 25 marzo.", valorEstimado: 4800000 },
  { id: 2, nombre: "Red Médica Salud Plus", tipo: "Grupo Médico / Red", especialidad: "Medicina Interna", ciudad: "Bogotá", email: "gerencia@saludplus.com.co", telefono: "+57 310 987 6543", etapa: "Propuesta Enviada", fechaContacto: "2026-03-10", notas: "Red de 12 médicos. Esperando respuesta del comité.", valorEstimado: 28800000 },
  { id: 3, nombre: "Clínica Santa María", tipo: "Clínica Privada", especialidad: "Urgencias", ciudad: "Cali", email: "director@csantamaria.co", telefono: "+57 320 456 7890", etapa: "Contactado", fechaContacto: "2026-03-18", notas: "Primer contacto positivo. Agendar llamada de descubrimiento.", valorEstimado: 14400000 },
  { id: 4, nombre: "Dra. Ana Restrepo", tipo: "Médico Independiente", especialidad: "Cardiología", ciudad: "Medellín", email: "arestrepo@cardio.co", telefono: "+57 315 234 5678", etapa: "Cerrado ✓", fechaContacto: "2026-02-20", notas: "Firmó contrato anual. Onboarding completado.", valorEstimado: 4800000 },
  { id: 5, nombre: "Grupo Oncológico del Norte", tipo: "Grupo Médico / Red", especialidad: "Oncología", ciudad: "Barranquilla", email: "info@oncologicolnorte.com", telefono: "+57 301 345 6789", etapa: "Prospecto", fechaContacto: "2026-03-20", notas: "Lead identificado en congreso ACHO.", valorEstimado: 19200000 },
];

const formatCOP = (v) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v);

export default function App() {
  const [prospectos, setProspectos] = useState(DEMO_PROSPECTOS);
  const [vista, setVista] = useState("pipeline"); // pipeline | tabla | detalle | nuevo
  const [seleccionado, setSeleccionado] = useState(null);
  const [filtroTipo, setFiltroTipo] = useState("Todos");
  const [filtroEtapa, setFiltroEtapa] = useState("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [modalIA, setModalIA] = useState(false);
  const [tipoIA, setTipoIA] = useState(null);
  const [iaLoading, setIaLoading] = useState(false);
  const [iaOutput, setIaOutput] = useState("");
  const [formData, setFormData] = useState({ nombre: "", tipo: TIPOS[0], especialidad: ESPECIALIDADES[0], ciudad: CIUDADES[0], email: "", telefono: "", notas: "", valorEstimado: "", etapa: "Prospecto" });

  const filtrados = prospectos.filter(p => {
    const matchTipo = filtroTipo === "Todos" || p.tipo === filtroTipo;
    const matchEtapa = filtroEtapa === "Todas" || p.etapa === filtroEtapa;
    const matchBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || p.ciudad.toLowerCase().includes(busqueda.toLowerCase());
    return matchTipo && matchEtapa && matchBusqueda;
  });

  const totalPipeline = prospectos.filter(p => p.etapa !== "Perdido").reduce((a, p) => a + p.valorEstimado, 0);
  const cerrados = prospectos.filter(p => p.etapa === "Cerrado ✓").reduce((a, p) => a + p.valorEstimado, 0);
  const enProceso = prospectos.filter(p => !["Cerrado ✓", "Perdido", "Prospecto"].includes(p.etapa)).length;

  const llamarIA = async (tipo, prospecto) => {
    setTipoIA(tipo);
    setModalIA(true);
    setIaLoading(true);
    setIaOutput("");

    const prompts = {
      propuesta: `Eres el asistente comercial de Lucas AI Colombia, una plataforma de inteligencia artificial clínica (SaaS) para el sector salud colombiano. Lucas AI analiza imágenes médicas y datos clínicos con IA para apoyar el diagnóstico médico.

Genera una propuesta comercial profesional y persuasiva en español para este prospecto:
- Nombre: ${prospecto.nombre}
- Tipo: ${prospecto.tipo}
- Especialidad: ${prospecto.especialidad}
- Ciudad: ${prospecto.ciudad}
- Notas: ${prospecto.notas}

La propuesta debe incluir:
1. Saludo personalizado
2. Problema que resuelve Lucas AI para su especialidad específica
3. Beneficios concretos (eficiencia diagnóstica, reducción de tiempos, cumplimiento normativo CUPS/RIPS)
4. Plan recomendado con precio mensual aproximado en COP
5. Próximos pasos claros
6. Cierre con llamada a la acción

Precio referencia: Médico individual ~$400.000 COP/mes, Grupo médico ~$1.200.000-2.400.000 COP/mes, Clínica privada ~$1.200.000 COP/mes por sede.
Tono: profesional, cálido, orientado al médico colombiano. Máximo 400 palabras.`,

      email: `Eres el asistente comercial de Lucas AI Colombia. Redacta un email de prospección inicial en español para:
- Nombre: ${prospecto.nombre}
- Tipo: ${prospecto.tipo}  
- Especialidad: ${prospecto.especialidad}
- Ciudad: ${prospecto.ciudad}

El email debe:
- Ser conciso (máximo 150 palabras)
- Generar curiosidad sin revelar todo
- Mencionar un beneficio específico para su especialidad
- Incluir una invitación clara a una demo de 20 minutos
- Tono: profesional pero cercano, colombiano
- Firmado por: Juan (Axon Strategic Brands, representante exclusivo Lucas AI Colombia)
- Incluir asunto del email`,

      seguimiento: `Eres el asistente comercial de Lucas AI Colombia. Redacta un email de seguimiento en español para:
- Nombre: ${prospecto.nombre}
- Etapa actual: ${prospecto.etapa}
- Notas: ${prospecto.notas}
- Fecha último contacto: ${prospecto.fechaContacto}

El email de seguimiento debe:
- Referenciar el contacto anterior
- Agregar valor nuevo (dato, caso de éxito, funcionalidad relevante)
- Crear urgencia suave
- Proponer acción concreta y fácil
- Máximo 120 palabras
- Firmado por Juan / Axon Strategic Brands`,

      demo: `Eres el asistente comercial de Lucas AI Colombia. Prepara un guión de demo de 20 minutos en español para:
- Prospecto: ${prospecto.nombre}
- Tipo: ${prospecto.tipo}
- Especialidad: ${prospecto.especialidad}
- Notas relevantes: ${prospecto.notas}

El guión debe incluir:
1. Apertura (2 min): romper el hielo y confirmar dolor principal
2. Discovery rápido (3 min): 3 preguntas clave para personalizar
3. Demo núcleo (10 min): mostrar las 3 funciones más relevantes para su especialidad
4. Casos de éxito (2 min): ejemplo concreto del sector salud colombiano
5. Cierre (3 min): propuesta de siguiente paso
Incluye qué pantallas mostrar y qué decir en cada momento.`
    };

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompts[tipo] }]
        })
      });
      const data = await response.json();
      const texto = data.content?.map(b => b.text || "").join("") || "Error al generar contenido.";
      setIaOutput(texto);
    } catch (e) {
      setIaOutput("Error de conexión. Intenta nuevamente.");
    }
    setIaLoading(false);
  };

  const guardarProspecto = () => {
    const nuevo = { ...formData, id: Date.now(), fechaContacto: new Date().toISOString().split("T")[0], valorEstimado: parseInt(formData.valorEstimado) || 0 };
    setProspectos(prev => [nuevo, ...prev]);
    setVista("pipeline");
    setFormData({ nombre: "", tipo: TIPOS[0], especialidad: ESPECIALIDADES[0], ciudad: CIUDADES[0], email: "", telefono: "", notas: "", valorEstimado: "", etapa: "Prospecto" });
  };

  const actualizarEtapa = (id, nuevaEtapa) => {
    setProspectos(prev => prev.map(p => p.id === id ? { ...p, etapa: nuevaEtapa } : p));
    if (seleccionado?.id === id) setSeleccionado(prev => ({ ...prev, etapa: nuevaEtapa }));
  };

  const etapasPipeline = ETAPAS.slice(0, 6);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0a0f1e", minHeight: "100vh", color: "#e2e8f0" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@700;800&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #0d1b3e 0%, #0a0f1e 100%)", borderBottom: "1px solid rgba(99,179,237,0.15)", padding: "0 24px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #3b82f6, #06b6d4)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>⚕</div>
            <div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 17, color: "#fff", lineHeight: 1 }}>Lucas AI</div>
              <div style={{ fontSize: 10, color: "#64748b", letterSpacing: 2, textTransform: "uppercase" }}>CRM Comercial</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {[["pipeline", "⬡ Pipeline"], ["tabla", "≡ Tabla"]].map(([v, label]) => (
              <button key={v} onClick={() => setVista(v)} style={{ padding: "6px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500, background: vista === v ? "rgba(59,130,246,0.2)" : "transparent", color: vista === v ? "#60a5fa" : "#64748b", transition: "all 0.2s" }}>{label}</button>
            ))}
            <button onClick={() => setVista("nuevo")} style={{ padding: "6px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, background: "linear-gradient(135deg, #3b82f6, #06b6d4)", color: "#fff", marginLeft: 8 }}>+ Nuevo</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 24px" }}>

        {/* KPIs */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          {[
            { label: "Total Pipeline", value: formatCOP(totalPipeline), icon: "◈", color: "#3b82f6" },
            { label: "Ingresos Cerrados", value: formatCOP(cerrados), icon: "✓", color: "#10b981" },
            { label: "En Proceso", value: enProceso + " prospectos", icon: "⟳", color: "#f59e0b" },
            { label: "Total Prospectos", value: prospectos.length, icon: "◉", color: "#8b5cf6" }
          ].map((kpi, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid rgba(255,255,255,0.07)`, borderRadius: 14, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: 12, right: 16, fontSize: 22, opacity: 0.15, color: kpi.color }}>{kpi.icon}</div>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>{kpi.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9" }}>{kpi.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Filtros */}
        {(vista === "pipeline" || vista === "tabla") && (
          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
            <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="🔍  Buscar prospecto o ciudad..." style={{ flex: 1, minWidth: 200, padding: "8px 14px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)", color: "#e2e8f0", fontSize: 13, outline: "none" }} />
            <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "#0d1b3e", color: "#cbd5e1", fontSize: 13, cursor: "pointer" }}>
              <option>Todos</option>
              {TIPOS.map(t => <option key={t}>{t}</option>)}
            </select>
            <select value={filtroEtapa} onChange={e => setFiltroEtapa(e.target.value)} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "#0d1b3e", color: "#cbd5e1", fontSize: 13, cursor: "pointer" }}>
              <option>Todas</option>
              {ETAPAS.map(e => <option key={e}>{e}</option>)}
            </select>
          </div>
        )}

        {/* VISTA PIPELINE (Kanban) */}
        {vista === "pipeline" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12, overflowX: "auto" }}>
            {etapasPipeline.map(etapa => {
              const cards = filtrados.filter(p => p.etapa === etapa);
              return (
                <div key={etapa} style={{ minWidth: 160 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, padding: "6px 10px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: `1px solid ${ETAPA_COLORS[etapa]}33` }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: ETAPA_COLORS[etapa], flexShrink: 0 }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", flex: 1 }}>{etapa}</span>
                    <span style={{ fontSize: 11, color: ETAPA_COLORS[etapa], fontWeight: 700 }}>{cards.length}</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {cards.map(p => (
                      <motion.div key={p.id} whileHover={{ scale: 1.02 }} onClick={() => { setSeleccionado(p); setVista("detalle"); }}
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 14px", cursor: "pointer", transition: "border-color 0.2s" }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "#f1f5f9", marginBottom: 4, lineHeight: 1.3 }}>{p.nombre}</div>
                        <div style={{ fontSize: 10, color: "#64748b", marginBottom: 6 }}>{p.especialidad} · {p.ciudad}</div>
                        <div style={{ fontSize: 11, color: ETAPA_COLORS[etapa], fontWeight: 600 }}>{formatCOP(p.valorEstimado)}/año</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* VISTA TABLA */}
        {vista === "tabla" && (
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  {["Nombre", "Tipo", "Especialidad", "Ciudad", "Etapa", "Valor Anual", "Acciones"].map(h => (
                    <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtrados.map(p => (
                  <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", cursor: "pointer" }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.03)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    <td style={{ padding: "12px 16px" }} onClick={() => { setSeleccionado(p); setVista("detalle"); }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#f1f5f9" }}>{p.nombre}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{p.email}</div>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 12, color: "#94a3b8" }}>{p.tipo}</td>
                    <td style={{ padding: "12px 16px", fontSize: 12, color: "#94a3b8" }}>{p.especialidad}</td>
                    <td style={{ padding: "12px 16px", fontSize: 12, color: "#94a3b8" }}>{p.ciudad}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, background: `${ETAPA_COLORS[p.etapa]}22`, color: ETAPA_COLORS[p.etapa] }}>{p.etapa}</span>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "#60a5fa" }}>{formatCOP(p.valorEstimado)}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {["propuesta", "email", "seguimiento"].map(tipo => (
                          <button key={tipo} onClick={(e) => { e.stopPropagation(); llamarIA(tipo, p); }}
                            style={{ padding: "4px 8px", fontSize: 10, borderRadius: 6, border: "1px solid rgba(99,179,237,0.3)", background: "rgba(59,130,246,0.1)", color: "#60a5fa", cursor: "pointer", fontWeight: 600, textTransform: "capitalize" }}>
                            {tipo === "propuesta" ? "📄" : tipo === "email" ? "✉" : "🔄"}
                          </button>
                        ))}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VISTA DETALLE */}
        {vista === "detalle" && seleccionado && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <button onClick={() => setVista("pipeline")} style={{ background: "none", border: "none", color: "#60a5fa", cursor: "pointer", fontSize: 13, marginBottom: 20, display: "flex", alignItems: "center", gap: 6 }}>← Volver al Pipeline</button>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 20 }}>
              <div>
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                    <div>
                      <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800, color: "#f1f5f9", margin: 0 }}>{seleccionado.nombre}</h2>
                      <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: 14 }}>{seleccionado.tipo} · {seleccionado.especialidad} · {seleccionado.ciudad}</p>
                    </div>
                    <span style={{ padding: "6px 16px", borderRadius: 20, background: `${ETAPA_COLORS[seleccionado.etapa]}22`, color: ETAPA_COLORS[seleccionado.etapa], fontWeight: 700, fontSize: 13 }}>{seleccionado.etapa}</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                    <div><div style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>EMAIL</div><div style={{ fontSize: 14, color: "#cbd5e1" }}>{seleccionado.email}</div></div>
                    <div><div style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>TELÉFONO</div><div style={{ fontSize: 14, color: "#cbd5e1" }}>{seleccionado.telefono}</div></div>
                    <div><div style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>VALOR ANUAL EST.</div><div style={{ fontSize: 18, fontWeight: 700, color: "#60a5fa" }}>{formatCOP(seleccionado.valorEstimado)}</div></div>
                    <div><div style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>PRIMER CONTACTO</div><div style={{ fontSize: 14, color: "#cbd5e1" }}>{seleccionado.fechaContacto}</div></div>
                  </div>
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 16 }}>
                    <div style={{ fontSize: 11, color: "#475569", marginBottom: 8 }}>NOTAS</div>
                    <p style={{ fontSize: 14, color: "#94a3b8", margin: 0, lineHeight: 1.6 }}>{seleccionado.notas}</p>
                  </div>
                </div>

                {/* Avanzar etapa */}
                <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: 20, marginBottom: 20 }}>
                  <div style={{ fontSize: 12, color: "#475569", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Mover a etapa</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {ETAPAS.map(e => (
                      <button key={e} onClick={() => actualizarEtapa(seleccionado.id, e)}
                        style={{ padding: "6px 14px", borderRadius: 20, border: `1px solid ${seleccionado.etapa === e ? ETAPA_COLORS[e] : "rgba(255,255,255,0.1)"}`, background: seleccionado.etapa === e ? `${ETAPA_COLORS[e]}22` : "transparent", color: seleccionado.etapa === e ? ETAPA_COLORS[e] : "#64748b", fontSize: 12, cursor: "pointer", fontWeight: seleccionado.etapa === e ? 700 : 400 }}>
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Panel IA */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ background: "rgba(59,130,246,0.05)", border: "1px solid rgba(59,130,246,0.2)", borderRadius: 14, padding: 20 }}>
                  <div style={{ fontSize: 12, color: "#60a5fa", marginBottom: 16, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>⚡ Asistente IA</div>
                  {[
                    { tipo: "propuesta", label: "📄 Generar Propuesta", desc: "Propuesta personalizada lista para enviar" },
                    { tipo: "email", label: "✉ Email de Prospección", desc: "Primer contacto persuasivo" },
                    { tipo: "seguimiento", label: "🔄 Email Seguimiento", desc: "Follow-up según etapa actual" },
                    { tipo: "demo", label: "🎯 Guión de Demo", desc: "Script para demo de 20 minutos" },
                  ].map(({ tipo, label, desc }) => (
                    <button key={tipo} onClick={() => llamarIA(tipo, seleccionado)}
                      style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid rgba(59,130,246,0.2)", background: "rgba(59,130,246,0.08)", color: "#e2e8f0", cursor: "pointer", textAlign: "left", marginBottom: 8, transition: "all 0.2s" }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(59,130,246,0.18)"}
                      onMouseLeave={e => e.currentTarget.style.background = "rgba(59,130,246,0.08)"}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* VISTA NUEVO PROSPECTO */}
        {vista === "nuevo" && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <button onClick={() => setVista("pipeline")} style={{ background: "none", border: "none", color: "#60a5fa", cursor: "pointer", fontSize: 13, marginBottom: 20 }}>← Cancelar</button>
            <div style={{ maxWidth: 600, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 28 }}>
              <h3 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 20, color: "#f1f5f9", margin: "0 0 24px" }}>Nuevo Prospecto</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {[
                  { label: "Nombre / Organización", key: "nombre", type: "text", full: true },
                  { label: "Email", key: "email", type: "email" },
                  { label: "Teléfono", key: "telefono", type: "text" },
                  { label: "Valor Est. Anual (COP)", key: "valorEstimado", type: "number" },
                ].map(({ label, key, type, full }) => (
                  <div key={key} style={{ gridColumn: full ? "1/-1" : "auto" }}>
                    <label style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>{label}</label>
                    <input type={type} value={formData[key]} onChange={e => setFormData(p => ({ ...p, [key]: e.target.value }))}
                      style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)", color: "#e2e8f0", fontSize: 13, outline: "none", boxSizing: "border-box" }} />
                  </div>
                ))}
                {[
                  { label: "Tipo", key: "tipo", opts: TIPOS },
                  { label: "Especialidad", key: "especialidad", opts: ESPECIALIDADES },
                  { label: "Ciudad", key: "ciudad", opts: CIUDADES },
                  { label: "Etapa Inicial", key: "etapa", opts: ETAPAS },
                ].map(({ label, key, opts }) => (
                  <div key={key}>
                    <label style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>{label}</label>
                    <select value={formData[key]} onChange={e => setFormData(p => ({ ...p, [key]: e.target.value }))}
                      style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "#0d1b3e", color: "#e2e8f0", fontSize: 13, cursor: "pointer", boxSizing: "border-box" }}>
                      {opts.map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div style={{ gridColumn: "1/-1" }}>
                  <label style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>Notas</label>
                  <textarea value={formData.notas} onChange={e => setFormData(p => ({ ...p, notas: e.target.value }))} rows={3}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)", color: "#e2e8f0", fontSize: 13, outline: "none", resize: "vertical", boxSizing: "border-box" }} />
                </div>
              </div>
              <button onClick={guardarProspecto} style={{ marginTop: 20, padding: "12px 28px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #3b82f6, #06b6d4)", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Guardar Prospecto →</button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Modal IA */}
      <AnimatePresence>
        {modalIA && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              style={{ background: "#0d1b3e", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 20, padding: 28, maxWidth: 680, width: "100%", maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18, color: "#f1f5f9" }}>
                    {tipoIA === "propuesta" ? "📄 Propuesta Comercial" : tipoIA === "email" ? "✉ Email de Prospección" : tipoIA === "seguimiento" ? "🔄 Email de Seguimiento" : "🎯 Guión de Demo"}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Generado por Lucas AI Assistant</div>
                </div>
                <button onClick={() => setModalIA(false)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#94a3b8", width: 32, height: 32, borderRadius: 8, cursor: "pointer", fontSize: 16 }}>✕</button>
              </div>
              <div style={{ flex: 1, overflowY: "auto", background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: 20 }}>
                {iaLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 200, gap: 16 }}>
                    <div style={{ width: 40, height: 40, border: "3px solid rgba(59,130,246,0.2)", borderTop: "3px solid #3b82f6", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
                    <div style={{ color: "#64748b", fontSize: 14 }}>Generando contenido personalizado...</div>
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                  </div>
                ) : (
                  <pre style={{ whiteSpace: "pre-wrap", fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "#cbd5e1", lineHeight: 1.7, margin: 0 }}>{iaOutput}</pre>
                )}
              </div>
              {!iaLoading && iaOutput && (
                <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                  <button onClick={() => navigator.clipboard.writeText(iaOutput)}
                    style={{ flex: 1, padding: "10px", borderRadius: 10, border: "1px solid rgba(59,130,246,0.3)", background: "rgba(59,130,246,0.1)", color: "#60a5fa", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                    📋 Copiar
                  </button>
                  <button onClick={() => setModalIA(false)}
                    style={{ flex: 1, padding: "10px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #3b82f6, #06b6d4)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                    ✓ Listo
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

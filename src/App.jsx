import React, { useState, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import {
  Home, Users, Layers, BarChart3, Wallet, PiggyBank, FileText, Lock, LogOut,
  Search, Download, Printer, Plus, Pencil, Trash2, Camera, AlertTriangle,
  Check, X, ArrowUpDown, GraduationCap, Menu as MenuIcon, Award, BookOpen, ListOrdered, Package, Trophy, Eye, EyeOff, ClipboardCheck, Mic, ChevronDown,
} from "lucide-react";
import { supabase } from "./supabaseClient";

/* ================= Design tokens ================= */
const C = {
  ink: "#1F3A32", inkDeep: "#16281F", paper: "#EDF0EA", paperCard: "#F7F8F4",
  brass: "#B8863A", brassSoft: "#EFE1C8", rose: "#C1573F", roseSoft: "#F3DED7",
  sage: "#5B7A62", sageSoft: "#DEE8DE", text: "#232823", textSoft: "#5B645C", line: "#D9DED4",
};
const FONTS = (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap');
    .f-display{font-family:'Fraunces',serif} .f-body{font-family:'Public Sans',sans-serif} .f-mono{font-family:'IBM Plex Mono',monospace}
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
    @media print {
      .no-print{display:none !important}
      @page{margin:0}
      html,body{margin:0;background:#fff !important}
      .app-shell{display:block !important;background:#fff !important;min-height:0 !important}
      .app-contenu{padding:0 !important;overflow:visible !important}
      .print-area{position:absolute;top:0;left:0;width:100%;box-sizing:border-box;padding:12mm 13mm !important;margin:0 !important;background:#fff !important;border:none !important;border-radius:0 !important;box-shadow:none !important;overflow:visible !important;-webkit-box-decoration-break:clone;box-decoration-break:clone}
      .print-area *, .print-page *{box-sizing:border-box}
      .print-page{padding:12mm 13mm;box-sizing:border-box;margin:0 !important;background:#fff}
      .print-area table, .print-area th, .print-area td{border-collapse:collapse !important}
      thead{display:table-header-group}
      tr, .insecable{break-inside:avoid;page-break-inside:avoid}
      .bulletin{background:#fff !important;border:none !important;padding:0 !important;margin:0 !important;box-shadow:none !important}
      .print-area input, .print-area textarea, .print-page input, .print-page textarea{border-color:transparent !important;background:transparent !important;resize:none !important;color:#000 !important}
      input::-webkit-inner-spin-button, input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
      textarea::placeholder{color:transparent !important}
    }
  `}</style>
);
function extraireMontantVocal(texte) {
  const t = texte.toLowerCase();
  // Cas "X million(s) [Y mille] [Z]" — ex: "1 million 200 mille 500"
  let m = t.match(/(\d+(?:[.,]\d+)?)\s*millions?\s*(?:(\d+(?:[.,]\d+)?)\s*mille)?\s*(\d+)?/);
  if (m) {
    const millions = parseFloat(m[1].replace(",", "."));
    const milliers = m[2] ? parseFloat(m[2].replace(",", ".")) : 0;
    const reste = m[3] ? parseInt(m[3]) : 0;
    return Math.round(millions * 1000000 + milliers * 1000 + reste);
  }
  // Cas "X mille [Y]" — ex: "800 mille 500" ou "800 mille"
  m = t.match(/(\d+(?:[.,]\d+)?)\s*mille\s*(\d+)?/);
  if (m) {
    const milliers = parseFloat(m[1].replace(",", "."));
    const reste = m[2] ? parseInt(m[2]) : 0;
    return Math.round(milliers * 1000 + reste);
  }
  // Cas nombre simple déjà complet (ex: "50000" ou "800")
  const mSimple = t.match(/(\d+(?:[.,]\d+)?)/);
  return mSimple ? Math.round(parseFloat(mSimple[1].replace(",", "."))) : null;
}

function analyserPaiementVocal(texte, students, tranchesEcole) {
  const t = texte.toLowerCase();
  let studentId = null;
  students.forEach(s => { if (t.includes(s.prenoms.toLowerCase()) || t.includes(s.nom.toLowerCase())) studentId = s.id; });
  let trancheId = null;
  tranchesEcole.forEach(tr => { if (t.includes(tr.nom.toLowerCase())) trancheId = tr.id; });
  const montant = extraireMontantVocal(t);
  let mode = null;
  if (t.includes("orange money") || t.includes("orange")) mode = "Orange Money";
  else if (t.includes("virement")) mode = "Virement";
  else if (t.includes("chèque") || t.includes("cheque")) mode = "Chèque";
  else if (t.includes("mobile money")) mode = "Mobile Money (autre)";
  else if (t.includes("espèce") || t.includes("espece") || t.includes("cash")) mode = "Espèces";
  return { studentId, trancheId, montant, mode };
}

function analyserNotesMultiplesVocal(texte, matieres) {
  const nombres = (texte.match(/\d+(?:[.,]\d+)?/g) || []).map(n => parseFloat(n.replace(",", ".")));
  return matieres.map((m, i) => ({ matiereId: m.id, matiereNom: m.nom, note: nombres[i] != null ? nombres[i] : null }));
}



const uid = (p) => p + Math.random().toString(36).slice(2, 12);

function envoyerWhatsApp(numero, texte) {
  // On ouvre la fenêtre immédiatement au clic (avant toute boîte de dialogue) pour que le navigateur
  // ne la bloque jamais comme une pop-up indésirable — surtout important en mode application installée.
  const fenetre = window.open("", "_blank");
  const saisie = window.prompt("Numéro WhatsApp du destinataire (avec l'indicatif si besoin) :", numero || "");
  if (saisie === null) { if (fenetre) fenetre.close(); return; } // annulé
  const propre = saisie.replace(/[^\d+]/g, "");
  if (!propre) { window.alert("Aucun numéro valide saisi — envoi annulé."); if (fenetre) fenetre.close(); return; }
  const numeroFinal = propre.startsWith("+") ? propre.replace("+", "") : (propre.startsWith("224") ? propre : `224${propre.replace(/^0/, "")}`);
  const url = `https://wa.me/${numeroFinal}?text=${encodeURIComponent(texte)}`;
  if (fenetre) { try { fenetre.opener = null; } catch (e) {} fenetre.location.href = url; }
  else window.open(url, "_blank"); // filet de sécurité si l'ouverture initiale a échoué
}
const nomMat = (s) => s ? `${s.prenoms} ${s.nom} — Matricule : ${s.matricule}` : "—";
const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const ANNEES_SCOLAIRES = Array.from({ length: 20 }, (_, i) => `${2026 + i}-${2027 + i}`);
const NIVEAUX_STANDARDS = ["Petite Section", "Moyenne Section", "Grande Section", "1ère", "2ème", "3ème", "4ème", "5ème", "6ème", "7ème", "8ème", "9ème", "10ème", "11ème SM", "11ème SE", "12ème SM", "12ème SE", "TSM", "TSE"];

/* ================= Données de démonstration ================= */
const initClasses = () => ([
  { id: "cl1", nom: "Petite Section", montantAnnuel: 150000, bareme: 20, periodes: ["Trimestre 1", "Trimestre 2", "Trimestre 3"] },
  { id: "cl2", nom: "Moyenne Section", montantAnnuel: 150000, bareme: 20, periodes: ["Trimestre 1", "Trimestre 2", "Trimestre 3"] },
  { id: "cl3", nom: "Grande Section", montantAnnuel: 150000, bareme: 20, periodes: ["Trimestre 1", "Trimestre 2", "Trimestre 3"] },
]);
const initStudents = () => ([
  { id: "e1", prenoms: "Léa", nom: "Bernard", sexe: "F", naissance: "2021-03-12", lieuNaissance: "", statut: "Ancien", matricule: "MAT-0001", classeId: "cl1", parent: "Mme Bernard", telephone: "07 01 02 03 04", photo: null },
  { id: "e2", prenoms: "Noah", nom: "Petit", sexe: "M", naissance: "2021-06-02", lieuNaissance: "", statut: "Ancien", matricule: "MAT-0002", classeId: "cl1", parent: "M. Petit", telephone: "07 02 03 04 05", photo: null },
  { id: "e3", prenoms: "Inès", nom: "Dubois", sexe: "F", naissance: "2020-01-20", lieuNaissance: "", statut: "Nouveau", matricule: "MAT-0003", classeId: "cl2", parent: "Mme Dubois", telephone: "07 03 04 05 06", photo: null },
  { id: "e4", prenoms: "Rayan", nom: "Fontaine", sexe: "M", naissance: "2020-08-11", lieuNaissance: "", statut: "Ancien", matricule: "MAT-0004", classeId: "cl2", parent: "M. Fontaine", telephone: "07 04 05 06 07", photo: null },
  { id: "e5", prenoms: "Camille", nom: "Roy", sexe: "F", naissance: "2019-04-09", lieuNaissance: "", statut: "Nouveau", matricule: "MAT-0005", classeId: "cl3", parent: "Mme Roy", telephone: "07 05 06 07 08", photo: null },
  { id: "e6", prenoms: "Hugo", nom: "Simon", sexe: "M", naissance: "2019-11-30", lieuNaissance: "", statut: "Ancien", matricule: "MAT-0006", classeId: "cl3", parent: "M. Simon", telephone: "07 06 07 08 09", photo: null },
]);
const initTranches = () => ([
  { id: "t1", nom: "1ère Tranche", limite: "2026-05-15" },
  { id: "t2", nom: "2e Tranche", limite: "2026-09-15" },
  { id: "t3", nom: "3e Tranche", limite: "2027-01-15" },
]);
const initPaiements = () => ([
  { id: "p1", studentId: "e1", trancheId: "t1", montant: 50000, date: "2026-05-02", mode: "Espèces" },
  { id: "p2", studentId: "e3", trancheId: "t1", montant: 50000, date: "2026-05-04", mode: "Mobile Money" },
  { id: "p3", studentId: "e5", trancheId: "t1", montant: 30000, date: "2026-05-10", mode: "Espèces" },
]);
const initStaff = () => ([
  { id: "s1", nom: "Mme Rivière", poste: "Enseignante", salaire: 150000 },
  { id: "s2", nom: "M. Kouassi", poste: "Enseignant", salaire: 150000 },
  { id: "s3", nom: "Mme Fall", poste: "Directrice", salaire: 200000 },
]);
const initPaieHist = () => ([{ id: "ph1", staffId: "s1", mois: "Juin 2026", montant: 150000, date: "2026-06-30" }]);
const initDepenses = () => ([
  { id: "d1", categorie: "Fournitures", montant: 30000, date: "2026-06-05", description: "Craies, cahiers" },
  { id: "d2", categorie: "Électricité", montant: 25000, date: "2026-06-10", description: "Facture juin" },
]);
const initMatieres = () => ({
  cl1: [{ id: "mt1", nom: "Langage", coef: 2 }, { id: "mt2", nom: "Graphisme", coef: 1 }, { id: "mt3", nom: "Éveil scientifique", coef: 1 }],
});
const initNotes = () => ([
  { id: "n1", studentId: "e1", matiereId: "mt1", trimestre: "Trimestre 1", note: 16 },
  { id: "n2", studentId: "e1", matiereId: "mt2", trimestre: "Trimestre 1", note: 14 },
  { id: "n3", studentId: "e1", matiereId: "mt3", trimestre: "Trimestre 1", note: 15 },
  { id: "n4", studentId: "e2", matiereId: "mt1", trimestre: "Trimestre 1", note: 12 },
  { id: "n5", studentId: "e2", matiereId: "mt2", trimestre: "Trimestre 1", note: 10 },
]);
const initMateriels = () => ([
  { id: "mat1", nom: "Tables-bancs", quantite: 15, classeId: "cl1", etat: "Bon état", dateEntree: "2026-01-10" },
  { id: "mat2", nom: "Tableau noir", quantite: 1, classeId: "cl1", etat: "Bon état", dateEntree: "2026-01-10" },
  { id: "mat3", nom: "Craies (boîtes)", quantite: 20, classeId: "", etat: "Bon état", dateEntree: "2026-06-01" },
]);

/* ================= Utilitaires UI ================= */
function Card({ children, style, className }) {
  return <div className={className} style={{ background: C.paperCard, border: `1px solid ${C.line}`, borderRadius: 12, padding: 16, marginBottom: 14, ...style }}>{children}</div>;
}
/* Bloc à titre cliquable : replié par défaut, un clic sur le titre l'ouvre ou le referme. */
/* =================== Dictée vocale par matière (toute la classe) =================== */
const MOTS_NOMBRES = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20 };
function analyserDictee(texte) {
  // Renvoie une liste d'actions : {type:"note", v} | {type:"suivant"} | {type:"retour"} | {type:"stop"}
  const t = String(texte || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/(\d),(\d)/g, "$1.$2");
  const mots = t.match(/\d+(?:\.\d+)?|[a-z]+/g) || [];
  const actions = [];
  for (let i = 0; i < mots.length; i++) {
    const m = mots[i];
    if (/^\d/.test(m)) { actions.push({ type: "note", v: parseFloat(m) }); continue; }
    if (m === "demi") { const d = actions[actions.length - 1]; if (d && d.type === "note" && Number.isInteger(d.v)) d.v += 0.5; continue; }
    if (m === "virgule" && mots[i + 1] === "cinq") { const d = actions[actions.length - 1]; if (d && d.type === "note" && Number.isInteger(d.v)) { d.v += 0.5; i++; } continue; }
    if (m === "dix" && ["sept", "huit", "neuf"].includes(mots[i + 1])) { actions.push({ type: "note", v: 10 + MOTS_NOMBRES[mots[i + 1]] }); i++; continue; }
    if (m in MOTS_NOMBRES) { actions.push({ type: "note", v: MOTS_NOMBRES[m] }); continue; }
    if (["suivant", "suivante", "passe", "passer", "absent", "absente"].includes(m)) { actions.push({ type: "suivant" }); continue; }
    if (["retour", "precedent", "precedente", "recule", "reculer", "corrige", "corriger"].includes(m)) { actions.push({ type: "retour" }); continue; }
    if (["stop", "arret", "arrete", "pause", "termine", "fini"].includes(m)) { actions.push({ type: "stop" }); continue; }
  }
  return actions;
}
function biper(double) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = new AC();
    const ton = (f, debut, duree) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + debut); o.stop(ctx.currentTime + debut + duree); };
    ton(double ? 660 : 880, 0, 0.09); if (double) ton(990, 0.14, 0.14);
    setTimeout(() => { try { ctx.close(); } catch (e) {} }, 600);
  } catch (e) {}
}

function DicteeVocale({ eleves, matieres, periodes, bareme, noteA, setNote }) {
  const [periode, setPeriode] = React.useState("");
  const [mode, setMode] = React.useState("eleve"); // "eleve" : toutes les matières d'un élève puis l'élève suivant ; "matiere" : tous les élèves pour une matière
  const [saute, setSaute] = React.useState(true);
  const [actif, setActif] = React.useState(false);
  const [pos, setPos] = React.useState({ m: 0, i: 0 });
  const [msg, setMsg] = React.useState("");
  const [dernier, setDernier] = React.useState("");
  const [fini, setFini] = React.useState(false);
  const [historique, setHistorique] = React.useState([]);
  const [niveauMicro, setNiveauMicro] = React.useState(null); // null | {pct, texte}
  const actifRef = React.useRef(false);
  const posRef = React.useRef({ m: 0, i: 0 });
  const recoRef = React.useRef(null);
  const props = React.useRef(null);
  props.current = { eleves, matieres, periode, bareme, noteA, setNote, saute, mode };
  const ligneCourante = React.useRef(null);
  const microRef = React.useRef(null);

  const couperTestMicro = () => {
    const mr = microRef.current; if (!mr) return;
    clearInterval(mr.timer); clearTimeout(mr.fin);
    try { mr.flux.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { mr.ctx.close(); } catch (e) {}
    microRef.current = null;
  };
  React.useEffect(() => () => { actifRef.current = false; try { recoRef.current && recoRef.current.stop(); } catch (e) {} couperTestMicro(); }, []);
  React.useEffect(() => { try { ligneCourante.current && ligneCourante.current.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }, [pos.i, pos.m]);

  const aller = (m, i) => { posRef.current = { m, i }; setPos({ m, i }); };
  const estFait = (m, i) => { const P = props.current; return P.saute && P.noteA(P.eleves[i].id, P.matieres[m].id, P.periode) != null; };
  // Cellule suivante à dicter (élève × matière), dans l'ordre du mode choisi ; null s'il n'y en a plus.
  const prochaine = (m, i) => {
    const P = props.current, N = P.eleves.length, M = P.matieres.length;
    let mm = m, ii = i;
    for (;;) {
      if (P.mode === "matiere") { ii++; if (ii >= N) { mm++; ii = 0; } } else { mm++; if (mm >= M) { ii++; mm = 0; } }
      if (mm >= M || ii >= N) return null;
      if (!estFait(mm, ii)) return { m: mm, i: ii };
    }
  };
  const precedente = (m, i) => {
    const P = props.current, N = P.eleves.length, M = P.matieres.length;
    let mm = m, ii = i;
    if (P.mode === "matiere") { ii--; if (ii < 0) { mm--; ii = N - 1; } } else { mm--; if (mm < 0) { ii--; mm = M - 1; } }
    return (mm < 0 || ii < 0) ? null : { m: mm, i: ii };
  };
  const arreter = (message) => {
    actifRef.current = false; setActif(false);
    try { recoRef.current && recoRef.current.stop(); } catch (e) {}
    if (message) setMsg(message);
  };
  const avancer = () => {
    const P = props.current; const { m, i } = posRef.current;
    const n = prochaine(m, i);
    if (!n) { biper(true); setFini(true); arreter("🎉 Dictée terminée : tout est saisi."); return; }
    if (P.mode === "matiere" && n.m !== m) { biper(true); setMsg(`✅ Fin de « ${P.matieres[m].nom} ». Passage à « ${P.matieres[n.m].nom} ».`); }
    else if (P.mode === "eleve" && n.i !== i) { biper(true); setMsg(`✅ ${P.eleves[i].prenoms} ${P.eleves[i].nom} terminé(e). Élève suivant : ${P.eleves[n.i].prenoms} ${P.eleves[n.i].nom}.`); }
    aller(n.m, n.i);
  };
  const traiter = (texte) => {
    const P = props.current; if (!P.eleves.length) return;
    setDernier(texte);
    for (const a of analyserDictee(texte)) {
      if (!actifRef.current) break;
      const { m, i } = posRef.current; const s = P.eleves[i], mat = P.matieres[m];
      if (a.type === "stop") { arreter("⏸️ Dictée en pause."); break; }
      if (a.type === "retour") { const pr = precedente(m, i); if (pr) aller(pr.m, pr.i); continue; }
      if (a.type === "suivant") { avancer(); continue; }
      if (a.type === "note") {
        if (a.v > P.bareme || a.v < 0) { setMsg(`⚠️ ${s.prenoms} ${s.nom} — ${mat.nom} : ${a.v} dépasse le barème (${P.bareme}). Répétez la note.`); biper(false); break; }
        const avant = P.noteA(s.id, mat.id, P.periode);
        setHistorique(h => [...h.slice(-49), { sid: s.id, mid: mat.id, per: P.periode, avant, nom: `${s.prenoms} ${s.nom}`, mat: mat.nom, m, i }]);
        P.setNote(s.id, mat.id, P.periode, String(a.v), P.bareme);
        setMsg(`✔ ${s.prenoms} ${s.nom} — ${mat.nom} : ${a.v}`); biper(false);
        avancer();
      }
    }
  };
  const annulerDerniere = () => {
    const h = historique[historique.length - 1]; if (!h) return;
    props.current.setNote(h.sid, h.mid, h.per, h.avant == null ? "" : String(h.avant), props.current.bareme);
    setHistorique(prev => prev.slice(0, -1));
    aller(h.m, h.i); setMsg(`↩ Note annulée : ${h.nom} — ${h.mat}`);
  };
  const lancer = () => {
    const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
    const reco = new Reco();
    reco.lang = "fr-FR"; reco.continuous = true; reco.interimResults = false; reco.maxAlternatives = 3;
    reco.onresult = (e) => {
      for (let k = e.resultIndex; k < e.results.length; k++) {
        const r = e.results[k]; if (!r.isFinal) continue;
        // Parmi les variantes proposées par la reconnaissance, on prend la première qui contient une note ou une commande.
        let choix = r[0] && r[0].transcript;
        for (let j = 0; j < r.length; j++) { if (r[j] && analyserDictee(r[j].transcript).length) { choix = r[j].transcript; break; } }
        traiter(choix);
      }
    };
    reco.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") arreter("Le micro est refusé : autorisez le micro pour ce site (icône cadenas), puis réessayez.");
      else if (e.error === "network") arreter("Pas de connexion : la reconnaissance vocale a besoin d'internet.");
      else if (e.error === "audio-capture") arreter("Aucun micro détecté. Branchez un micro ou un casque, puis réessayez.");
    };
    reco.onend = () => { if (actifRef.current) setTimeout(() => { if (actifRef.current) { try { lancer(); } catch (err) {} } }, 250); };
    recoRef.current = reco;
    reco.start();
  };
  const demarrer = () => {
    const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Reco) { window.alert("La reconnaissance vocale n'est pas disponible sur ce navigateur. Utilisez Google Chrome."); return; }
    if (!periode) { window.alert("Choisissez d'abord la période (trimestre ou semestre)."); return; }
    if (!eleves.length || !matieres.length) { window.alert("Cette classe n'a pas d'élèves ou de matières."); return; }
    couperTestMicro(); setNiveauMicro(null);
    setFini(false); setMsg("");
    let { m, i } = posRef.current;
    m = Math.min(m, matieres.length - 1); i = Math.min(i, eleves.length - 1);
    if (estFait(m, i)) { const n = prochaine(m, i); if (n) { m = n.m; i = n.i; } }
    aller(m, i);
    actifRef.current = true; setActif(true);
    try { lancer(); } catch (e) { arreter("Impossible de démarrer le micro. Réessayez."); }
  };
  // Test du micro : jauge de volume pendant 8 secondes (réglages anti-bruit et anti-écho activés).
  const testerMicro = async () => {
    if (actif) return;
    couperTestMicro();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setNiveauMicro({ pct: 0, texte: "Test impossible sur ce navigateur." }); return; }
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      const AC = window.AudioContext || window.webkitAudioContext; const ctx = new AC();
      const an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(flux).connect(an);
      const buf = new Uint8Array(an.fftSize); let crete = 0;
      const timer = setInterval(() => {
        an.getByteTimeDomainData(buf);
        let max = 0; for (let k = 0; k < buf.length; k++) max = Math.max(max, Math.abs(buf[k] - 128));
        const pct = Math.min(100, Math.round(max / 128 * 140)); crete = Math.max(crete * 0.9, pct);
        setNiveauMicro({ pct, texte: pct < 8 ? "Je n'entends presque rien : parlez, ou rapprochez le micro (10 à 15 cm de la bouche)." : pct < 25 ? "Volume faible : rapprochez un peu le micro ou parlez plus fort." : pct > 92 ? "Trop fort : éloignez un peu le micro." : "✔ Très bon niveau." });
      }, 120);
      microRef.current = { flux, ctx, timer, fin: setTimeout(() => { couperTestMicro(); setNiveauMicro(n => n && { ...n, texte: n.texte + " (test terminé)" }); }, 8000) };
    } catch (e) {
      setNiveauMicro({ pct: 0, texte: e && e.name === "NotAllowedError" ? "Micro refusé : autorisez le micro pour ce site (icône cadenas)." : "Aucun micro trouvé ou micro occupé." });
    }
  };

  const mat = matieres[Math.min(pos.m, matieres.length - 1)];
  const cible = eleves[Math.min(pos.i, eleves.length - 1)];
  const nbFaits = mode === "matiere" ? (mat ? eleves.filter(s => noteA(s.id, mat.id, periode) != null).length : 0) : (cible ? matieres.filter(m => noteA(cible.id, m.id, periode) != null).length : 0);
  const total = mode === "matiere" ? eleves.length : matieres.length;
  return (
    <div>
      <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10, lineHeight: 1.5 }}>
        Choisissez la période et le mode, puis lancez la dictée. Dites chaque note : l'application l'enregistre, bipe, et passe <b>toute seule</b> à la note suivante, puis à l'élève (ou à la matière) suivant(e), jusqu'à la fin. Vous pouvez enchaîner plusieurs notes (« 12 15 8 ») ou dire « quatorze et demi ». Mots utiles : <b>suivant</b> (laisser sans note), <b>retour</b> (revenir en arrière), <b>stop</b> (pause).
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <Select value={periode} onChange={e => { setPeriode(e.target.value); setFini(false); }} disabled={actif}>
          <option value="">Période…</option>{periodes.map(p => <option key={p} value={p}>{p}</option>)}
        </Select>
        <Select value={mode} onChange={e => { setMode(e.target.value); aller(0, 0); setFini(false); }} disabled={actif}>
          <option value="eleve">Élève par élève (toutes ses matières, puis l'élève suivant)</option>
          <option value="matiere">Matière par matière (tous les élèves, puis la matière suivante)</option>
        </Select>
        {mode === "matiere"
          ? <Select value={pos.m} onChange={e => { aller(Number(e.target.value), 0); setFini(false); }} disabled={actif}>{matieres.map((m, k) => <option key={m.id} value={k}>Commencer par : {m.nom}</option>)}</Select>
          : <Select value={pos.i} onChange={e => { aller(0, Number(e.target.value)); setFini(false); }} disabled={actif}>{eleves.map((s, k) => <option key={s.id} value={k}>Commencer par : {s.prenoms} {s.nom}</option>)}</Select>}
        <label style={{ fontSize: 11.5, cursor: "pointer" }}><input type="checkbox" checked={saute} onChange={e => setSaute(e.target.checked)} disabled={actif} /> Sauter les notes déjà saisies</label>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        {!actif
          ? <Btn onClick={demarrer}><Mic size={13} /> {fini ? "Recommencer" : "Démarrer la dictée"}</Btn>
          : <Btn kind="ghost" onClick={() => arreter("⏸️ Dictée en pause.")}><X size={13} /> Pause</Btn>}
        <Btn kind="ghost" onClick={annulerDerniere} style={!historique.length ? { opacity: .45, pointerEvents: "none" } : undefined}>↩ Annuler la dernière note</Btn>
        {!actif && <Btn kind="ghost" onClick={testerMicro}><Mic size={13} /> Tester mon micro</Btn>}
      </div>
      {niveauMicro && (
        <div style={{ marginBottom: 10, maxWidth: 420 }}>
          <div style={{ height: 10, background: C.line, borderRadius: 6, overflow: "hidden" }}><div style={{ width: niveauMicro.pct + "%", height: "100%", background: niveauMicro.pct > 92 ? C.rose : niveauMicro.pct < 25 ? C.brass : C.sage, transition: "width .1s" }} /></div>
          <div style={{ fontSize: 11.5, marginTop: 3, fontWeight: 600 }}>{niveauMicro.texte}</div>
        </div>
      )}
      {mat && cible && (
        <div style={{ background: actif ? C.ink : C.paperCard, color: actif ? "#fff" : C.text, border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 16px", marginBottom: 10, transition: "background .2s" }}>
          <div style={{ fontSize: 11, opacity: .8, fontWeight: 700, letterSpacing: ".5px" }}>
            {actif ? "🎤 J'ÉCOUTE — " : ""}{mode === "matiere" ? `MATIÈRE ${pos.m + 1}/${matieres.length}` : `ÉLÈVE ${pos.i + 1}/${eleves.length}`} · {nbFaits}/{total} NOTES SAISIES · BARÈME {bareme}
          </div>
          <div className="f-display" style={{ fontSize: 22, fontWeight: 700, margin: "2px 0" }}>{cible.prenoms} {cible.nom}</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: actif ? "#F3D9A2" : C.brass }}>➜ {mat.nom} <span style={{ fontSize: 12, fontWeight: 400, opacity: .8 }}>(coef {mat.coef})</span></div>
        </div>
      )}
      {msg && <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8, color: /^(⚠️|Le micro|Pas de|Impossible|Aucun)/.test(msg) ? C.rose : C.sage }}>{msg}</div>}
      {dernier && <div style={{ fontSize: 10.5, color: C.textSoft, marginBottom: 8 }}>🎤 Dernière phrase entendue : « {dernier} »</div>}
      {mat && cible && (
        <div style={{ maxHeight: 260, overflowY: "auto", border: `1px solid ${C.line}`, borderRadius: 8, background: "#fff" }}>
          {(mode === "matiere" ? eleves : matieres).map((x, k) => {
            const n = mode === "matiere" ? noteA(x.id, mat.id, periode) : noteA(cible.id, x.id, periode);
            const courant = mode === "matiere" ? k === pos.i : k === pos.m;
            return (
              <div key={x.id} ref={courant ? ligneCourante : null} onClick={() => (mode === "matiere" ? aller(pos.m, k) : aller(k, pos.i))} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "6px 10px", cursor: "pointer", borderTop: k ? `1px solid ${C.line}` : "none", background: courant ? C.brassSoft : "transparent", fontSize: 12.5 }}>
                <span><b style={{ color: C.textSoft, marginRight: 6 }}>{k + 1}.</b>{courant ? "➜ " : ""}{mode === "matiere" ? `${x.prenoms} ${x.nom}` : `${x.nom} (coef ${x.coef})`}</span>
                <span className="f-mono" style={{ fontWeight: 700, color: n != null ? C.sage : C.textSoft }}>{n != null ? n : "—"}</span>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ fontSize: 10.5, color: C.textSoft, marginTop: 6, lineHeight: 1.5 }}>
        Pour la meilleure qualité : Google Chrome à jour, internet, micro autorisé, un <b>casque-micro</b> (ou le micro du téléphone à 10–15 cm de la bouche), un endroit calme, et une voix posée avec une courte pause entre deux notes. Utilisez « Tester mon micro » avant de commencer. Touchez une ligne de la liste pour la choisir comme élément en cours.
      </div>
    </div>
  );
}

/* Champ dont la valeur n'est prise en compte qu'à la sortie (ou avec Entrée) : évite qu'un nom à moitié tapé ne modifie les données.
   onValider peut renvoyer false pour refuser la valeur : l'ancienne est alors remise. */
function ChampValide({ valeur, onValider, ...reste }) {
  const [txt, setTxt] = React.useState(valeur || "");
  React.useEffect(() => { setTxt(valeur || ""); }, [valeur]);
  const valider = () => { const v = txt.trim(); if (v === (valeur || "")) { setTxt(valeur || ""); return; } if (onValider(v) === false) setTxt(valeur || ""); };
  return <Input {...reste} value={txt} onChange={e => setTxt(e.target.value)} onBlur={valider} onKeyDown={e => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setTxt(valeur || ""); }} />;
}
/* En-tête officiel commun aux documents imprimés. */
function EnTeteDoc({ config, titre, sousTitre }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div style={{ fontSize: 11, lineHeight: 1.6, fontWeight: 700, flex: 1 }}>
          <div>{config.etablissement}</div>
          {config.etablissementAdresse && <div>{config.etablissementAdresse}</div>}
          {config.etablissementTels && <div>TÉLS : {config.etablissementTels}</div>}
          {(config.ire || config.dpe) && <div>{[config.ire && `IRE : ${config.ire}`, config.dpe && `DPE : ${config.dpe}`].filter(Boolean).join(" · ")}</div>}
        </div>
        <div style={{ width: 56, height: 56, borderRadius: "50%", border: `2px solid ${C.brass}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={24} color={C.brass} />}
        </div>
        <div style={{ fontSize: 11, lineHeight: 1.6, fontWeight: 700, textAlign: "right", flex: 1 }}>
          <div>RÉPUBLIQUE DE GUINÉE</div>
          <div style={{ fontWeight: 400, fontSize: 10.5 }}>Travail – Justice – Solidarité</div>
          <div style={{ fontWeight: 400, fontSize: 10.5 }}>Année scolaire : {config.anneeScolaire}</div>
        </div>
      </div>
      <div className="f-display" style={{ textAlign: "center", fontWeight: 700, fontSize: 19, color: C.text, margin: "12px 0 2px", textTransform: "uppercase" }}>{titre}</div>
      {sousTitre && <div style={{ textAlign: "center", fontSize: 12.5, fontWeight: 700 }}>{sousTitre}</div>}
    </div>
  );
}
/* Aperçu d'un import de fiches Excel : rien n'est enregistré tant que l'utilisateur n'a pas confirmé. */
function ApercuImport({ fichiers, onValider, onAnnuler }) {
  const bons = fichiers.filter(f => f.analyse);
  const nb = (k) => bons.reduce((t, f) => t + f.analyse[k].length, 0);
  const nouvelles = nb("nouvelles"), differentes = nb("differentes");
  const Liste = ({ titre, lignes, couleur }) => lignes.length > 0 && (
    <details style={{ marginTop: 6 }} open={lignes.length <= 6}>
      <summary style={{ cursor: "pointer", fontSize: 12, fontWeight: 700, color: couleur }}>{titre} ({lignes.length})</summary>
      <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 11.5, color: C.text, maxHeight: 190, overflowY: "auto" }}>{lignes.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </details>
  );
  return (
    <Card className="no-print" style={{ border: `2px solid ${C.brass}`, background: "#fff" }}>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>Vérifiez avant d'enregistrer</div>
      <div style={{ fontSize: 12, color: C.textSoft, marginBottom: 10 }}>Rien n'est encore enregistré. Les cases vides du fichier n'effacent jamais une note existante.</div>
      {fichiers.map((f, i) => (
        <div key={i} style={{ borderTop: `1px solid ${C.line}`, padding: "10px 0" }}>
          <div style={{ fontSize: 11, color: C.textSoft }}>{f.nom}</div>
          {f.erreur ? <div style={{ color: C.rose, fontWeight: 700, fontSize: 12.5, marginTop: 2 }}>Non importé : {f.erreur}</div> : (<>
            <div style={{ fontWeight: 700, fontSize: 14, margin: "2px 0 6px" }}>{f.analyse.classe.nom} — {f.analyse.periode} <span style={{ fontWeight: 400, fontSize: 12, color: C.textSoft }}>· {f.analyse.nbEleves} élève(s) avec notes · sur {f.analyse.bareme}</span></div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Pill_ text={`${f.analyse.nouvelles.length} nouvelle(s)`} color={C.sage} bg={C.sageSoft} />
              {f.analyse.identiques > 0 && <Pill_ text={`${f.analyse.identiques} déjà enregistrée(s)`} color={C.textSoft} bg={C.paper} />}
              {f.analyse.differentes.length > 0 && <Pill_ text={`${f.analyse.differentes.length} différente(s) de la base`} color={C.brass} bg={C.brassSoft} />}
              {f.analyse.refusees.length > 0 && <Pill_ text={`${f.analyse.refusees.length} refusée(s)`} color={C.rose} bg={C.roseSoft} />}
              {f.analyse.inconnus.length > 0 && <Pill_ text={`${f.analyse.inconnus.length} élève(s) non reconnu(s)`} color={C.rose} bg={C.roseSoft} />}
            </div>
            {f.analyse.avertissements.map((a, k) => <div key={k} style={{ fontSize: 12, color: C.brass, fontWeight: 600, marginTop: 6 }}>⚠️ {a}</div>)}
            <Liste titre="Notes refusées" couleur={C.rose} lignes={f.analyse.refusees} />
            <Liste titre="Élèves non reconnus (lignes ignorées)" couleur={C.rose} lignes={f.analyse.inconnus} />
            <Liste titre="Notes différentes de celles déjà enregistrées" couleur={C.brass} lignes={f.analyse.differentes.map(d => `${d.nomE} — ${d.nomM} : ${d.avant} → ${d.note}`)} />
          </>)}
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
        {nouvelles + differentes > 0 && <Btn onClick={() => onValider(true)}><Check size={13} /> {differentes ? `Enregistrer tout (${nouvelles} nouvelle(s), ${differentes} remplacée(s))` : `Enregistrer les ${nouvelles} note(s)`}</Btn>}
        {differentes > 0 && nouvelles > 0 && <Btn kind="brass" onClick={() => onValider(false)}>Seulement les {nouvelles} nouvelle(s)</Btn>}
        {nouvelles + differentes === 0 && <div style={{ fontSize: 12.5, fontWeight: 700, alignSelf: "center" }}>Aucune note à enregistrer.</div>}
        <Btn kind="ghost" onClick={onAnnuler}><X size={13} /> Annuler</Btn>
      </div>
    </Card>
  );
}
/* Sauvegarde complète dans un fichier, et restauration. */
function BlocSauvegarde({ etat, onTelecharger, onRestaurer, onAlleger }) {
  const infos = React.useMemo(() => {
    const photos = etat.students.filter(s => s.photo).length, lourdes = etat.students.filter(s => s.photo && s.photo.length > 60000).length + (etat.config.logo && etat.config.logo.length > 150000 ? 1 : 0);
    return { ko: Math.round(JSON.stringify(etat).length / 1024), photos, lourdes };
  }, [etat.students, etat.config, etat.notes, etat.paiements, etat.archives, etat.corbeille]);
  let derniere = null; try { derniere = localStorage.getItem("cahier-derniere-sauvegarde"); } catch (e) {}
  return (
    <div>
      <div style={{ fontSize: 12, color: C.textSoft, marginBottom: 10, lineHeight: 1.5 }}>Le fichier contient toute l'école : élèves, notes, paiements, dépenses, années archivées et corbeille. Gardez-le sur une clé USB ou dans votre e-mail, et refaites-le chaque semaine. Il contient des informations privées : ne le partagez pas.</div>
      <div style={{ fontSize: 12, marginBottom: 10 }}>Dernière sauvegarde depuis cet appareil : <b>{derniere || "jamais"}</b> · Taille de la base : <b>{infos.ko > 1024 ? `${(infos.ko / 1024).toFixed(1)} Mo` : `${infos.ko} Ko`}</b></div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn onClick={onTelecharger}><Download size={13} /> Télécharger une sauvegarde complète</Btn>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, border: `1px solid ${C.line}`, background: "#fff", fontSize: 12.5, fontWeight: 700, color: C.rose, cursor: "pointer" }}>
          <Download size={13} style={{ transform: "rotate(180deg)" }} /> Restaurer depuis un fichier
          <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={e => { const f = e.target.files[0]; e.target.value = ""; if (f) onRestaurer(f); }} />
        </label>
        {infos.lourdes > 0 && <Btn kind="brass" onClick={onAlleger}><Camera size={13} /> Alléger {infos.lourdes} image(s) trop lourde(s)</Btn>}
      </div>
      {infos.lourdes > 0 && <div style={{ fontSize: 11.5, color: C.brass, marginTop: 8, fontWeight: 600 }}>Des photos en taille réelle ralentissent chaque enregistrement. Les alléger garde une image nette sur les documents.</div>}
    </div>
  );
}

/* ================= Mot de passe de la comptabilité : seule une empreinte est gardée dans la base, jamais le mot de passe ================= */
/* Bulletins : à partir de quel versement un élève est « en règle » (réglable dans Comptabilité → Paramètres). v = versé, a = frais attendus pour l'année. */
const SEUILS_BULLETIN = {
  plus15: { texte: "plus de 1/5 des frais", ok: (v, a) => v * 5 > a }, // règle de l'école depuis le 29/12/2026
  plus13: { texte: "plus de 1/3 des frais", ok: (v, a) => v * 3 > a },
  "13": { texte: "au moins 1/3 des frais", ok: (v, a) => v >= Math.floor(a / 3) },
  "23": { texte: "au moins 2/3 des frais", ok: (v, a) => v >= Math.floor(a * 2 / 3) },
  "100": { texte: "la totalité des frais", ok: (v, a) => v >= a },
};
const JAUNE_MANQUE = "#FFF3B8"; // fiche de contrôle : note pas encore saisie
const MDP_CONNU = "compta2026"; // ancien mot de passe d'origine : il a été public, l'application oblige à le remplacer
const chiffrementPossible = () => typeof crypto !== "undefined" && !!crypto.subtle;
const empreinteMdp = async (mdp, sel, tours = 210000) => {
  const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
  const s = sel ? Uint8Array.from(atob(sel), c => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16));
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(mdp).normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  return { sel: b64(s), hache: b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: s, iterations: tours }, cle, 256)), tours };
};
function FormMotDePasse({ avecAncien, onValider, bouton = "Enregistrer le nouveau mot de passe" }) {
  const [ancien, setAncien] = React.useState(""), [n1, setN1] = React.useState(""), [n2, setN2] = React.useState(""), [msg, setMsg] = React.useState("");
  const valider = async () => {
    if (n1.length < 8) return setMsg("Choisissez au moins 8 caractères.");
    if (sansAccent(n1).includes("compta2026") || /^(\d)\1+$/.test(n1) || n1 === "12345678") return setMsg("Ce mot de passe est trop facile à deviner.");
    if (n1 !== n2) return setMsg("Les deux mots de passe ne sont pas identiques.");
    const r = await onValider(n1, ancien); if (r !== true) return setMsg(r || "Refusé.");
    setAncien(""); setN1(""); setN2(""); setMsg("✔ Mot de passe changé.");
  };
  const champ = { width: "100%", marginBottom: 8, boxSizing: "border-box" };
  return (
    <div>
      {avecAncien && <Input type="password" autoComplete="off" placeholder="Mot de passe actuel" value={ancien} onChange={e => { setAncien(e.target.value); setMsg(""); }} style={champ} />}
      <Input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe (8 caractères ou plus)" value={n1} onChange={e => { setN1(e.target.value); setMsg(""); }} style={champ} />
      <Input type="password" autoComplete="new-password" placeholder="Répétez le nouveau mot de passe" value={n2} onChange={e => { setN2(e.target.value); setMsg(""); }} onKeyDown={e => e.key === "Enter" && valider()} style={champ} />
      {msg && <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: msg.startsWith("✔") ? C.sage : C.rose }}>{msg}</div>}
      <Btn onClick={valider} style={{ width: "100%", justifyContent: "center" }}><Lock size={13} /> {bouton}</Btn>
    </div>
  );
}

function Pliable({ titre, children, style, className, defaut = false }) {
  const [ouvert, setOuvert] = useState(defaut);
  return (
    <Card className={className} style={style}>
      <button type="button" aria-expanded={ouvert} onClick={() => setOuvert(o => !o)}
        style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 8, background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13, color: C.text, textAlign: "left" }}>
        <span>{titre}</span>
        <ChevronDown size={16} style={{ flexShrink: 0, transition: "transform .2s", transform: ouvert ? "rotate(180deg)" : "none", color: C.textSoft }} />
      </button>
      {ouvert && <div style={{ marginTop: 10 }}>{children}</div>}
    </Card>
  );
}
function Input(props) {
  return <input {...props} style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${C.line}`, fontSize: 13, fontFamily: "'Public Sans',sans-serif", ...(props.style || {}) }} />;
}
function Select(props) {
  return <select {...props} style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${C.line}`, fontSize: 13, fontFamily: "'Public Sans',sans-serif", ...(props.style || {}) }} />;
}
function Btn({ children, onClick, kind = "primary", style, type = "button", className }) {
  const styles = {
    primary: { background: C.ink, color: "#fff" },
    ghost: { background: "#fff", color: C.text, border: `1px solid ${C.line}` },
    danger: { background: C.roseSoft, color: C.rose },
    brass: { background: C.brassSoft, color: C.brass },
  };
  return (
    <button type={type} onClick={onClick} className={className} style={{
      border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12.5, fontWeight: 700,
      cursor: "pointer", display: "flex", alignItems: "center", gap: 6, ...styles[kind], ...style,
    }}>{children}</button>
  );
}
function Th({ children, onClick, sortable, ...reste }) {
  return (
    <th {...reste} onClick={onClick} style={{ textAlign: "left", padding: "8px 10px", fontSize: 11, color: C.textSoft, fontWeight: 700, borderBottom: `1px solid ${C.line}`, cursor: sortable ? "pointer" : "default", userSelect: "none" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>{children}{sortable && <ArrowUpDown size={11} className="no-print" />}</span>
    </th>
  );
}
function Td({ children, style, ...reste }) { return <td {...reste} style={{ padding: "8px 10px", fontSize: 12.5, color: C.text, borderBottom: `1px solid ${C.line}`, ...style }}>{children}</td>; }
function Pill_({ text, color, bg }) { return <span style={{ background: bg, color, borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>{text}</span>; }

function exportCSV(filename, headers, rows) {
  const csv = [headers.join(";"), ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";"))].join("\n");
  telecharger(filename, "\uFEFF" + csv, "text/csv;charset=utf-8;");
}

function parseCSV(text) {
  // Séparateur reconnu automatiquement (; , ou tabulation) ; les cellules entre guillemets peuvent contenir des retours à la ligne.
  const clean = String(text).replace(/^\uFEFF/, "").replace(/^sep=.\r?\n/i, ""); const tete = clean.split(/\r?\n/, 1)[0] || "";
  const compte = (c) => tete.split(c).length; const sep = [";", "\t", ","].reduce((a, c) => compte(c) > compte(a) ? c : a, ";");
  const lignes = []; let ligne = [], cellule = "", dans = false;
  const finLigne = () => { ligne.push(cellule); cellule = ""; if (ligne.some(v => v.trim())) lignes.push(ligne); ligne = []; };
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (dans) { if (c === '"' && clean[i + 1] === '"') { cellule += '"'; i++; } else if (c === '"') dans = false; else cellule += c; }
    else if (c === '"') dans = true; else if (c === sep) { ligne.push(cellule); cellule = ""; } else if (c === "\n") finLigne(); else if (c !== "\r") cellule += c;
  }
  finLigne();
  return lignes;
}

/* ================= Index en mémoire (rapidité) =================
   Chaque liste n'est parcourue qu'une fois tant qu'elle n'a pas changé : bulletins, classements et grilles restent rapides même avec des milliers de notes. */
const cacheIndex = new WeakMap();
const indexer = (liste, nom, fabriquer) => {
  let c = cacheIndex.get(liste); if (!c) { c = {}; cacheIndex.set(liste, c); }
  return c[nom] || (c[nom] = fabriquer(liste));
};
const cleNote = (studentId, matiereId, trimestre) => `${studentId}|${matiereId}|${trimestre}`;
const indexNotes = (notes) => indexer(notes, "notes", l => { const m = new Map(); l.forEach(n => { const k = cleNote(n.studentId, n.matiereId, n.trimestre); if (!m.has(k)) m.set(k, n); }); return m; });
const valeurNote = (notes, studentId, matiereId, trimestre) => { const n = indexNotes(notes).get(cleNote(studentId, matiereId, trimestre)); return n && n.note != null ? n.note : null; };
const indexParId = (liste) => indexer(liste, "id", l => { const m = new Map(); l.forEach(x => { if (!m.has(x.id)) m.set(x.id, x); }); return m; });
const indexPaiements = (paiements) => indexer(paiements, "eleve", l => { const m = new Map(); l.forEach(p => m.set(p.studentId, (m.get(p.studentId) || 0) + Number(p.montant || 0))); return m; });
// Pour trier : espaces en trop retirés, apostrophe ignorée (« M'mah » se classe comme « Mmah », après « Mamadou » et avant « Moussa »).
const nomPropre = (t) => String(t || "").replace(/['’‘`´ʼ]/g, "").replace(/-/g, " ").trim().replace(/\s+/g, " ");
/* Efface les erreurs d'arrondi de l'ordinateur : sans cela, deux élèves à moyenne exactement égale pouvaient recevoir deux rangs différents.
   Moyenne d'une matière : 11 décimales (étape intermédiaire) ; moyenne générale : 8 décimales. */
const arrondir = (x, n) => Math.round(x * n) / n;
const moyenneMatiere = (x) => arrondir(x, 1e11);
const moyenneJuste = (x) => arrondir(x, 1e8);
const parPrenoms = (a, b) => nomPropre(a.prenoms).localeCompare(nomPropre(b.prenoms), "fr") || nomPropre(a.nom).localeCompare(nomPropre(b.nom), "fr");
/* Classement : meilleure moyenne d'abord ; à égalité, ou sans moyenne (en fin de liste), par prénoms de A à Z. */
const parMoyenne = (a, b) => a.moyenne == null || b.moyenne == null ? (a.moyenne == null ? 1 : 0) - (b.moyenne == null ? 1 : 0) || parPrenoms(a.student, b.student) : b.moyenne - a.moyenne || parPrenoms(a.student, b.student);
const sansAccent = (t) => String(t == null ? "" : t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const dateFr = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d.split("-").reverse().join("/") : (d || "");

/* ================= Photos : réduites avant enregistrement (sinon la base devient lourde et lente) ================= */
const reduireImage = (source, cote, type = "image/jpeg") => new Promise((ok, ko) => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, cote / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const x = c.getContext("2d"); if (type === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL(type, 0.82));
  };
  im.onerror = () => ko(new Error("Image illisible"));
  im.src = source;
});
const lireImage = async (fichier, cote, type) => { const url = URL.createObjectURL(fichier); try { return await reduireImage(url, cote, type); } finally { URL.revokeObjectURL(url); } };

/* ================= Lecture d'un fichier texte (CSV) : UTF-8, sinon l'encodage habituel d'Excel en français ================= */
const lireTexteFichier = async (fichier) => {
  const octets = await fichier.arrayBuffer();
  try { return new TextDecoder("utf-8", { fatal: true }).decode(octets); } catch (e) { return new TextDecoder("windows-1252").decode(octets); }
};
const telecharger = (nom, contenu, type) => {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = document.createElement("a"); a.href = url; a.download = nom.replace(/[\\/:*?"<>|]+/g, "-"); document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

/* ================= Excel (.xlsx) sans bibliothèque externe ================= */
const TABLE_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (o) => { let c = 0xFFFFFFFF; for (let i = 0; i < o.length; i++) c = TABLE_CRC[(c ^ o[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function creerZip(fichiers) {
  const enc = new TextEncoder(); const morceaux = []; const centrale = []; let pos = 0;
  Object.entries(fichiers).forEach(([nom, texte]) => {
    const n = enc.encode(nom), d = enc.encode(texte), crc = crc32(d);
    const tete = new DataView(new ArrayBuffer(30));
    tete.setUint32(0, 0x04034b50, true); tete.setUint16(4, 20, true); tete.setUint16(6, 0x0800, true); tete.setUint16(12, 0x21, true);
    tete.setUint32(14, crc, true); tete.setUint32(18, d.length, true); tete.setUint32(22, d.length, true); tete.setUint16(26, n.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    morceaux.push(tete.buffer, n, d); centrale.push(c.buffer, n); pos += 30 + n.length + d.length;
  });
  const taille = centrale.reduce((s, x) => s + x.byteLength, 0); const nb = Object.keys(fichiers).length;
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, nb, true); fin.setUint16(10, nb, true); fin.setUint32(12, taille, true); fin.setUint32(16, pos, true);
  return new Blob([...morceaux, ...centrale, fin.buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
async function ouvrirZip(tampon) {
  const v = new DataView(tampon), o = new Uint8Array(tampon);
  let f = o.length - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) throw new Error("Fichier Excel illisible ou incomplet.");
  const nb = v.getUint16(f + 10, true); let p = v.getUint32(f + 16, true); const entrees = {}; const dec = new TextDecoder();
  for (let i = 0; i < nb; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("Fichier Excel illisible ou incomplet.");
    const lN = v.getUint16(p + 28, true), lX = v.getUint16(p + 30, true), lC = v.getUint16(p + 32, true);
    entrees[dec.decode(o.subarray(p + 46, p + 46 + lN))] = { methode: v.getUint16(p + 10, true), comp: v.getUint32(p + 20, true), brut: v.getUint32(p + 24, true), pos: v.getUint32(p + 42, true) };
    p += 46 + lN + lX + lC;
  }
  return {
    noms: Object.keys(entrees),
    texte: async (nom) => {
      const e = entrees[nom]; if (!e) return null;
      if (e.brut > 60e6) throw new Error("Fichier Excel trop volumineux.");
      const d = e.pos + 30 + v.getUint16(e.pos + 26, true) + v.getUint16(e.pos + 28, true);
      const brut = o.subarray(d, d + e.comp);
      if (e.methode === 0) return dec.decode(brut);
      if (e.methode !== 8) throw new Error("Compression Excel non prise en charge.");
      if (typeof DecompressionStream === "undefined") throw new Error("Navigateur trop ancien : mettez Google Chrome à jour pour importer un fichier Excel.");
      return await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    },
  };
}
const lettreCol = (i) => { let s = ""; i++; while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = (i - 1 - r) / 26; } return s; };
const numeroCol = (l) => { let n = 0; for (const c of l) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
const xml = (t) => String(t == null ? "" : t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Lit un classeur .xlsx (Excel, LibreOffice, Google Sheets, WPS) et renvoie ses feuilles sous forme de tableaux de valeurs. */
async function lireClasseur(tampon) {
  const o = new Uint8Array(tampon.slice(0, 8));
  if (o[0] === 0xD0 && o[1] === 0xCF) throw new Error("Ancien format .xls ou fichier protégé par un mot de passe. Dans Excel : Fichier → Enregistrer sous → « Classeur Excel (*.xlsx) », sans mot de passe.");
  if (o[0] !== 0x50 || o[1] !== 0x4B) throw new Error("Ce fichier n'est pas un classeur Excel (.xlsx).");
  const zip = await ouvrirZip(tampon);
  const dom = async (nom) => { const t = await zip.texte(nom); if (t == null) return null; const d = new DOMParser().parseFromString(t, "application/xml"); if (d.getElementsByTagName("parsererror").length) throw new Error("Fichier Excel endommagé."); return d; };
  const tous = (n, balise) => Array.from(n.getElementsByTagNameNS("*", balise));
  const wb = await dom("xl/workbook.xml"); if (!wb) throw new Error("Ce fichier n'est pas un classeur Excel (.xlsx).");
  const rels = {}; const r = await dom("xl/_rels/workbook.xml.rels"); if (r) tous(r, "Relationship").forEach(x => { rels[x.getAttribute("Id")] = x.getAttribute("Target"); });
  const partagees = []; const ss = await dom("xl/sharedStrings.xml");
  const texteDe = (n) => tous(n, "t").filter(t => { for (let q = t.parentNode; q && q !== n; q = q.parentNode) if (q.localName === "rPh") return false; return true; }).map(t => t.textContent).join("");
  if (ss) tous(ss, "si").forEach(si => partagees.push(texteDe(si)));
  const feuilles = [];
  for (const s of tous(wb, "sheet")) {
    const id = s.getAttribute("r:id") || s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || s.getAttributeNS("http://purl.oclc.org/ooxml/officeDocument/relationships", "id");
    const cible = rels[id]; if (!cible) continue;
    const d = await dom(cible.startsWith("/") ? cible.slice(1) : "xl/" + cible.replace(/^\.\//, "")); if (!d) continue;
    const grille = []; let ligneAuto = 0;
    tous(d, "row").forEach(row => {
      const li = row.getAttribute("r") ? Number(row.getAttribute("r")) - 1 : ligneAuto; ligneAuto = li + 1; if (li > 5000) return;
      const cells = []; let colAuto = 0;
      tous(row, "c").forEach(c => {
        const ref = c.getAttribute("r"); const ci = ref ? numeroCol(ref.replace(/\d+/g, "")) : colAuto; colAuto = ci + 1; if (ci > 300) return;
        const t = c.getAttribute("t"); const v = tous(c, "v")[0];
        let val = "";
        if (t === "inlineStr") val = texteDe(c); else if (t === "s") val = v ? (partagees[Number(v.textContent)] ?? "") : ""; else if (t === "str") val = v ? v.textContent : "";
        else if (t === "e" || t === "b") val = ""; else if (v && v.textContent !== "") { const n = Number(v.textContent); val = Number.isFinite(n) ? n : v.textContent; }
        cells[ci] = val;
      });
      grille[li] = cells;
    });
    for (let i = 0; i < grille.length; i++) { const l = grille[i] || []; grille[i] = Array.from({ length: l.length }, (_, k) => l[k] ?? ""); }
    feuilles.push({ nom: s.getAttribute("name"), grille });
  }
  return feuilles;
}

/* ----- Fiche de notes Excel : une classe, une période, tous les élèves en lignes, toutes les matières en colonnes ----- */
const MARQUE_FICHE = "CARMEL-NOTES-1";
function construireFicheExcel({ config, classe, periode, bareme, matieres, eleves, noteDe }) {
  // Colonnes : A = code élève (masquée), B = N°, C = Prénoms et Nom, D = Matricule, E… = matières. Ligne 8 (masquée) : identifiants de la classe, de la période et des matières.
  const nb = matieres.length, derniere = lettreCol(3 + nb), L_INFO = 8, L_TETE = 9, L_COEF = 10, L1 = 11;
  const texte = (ref, t, s) => `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${xml(t)}</t></is></c>`;
  const vide = (ref, s) => `<c r="${ref}" s="${s}"/>`;
  const ligne = (n, cells, ht, plus = "") => `<row r="${n}"${ht ? ` ht="${ht}" customHeight="1"` : ""}${plus}>${cells}</row>`;
  const milieu = 3 + Math.max(1, Math.ceil(nb / 2)); // début du bloc de droite
  const cD = lettreCol(Math.min(milieu, 3 + nb));
  const fusions = []; const lignes = [];
  const gauche = [config.etablissement, config.etablissementAdresse, config.etablissementTels ? `TÉLS : ${config.etablissementTels}` : "", [config.ire && `IRE : ${config.ire}`, config.dpe && `DPE : ${config.dpe}`].filter(Boolean).join("   ")];
  const droite = ["RÉPUBLIQUE DE GUINÉE", "Travail – Justice – Solidarité", `Année scolaire : ${config.anneeScolaire}`, ""];
  const finG = lettreCol(Math.min(milieu, 3 + nb) - 1);
  for (let i = 0; i < 4; i++) {
    const deuxBlocs = nb >= 2;
    lignes.push(ligne(i + 1, texte(`B${i + 1}`, gauche[i], i === 0 ? 2 : 3) + (deuxBlocs ? texte(`${cD}${i + 1}`, droite[i], i === 0 ? 4 : 5) : ""), i === 0 ? 18 : 14));
    if (deuxBlocs) { fusions.push(`B${i + 1}:${finG}${i + 1}`); if (cD !== derniere) fusions.push(`${cD}${i + 1}:${derniere}${i + 1}`); } else fusions.push(`B${i + 1}:${derniere}${i + 1}`);
  }
  lignes.push(ligne(5, texte("B5", "FICHE DE NOTES", 1), 30)); fusions.push(`B5:${derniere}5`);
  lignes.push(ligne(6, texte("B6", `Classe : ${classe.nom}     —     Période : ${periode}     —     Notes sur ${bareme}`, 6), 20)); fusions.push(`B6:${derniere}6`);
  lignes.push(ligne(7, texte("B7", `Écrivez seulement dans les cases blanches, avec une virgule pour les demi-points (ex : 12,5). Laissez vide si l'élève n'a pas de note. Ensuite : Saisie de notes → Importer une fiche Excel remplie.`, 7), 26)); fusions.push(`B7:${derniere}7`);
  lignes.push(ligne(L_INFO, texte(`A${L_INFO}`, MARQUE_FICHE, 0) + texte(`B${L_INFO}`, classe.id, 0) + texte(`C${L_INFO}`, periode, 0) + texte(`D${L_INFO}`, config.anneeScolaire, 0) + matieres.map((m, i) => texte(`${lettreCol(4 + i)}${L_INFO}`, m.id, 0)).join(""), 0, ' hidden="1"'));
  lignes.push(ligne(L_TETE, texte(`A${L_TETE}`, "Code", 8) + texte(`B${L_TETE}`, "N°", 8) + texte(`C${L_TETE}`, "PRÉNOMS ET NOM", 9) + texte(`D${L_TETE}`, "MATRICULE", 8) + matieres.map((m, i) => texte(`${lettreCol(4 + i)}${L_TETE}`, m.nom, 8)).join(""), matieres.some(m => String(m.nom).length > 11) ? 34 : 24));
  lignes.push(ligne(L_COEF, vide(`A${L_COEF}`, 10) + vide(`B${L_COEF}`, 10) + vide(`C${L_COEF}`, 10) + vide(`D${L_COEF}`, 10) + matieres.map((m, i) => texte(`${lettreCol(4 + i)}${L_COEF}`, `coef ${m.coef}`, 10)).join(""), 14));
  eleves.forEach((e, i) => {
    const n = L1 + i, z = i % 2 ? 1 : 0;
    lignes.push(ligne(n, texte(`A${n}`, e.id, 0) + `<c r="B${n}" s="${11 + z}"><v>${i + 1}</v></c>` + texte(`C${n}`, `${e.prenoms} ${e.nom}`, 13 + z) + texte(`D${n}`, e.matricule || "", 11 + z)
      + matieres.map((m, k) => { const v = noteDe ? noteDe(e.id, m.id) : null; const ref = `${lettreCol(4 + k)}${n}`; return v != null ? `<c r="${ref}" s="15"><v>${v}</v></c>` : vide(ref, 15); }).join(""), 21));
  });
  const nFin = L1 + Math.max(eleves.length, 1) - 1; const zone = `E${L1}:${derniere}${nFin}`;
  const largeurNom = Math.min(42, Math.max(24, ...eleves.map(e => `${e.prenoms} ${e.nom}`.length + 3)));
  const largeurMat = (m) => Math.min(20, Math.max(8.5, ...String(m.nom).split(/\s+/).map(x => x.length * 1.18 + 2))).toFixed(2); // le mot le plus long tient sans être coupé
  const nomFeuille = (`${classe.nom} - ${periode}`).replace(/[[\]:*?/\\]/g, " ").slice(0, 31).replace(/^'+|'+$/g, "").trim() || "Notes";
  const pied = (t) => xml(String(t || "").replace(/&/g, "et"));
  const f = (t, plus = "") => `<font>${plus}<sz val="${t}"/><color rgb="FF232823"/><name val="Calibri"/><family val="2"/></font>`;
  const fc = (t, coul, plus = "") => `<font>${plus}<sz val="${t}"/><color rgb="FF${coul}"/><name val="Calibri"/><family val="2"/></font>`;
  const plein = (c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const bord = (c, s) => `<border>${["left", "right", "top", "bottom"].map(k => `<${k} style="${s}"><color rgb="FF${c}"/></${k}>`).join("")}<diagonal/></border>`;
  const xf = (font, fill, border, h, opt = "", verrou = 1, fmt = 0) => `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0"${fmt ? ' applyNumberFormat="1"' : ""} applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" applyProtection="1"><alignment horizontal="${h}" vertical="center"${opt}/><protection locked="${verrou}"/></xf>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.##"/></numFmts><fonts count="9">${f(11)}${fc(18, "1F3A32", "<b/>")}${fc(12, "1F3A32", "<b/>")}${f(10)}${fc(12, "B8863A", "<b/>")}${fc(9, "5B645C", "<i/>")}${fc(10, "FFFFFF", "<b/>")}${fc(9, "EFE1C8")}${f(11, "<b/>")}</fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${plein("1F3A32")}${plein("F1F4EE")}${plein("DEE8DE")}${plein("FFFFFF")}</fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>${bord("8A958C", "thin")}${bord("16281F", "thin")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="16">${[
    xf(0, 0, 0, "left"), xf(1, 0, 0, "center"), xf(2, 0, 0, "left"), xf(3, 0, 0, "left"), xf(2, 0, 0, "right"), xf(3, 0, 0, "right"), xf(4, 0, 0, "center"), xf(5, 0, 0, "center", ' wrapText="1"'),
    xf(6, 2, 2, "center", ' wrapText="1"'), xf(6, 2, 2, "left", ' wrapText="1" indent="1"'), xf(7, 2, 2, "center"), xf(3, 3, 1, "center"), xf(3, 4, 1, "center"), xf(8, 3, 1, "left", ' indent="1"'), xf(8, 4, 1, "left", ' indent="1"'), xf(8, 5, 1, "center", "", 0, 164),
  ].join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const feuille = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${derniere}${nFin}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane xSplit="4" ySplit="${L_COEF}" topLeftCell="E${L1}" activePane="bottomRight" state="frozen"/><selection pane="topRight"/><selection pane="bottomLeft"/><selection pane="bottomRight" activeCell="E${L1}" sqref="E${L1}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="10" hidden="1" customWidth="1"/><col min="2" max="2" width="5" customWidth="1"/><col min="3" max="3" width="${largeurNom}" customWidth="1"/><col min="4" max="4" width="14" customWidth="1"/>${matieres.map((m, i) => `<col min="${5 + i}" max="${5 + i}" width="${largeurMat(m)}" customWidth="1"/>`).join("")}</cols><sheetData>${lignes.join("")}</sheetData><sheetProtection sheet="1" formatColumns="0" formatRows="0"/><mergeCells count="${fusions.length}">${fusions.map(x => `<mergeCell ref="${x}"/>`).join("")}</mergeCells>${nb && eleves.length ? `<dataValidations count="1"><dataValidation type="decimal" allowBlank="1" showErrorMessage="1" errorTitle="Note non valable" error="La note doit être un nombre entre 0 et ${bareme}. Utilisez la virgule pour les demi-points (ex : 12,5)." sqref="${zone}"><formula1>0</formula1><formula2>${bareme}</formula2></dataValidation></dataValidations>` : ""}<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.45" bottom="0.55" header="0.2" footer="0.25"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L${pied(config.etablissement)}&amp;C${pied(`${classe.nom} – ${periode}`)}&amp;RPage &amp;P / &amp;N</oddFooter></headerFooter></worksheet>`;
  const nomXml = `'${nomFeuille.replace(/'/g, "''")}'`;
  return creerZip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews><sheets><sheet name="${xml(nomFeuille)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">${xml(nomXml)}!$B$1:$${derniere}$${nFin}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">${xml(nomXml)}!$${L_TETE}:$${L_COEF}</definedName></definedNames></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/worksheets/sheet1.xml": feuille, "xl/styles.xml": styles,
  });
}

/* Analyse une fiche remplie SANS rien enregistrer : reconnaît la classe, la période, les élèves et les matières, et classe chaque note
   (nouvelle, identique, différente, refusée). « contexte » = données actuelles de l'application ; « choix » = classe et période affichées,
   utilisées seulement si le fichier ne vient pas de l'application. */
function analyserFicheRemplie(feuilles, contexte, choix) {
  const { classes, students, notes, config, matieresDe, configDe, eligible } = contexte;
  const refus = (m) => { throw new Error(m); };
  let g = null, marque = -1;
  for (const f of feuilles) { const i = f.grille.findIndex(l => l && String(l[0]).trim() === MARQUE_FICHE); if (i >= 0) { g = f.grille; marque = i; break; } }
  let classe, periode, colMat = [], colCode = -1, colMatricule = -1, colNom = -1, debut = 0;
  const avertissements = [];
  if (g) {
    const info = g[marque];
    classe = classes.find(c => c.id === String(info[1]).trim()); if (!classe) refus("La classe de cette fiche n'existe plus dans l'application.");
    periode = String(info[2]).trim(); const annee = String(info[3]).trim();
    if (annee && annee !== config.anneeScolaire) refus(`Cette fiche est celle de l'année ${annee}, alors que l'application est sur ${config.anneeScolaire}. Rien n'est importé.`);
    const mats = matieresDe(classe.id); const inconnues = [];
    for (let k = 4; k < info.length; k++) {
      const id = String(info[k]).trim(), entete = String((g[marque + 1] || [])[k] || "").trim(); if (!id && !entete) continue;
      const m = mats.find(x => x.id === id) || mats.find(x => sansAccent(x.nom) === sansAccent(entete));
      if (m) colMat.push({ k, m }); else inconnues.push(entete || id);
    }
    if (inconnues.length) avertissements.push(`Matière(s) absente(s) de la configuration de la classe, ignorée(s) : ${inconnues.join(", ")}`);
    colCode = 0; colNom = 2; colMatricule = 3; debut = marque + 2;
  } else {
    // Fichier fait à la main (ou ancien export) : on repère la ligne d'en-tête qui contient « Matricule » ou « Prénoms et Nom ».
    for (const f of feuilles) {
      const i = f.grille.findIndex(l => l && l.some(x => sansAccent(x) === "matricule") && l.filter(x => String(x).trim()).length >= 3);
      if (i >= 0) { g = f.grille; debut = i + 1; break; }
    }
    if (!g) refus("Ce fichier n'a pas la forme d'une fiche de notes : aucune colonne « Matricule » trouvée.");
    if (!choix || !choix.classeId || !choix.periode) refus("Choisissez d'abord la classe et la période, puis réimportez ce fichier.");
    classe = classes.find(c => c.id === choix.classeId); periode = choix.periode;
    avertissements.push(`Ce fichier ne vient pas de l'application : il est lu pour la classe « ${classe.nom} » et la période « ${periode} » affichées à l'écran. Vérifiez bien.`);
    const mats = matieresDe(classe.id); const inconnues = [];
    g[debut - 1].forEach((h, k) => {
      const t = sansAccent(h).replace(/\s*\(coef.*$/, ""); if (!t) return;
      if (t === "matricule") colMatricule = k; else if (/nom/.test(t) && colNom < 0) colNom = k; else if (/^(n°|no|n|sexe|code)$/.test(t)) return;
      else { const m = mats.find(x => sansAccent(x.nom) === t); if (m) colMat.push({ k, m }); else inconnues.push(String(h).trim()); }
    });
    if (inconnues.length) avertissements.push(`Colonne(s) non reconnue(s), ignorée(s) : ${inconnues.join(", ")}`);
  }
  const cfg = configDe(classe.id);
  if (!cfg.periodes.includes(periode)) refus(`La période « ${periode} » n'existe pas (ou plus) pour la classe ${classe.nom}. Périodes actuelles : ${cfg.periodes.join(", ")}.`);
  if (!colMat.length) refus(`Aucune matière de la fiche ne correspond aux matières configurées pour ${classe.nom}.`);
  const vues = new Set(); colMat = colMat.filter(c => { if (vues.has(c.m.id)) return false; vues.add(c.m.id); return true; });
  const bareme = Number(cfg.bareme) || 20; const deClasse = students.filter(s => s.classeId === classe.id);
  const parCode = indexParId(students), dejaLus = new Set();
  const r = { classe, periode, bareme, nouvelles: [], identiques: 0, differentes: [], refusees: [], inconnus: [], avertissements, nbEleves: 0, vides: 0 };
  for (let i = debut; i < g.length; i++) {
    const l = g[i] || []; const code = colCode >= 0 ? String(l[colCode] ?? "").trim() : "", matr = colMatricule >= 0 ? String(l[colMatricule] ?? "").trim() : "", nom = colNom >= 0 ? String(l[colNom] ?? "").trim() : "";
    const remplies = colMat.filter(c => { const t = String(l[c.k] ?? "").trim(); return t !== "" && !/^coef/i.test(t); });
    if (!code && !matr && !nom) { if (remplies.length) r.inconnus.push(`ligne ${i + 1} (sans nom)`); continue; }
    if (sansAccent(nom) === "prenoms et nom" || sansAccent(matr) === "matricule") continue;
    let e = code ? parCode.get(code) : null;
    if (!e && matr) e = deClasse.find(s => sansAccent(s.matricule) === sansAccent(matr));
    if (!e && nom) { const c = deClasse.filter(s => sansAccent(`${s.prenoms} ${s.nom}`) === sansAccent(nom) || sansAccent(`${s.nom} ${s.prenoms}`) === sansAccent(nom)); if (c.length === 1) e = c[0]; }
    const qui = nom || matr || code;
    if (!e) { if (remplies.length) r.inconnus.push(`${qui} (élève introuvable)`); continue; }
    if (e.classeId !== classe.id) { if (remplies.length) r.inconnus.push(`${qui} (n'est plus en ${classe.nom})`); continue; }
    if (eligible && !eligible(e)) { if (remplies.length) r.inconnus.push(`${qui} (pas encore passé à la comptabilité)`); continue; }
    if (dejaLus.has(e.id)) { if (remplies.length) r.inconnus.push(`${qui} (en double dans le fichier, 2e ligne ignorée)`); continue; }
    dejaLus.add(e.id); if (remplies.length) r.nbEleves++; r.vides += colMat.length - remplies.length;
    remplies.forEach(({ k, m }) => {
      const brut = l[k]; let v = typeof brut === "number" ? brut : (() => { const t = String(brut).trim().replace(/\s/g, "").replace(",", ".").replace(/\/\d+$/, ""); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; })();
      const nomE = `${e.prenoms} ${e.nom}`;
      if (!Number.isFinite(v)) { r.refusees.push(`${nomE} — ${m.nom} : « ${String(brut).trim()} » n'est pas une note`); return; }
      if (v < 0 || v > bareme) { r.refusees.push(`${nomE} — ${m.nom} : ${v > 30000 ? "case transformée en date par Excel, réécrivez la note avec une virgule (ex : 12,5)" : `${v} n'est pas entre 0 et ${bareme}`}`); return; }
      v = Math.round(v * 100) / 100;
      const avant = valeurNote(notes, e.id, m.id, periode); const x = { studentId: e.id, matiereId: m.id, trimestre: periode, note: v, avant, nomE, nomM: m.nom };
      if (avant == null) r.nouvelles.push(x); else if (Number(avant) === v) r.identiques++; else r.differentes.push(x);
    });
  }
  return r;
}
/* Enregistre une série de notes en une seule fois (sans jamais créer de doublon). */
const appliquerNotes = (notes, changements) => {
  const voulu = new Map(changements.map(c => [cleNote(c.studentId, c.matiereId, c.trimestre), c])); const faits = new Set();
  const suite = notes.map(n => { const k = cleNote(n.studentId, n.matiereId, n.trimestre); const c = voulu.get(k); if (!c || faits.has(k)) return n; faits.add(k); return { ...n, note: c.note }; });
  voulu.forEach((c, k) => { if (!faits.has(k) && c.note != null) suite.push({ id: uid("n"), studentId: c.studentId, matiereId: c.matiereId, trimestre: c.trimestre, note: c.note }); });
  return suite;
};

/* ================= Copie de secours sur l'appareil (coupure de courant ou d'internet) =================
   Tant qu'une modification n'est pas confirmée par le serveur, une copie reste dans ce navigateur. Elle est effacée dès que tout est enregistré. */
const secours = (() => {
  const ouvrir = () => new Promise((ok, ko) => { const r = indexedDB.open("le-cahier-secours", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const faire = async (mode, action) => { const db = await ouvrir(); try { return await new Promise((ok, ko) => { const tx = db.transaction("kv", mode); const q = action(tx.objectStore("kv")); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); }); } finally { db.close(); } };
  return { lire: () => faire("readonly", s => s.get("brouillon")).catch(() => null), ecrire: (v) => faire("readwrite", s => s.put(v, "brouillon")).catch(() => null), effacer: () => faire("readwrite", s => s.delete("brouillon")).catch(() => null) };
})();

/* Onglets de la Comptabilité (affichés sous le titre « Comptabilité » du menu de gauche, repliés par défaut). */
const COMPTA_ONGLETS = [
  ["effectifs", "Statistiques"], ["suivi", "Suivi par classe"], ["redevables", "Liste des redevables"], ["registre", "Registre"], ["rappel", "Rappel"], ["paiement", "Paiement"],
  ["stats", "Stats paiement"], ["elevesCompta", "Élèves en comptabilité"],
  ["personnel", "Personnel / Paie"], ["depenses", "Dépenses"], ["budget", "Budget"], ["rapport", "Rapport global"], ["rapportMensuel", "Rapport mensuel"], ["parametres", "Paramètres"],
];

/* Regroupement des onglets de la Comptabilité sous quelques titres cliquables. */
const COMPTA_GROUPES = [
  { k: "g1", label: "Élèves et effectifs", onglets: ["effectifs", "elevesCompta", "suivi", "registre"] },
  { k: "g2", label: "Paiements", onglets: ["paiement", "redevables", "rappel", "stats"] },
  { k: "g3", label: "Gestion financière", onglets: ["personnel", "depenses", "budget"] },
  { k: "g4", label: "Rapports", onglets: ["rapport", "rapportMensuel"] },
  { k: "g5", label: "Paramètres", onglets: ["parametres"] },
];

/* Cycle d'un niveau scolaire : préscolaire, primaire (1ère-6ème), collège (7ème-10ème), lycée (11ème-terminale). */
/* Analyse le nom d'un niveau : rang (0 = Petite Section … 3 = 1ère … 13 = 11ème, 14 = 12ème, 15 = Terminale) et filière du lycée
   (SM, SE… pour « 11ème SM », « 12ème SE », « TSM », « Terminale SE »). Renvoie null si le nom n'est pas reconnu. */
const analyserNiveau = (niveau) => {
  const n = String(niveau || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  let m = n.match(/^(petite|moyenne|grande)\s*section\s*$/);
  if (m) return { rang: { petite: 0, moyenne: 1, grande: 2 }[m[1]], filiere: "" };
  m = n.match(/^(?:terminale|tle)\s*\.?\s*([a-z. \-]*)$/) || n.match(/^t([a-z]{1,3})$/);
  if (m) return { rang: 15, filiere: (m[1] || "").replace(/[^a-z]/g, "").toUpperCase() };
  m = n.match(/^(\d{1,2})\s*(?:ere|er|ieme|eme|e)?\s*([a-z. \-]*)$/);
  if (m) {
    const k = Number(m[1]); const reste = (m[2] || "").replace(/[^a-z]/g, "");
    if (k < 1 || k > 12) return null;
    if (k <= 10) return reste ? null : { rang: k + 2, filiere: "" };
    return { rang: k + 2, filiere: reste.toUpperCase() };
  }
  return null;
};
const ORIENTATION = "__ORIENTATION__";
/* Niveau suivant pour le passage automatique : garde la filière (11ème SM → 12ème SM → TSM ; 11ème SE → 12ème SE → TSE).
   Renvoie ORIENTATION quand le choix ne peut pas se faire seul (ex : 10ème → 11ème SM ou 11ème SE), null s'il n'y a pas de niveau suivant. */
const niveauSuivantDe = (niveau, dispo) => {
  const p = analyserNiveau(niveau);
  if (!p) { const i = dispo.indexOf(niveau); return i !== -1 && i + 1 < dispo.length ? dispo[i + 1] : null; }
  const plus = dispo.map(x => ({ n: x, a: analyserNiveau(x) })).filter(x => x.a && x.a.rang > p.rang);
  if (!plus.length) return null;
  const rangCible = Math.min(...plus.map(x => x.a.rang));
  const cand = plus.filter(x => x.a.rang === rangCible);
  if (p.filiere) { const f = cand.find(x => x.a.filiere === p.filiere) || cand.find(x => !x.a.filiere); return f ? f.n : ORIENTATION; }
  const g = cand.find(x => !x.a.filiere);
  return g ? g.n : ORIENTATION;
};

const cycleDeNiveau = (niveau) => {
  const an = analyserNiveau(niveau);
  if (an) return an.rang <= 2 ? "prescolaire" : an.rang <= 8 ? "primaire" : an.rang <= 12 ? "college" : "lycee";
  const n = String(niveau || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (/^(petite|moyenne|grande)\s*section/.test(n)) return "prescolaire";
  if (/^terminale/.test(n)) return "lycee";
  const m = n.match(/^(\d{1,2})\s*(er|ere|eme|e)\b/);
  if (m) { const k = Number(m[1]); if (k >= 1 && k <= 6) return "primaire"; if (k >= 7 && k <= 10) return "college"; if (k >= 11 && k <= 12) return "lycee"; }
  return "autre";
};

/* ================= Fusion des enregistrements simultanés =================
   Quand un autre poste a enregistré entre-temps, on réunit les deux séries de modifications au lieu d'écraser ou de bloquer. */
const CLES_DONNEES = ["classes", "students", "paiements", "staff", "paieHist", "depenses", "matieresConfig", "configNiveaux", "tranchesEcole", "notes", "materiels", "archives", "corbeille", "budgets", "conduites", "config", "journal"];
const cacheCanon = new WeakMap(); // les listes ne changent que lorsqu'on les modifie : inutile de les recalculer à chaque enregistrement
const canon = (v) => {
  const tri = (x) => Array.isArray(x) ? x.map(tri) : (x && typeof x === "object") ? Object.keys(x).sort().reduce((o, k) => { if (x[k] !== undefined) o[k] = tri(x[k]); return o; }, {}) : x;
  const calcul = () => JSON.stringify(tri(v === undefined ? null : v));
  if (!v || typeof v !== "object") return calcul();
  let c = cacheCanon.get(v); if (c === undefined) { c = calcul(); cacheCanon.set(v, c); }
  return c;
};
/* Fusion en 3 points d'une valeur : « base » = dernière version commune, « local » = ici, « serveur » = enregistré par un autre poste.
   Les listes sont fusionnées élément par élément (une note = un élève + une matière + une période), les fiches champ par champ :
   deux personnes peuvent donc saisir des notes de classes différentes en même temps. Seule la MÊME case modifiée différemment
   des deux côtés est un vrai conflit (sauf si prefererLocal : on garde alors la dernière frappe de l'utilisateur). */
const CLE_ELEMENT = { notes: (n) => `${n.studentId}|${n.matiereId}|${n.trimestre}`, conduites: (c) => `${c.studentId}|${c.trimestre}` };
const CONFLIT = { conflit: true };
const estObjet = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const fusionnerValeur = (nom, local, serveur, base, prefererLocal) => {
  const cl = canon(local), cs = canon(serveur), cb = canon(base);
  if (cl === cs || cl === cb) return { v: serveur };
  if (cs === cb) return { v: local };
  if (Array.isArray(local) && Array.isArray(serveur)) {
    const cle = CLE_ELEMENT[nom] || ((x) => x && x.id); const b = Array.isArray(base) ? base : [];
    const indexe = (l) => { const m = new Map(); for (const x of l) { const k = cle(x); if (k === undefined || k === null) return null; if (!m.has(k)) m.set(k, x); } return m; };
    const L = indexe(local), S = indexe(serveur), B = indexe(b);
    if (!L || !S || !B) return prefererLocal ? { v: local } : CONFLIT;
    const suite = []; let echec = false;
    const traiter = (k) => {
      const l = L.get(k), s = S.get(k), o = B.get(k);
      if (l === undefined && s === undefined) return;
      if (l === undefined) { if (o === undefined || (canon(s) !== canon(o) && !prefererLocal)) { if (o !== undefined) { echec = true; return; } suite.push(s); } return; } // supprimé ici : on ne le remet que s'il est nouveau ailleurs
      if (s === undefined) { if (o === undefined) suite.push(l); else if (canon(l) !== canon(o)) { if (prefererLocal) suite.push(l); else echec = true; } return; }
      if (CLE_ELEMENT[nom]) { const l2 = { ...l, id: s.id }; const r = fusionnerValeur("", l2, s, o ? { ...o, id: s.id } : o, prefererLocal); if (r.conflit) echec = true; else suite.push(r.v); return; }
      const r = fusionnerValeur("", l, s, o, prefererLocal); if (r.conflit) echec = true; else suite.push(r.v);
    };
    S.forEach((_, k) => traiter(k)); L.forEach((_, k) => { if (!S.has(k)) traiter(k); });
    return echec ? CONFLIT : { v: suite };
  }
  if (estObjet(local) && estObjet(serveur)) {
    const b = estObjet(base) ? base : {}; const suite = {};
    for (const k of new Set([...Object.keys(serveur), ...Object.keys(local)])) {
      const r = fusionnerValeur(k, local[k], serveur[k], b[k], prefererLocal); if (r.conflit) return CONFLIT;
      if (r.v !== undefined) suite[k] = r.v;
    }
    return { v: suite };
  }
  return prefererLocal ? { v: local } : CONFLIT;
};
const CLES_ANNEE = ["notes", "paiements", "paieHist", "depenses", "materiels", "conduites", "budgets"]; // rubriques propres à une année scolaire
const fusionnerEtats = (local, serveur, base, prefererLocal = false) => {
  const annee = (e) => e && e.config && e.config.anneeScolaire;
  if (annee(local) !== annee(serveur) && base.config) {
    // L'année a été changée d'un côté : si l'autre côté a saisi des données de l'ancienne année, on ne mélange surtout pas.
    const autre = annee(local) === annee(JSON.parse(`{"config":${base.config}}`)) ? local : serveur;
    if (CLES_ANNEE.some(k => autre[k] !== undefined && base[k] !== undefined && canon(autre[k]) !== base[k])) return { conflit: true, cle: "annee" };
  }
  const fusion = { ...serveur }; const adoptes = [];
  for (const k of CLES_DONNEES) {
    if (serveur[k] === undefined) { fusion[k] = local[k]; continue; }
    const cb = base[k]; // texte canonique de la dernière version commune
    if (cb !== undefined && canon(serveur[k]) === cb) { fusion[k] = local[k]; continue; }
    if (canon(local[k]) === canon(serveur[k])) { fusion[k] = local[k]; continue; }
    const r = fusionnerValeur(k, local[k], serveur[k], cb === undefined ? undefined : JSON.parse(cb), prefererLocal);
    if (r.conflit) return { conflit: true, cle: k };
    fusion[k] = r.v; if (canon(r.v) !== canon(local[k])) adoptes.push(k);
  }
  return { conflit: false, fusion, adoptes };
};

/* ================= App ================= */
export default function App() {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState(""); const [pwdErr, setPwdErr] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [saveStatus, setSaveStatus] = useState("saved");
  const [retrySaveTick, setRetrySaveTick] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [conflit, setConflit] = useState(null);
  const versionServeur = useRef(null); // dernière date de mise à jour connue côté serveur
  const userId = session?.user?.id || null;
  const chargePour = useRef(null);     // utilisateur dont les données sont déjà en mémoire
  const [menu, setMenu] = useState("accueil");
  const [comptaGroupe, setComptaGroupe] = useState(""); // groupe d'onglets de la Comptabilité actuellement déplié
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [classes, setClasses] = useState(initClasses());
  const [students, setStudents] = useState(initStudents());
  const [paiements, setPaiements] = useState(initPaiements());
  const [staff, setStaff] = useState(initStaff());
  const [paieHist, setPaieHist] = useState(initPaieHist());
  const [depenses, setDepenses] = useState(initDepenses());
  const [matieresConfig, setMatieresConfig] = useState(initMatieres());
  const [tranchesEcole, setTranchesEcole] = useState(initTranches());
  const [configNiveaux, setConfigNiveaux] = useState({});
  const [notes, setNotes] = useState(initNotes());
  const [materiels, setMateriels] = useState(initMateriels());
  const [archives, setArchives] = useState({});
  const [corbeille, setCorbeille] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [conduites, setConduites] = useState([]);
  const [journal, setJournal] = useState([]); // qui a fait quoi (paiements, suppressions, imports, restaurations…)

  /* ---- Paramètres généraux (devise, bulletin, mot de passe comptabilité) ---- */
  const [config, setConfig] = useState({ devise: "GNF", etablissement: "GROUPE SCOLAIRE PRIVÉ CARMEL", etablissementAdresse: "", etablissementTels: "", etablissementEmail: "", ire: "", dpe: "", anneeScolaire: "2026-2027", bareme: 20, comptaPassword: "compta2026", logo: null });
  const fmt = (n) => Number(n || 0).toLocaleString("fr-FR") + " " + config.devise;
  const mention = (n, bareme = 20) => {
    if (n == null) return "—";
    const r = n / bareme * 20;
    return r >= 16 ? "Très Bien" : r >= 14 ? "Bien" : r >= 12 ? "Assez Bien" : r >= 10 ? "Passable" : "Insuffisant";
  };

  /* ---- Connexion Supabase : session + chargement/sauvegarde des données ---- */
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthChecking(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => setSession(sess));
    return () => listener.subscription.unsubscribe();
  }, []);

  // Chargement : UNE seule fois par connexion. (Supabase signale la session à chaque retour sur l'onglet et chaque heure :
  // recharger à ces moments-là effaçait les saisies pas encore enregistrées.)
  useEffect(() => {
    if (!userId) { setComptaAuthed(false); setComptaPwd(""); return; }
    if (chargePour.current === userId) return;
    setLoadError(null);
    let annule = false;
    const minuteur = setTimeout(() => { if (!annule) { annule = true; setLoadError("Délai dépassé : la connexion est trop lente ou coupée."); } }, 90000);
    (async () => {
      let data, error;
      try {
        ({ data, error } = await supabase.from("app_state").select("data, updated_at").eq("id", "main").maybeSingle());
      } catch (e) {
        error = { message: (e && e.message) || "Connexion impossible." };
      }
      clearTimeout(minuteur);
      if (annule) return; // le délai a déjà affiché l'écran d'erreur : on ignore une réponse tardive
      annule = true;

      if (error) {
        // Vraie erreur (réseau, Supabase indisponible...) : on ne touche à RIEN pour ne jamais écraser les vraies données.
        setLoadError(error.message || "Erreur de connexion à la base de données.");
        return;
      }

      if (data && data.data) {
        versionServeur.current = data.updated_at || null;
        const serveur = data.data;
        const base = {}; CLES_DONNEES.forEach(k => { if (serveur[k] !== undefined) base[k] = canon(serveur[k]); });
        let d = serveur;
        // Copie de secours laissée par une coupure (courant, internet, navigateur fermé) : on propose de la récupérer.
        const copie = await secours.lire();
        if (copie && copie.userId === userId && copie.etat) {
          const quand = new Date(copie.date).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
          let r = fusionnerEtats(copie.etat, serveur, copie.base || {}); const douteux = r.conflit;
          if (r.conflit && r.cle !== "annee") r = fusionnerEtats(copie.etat, serveur, copie.base || {}, true);
          if (r.conflit) {
            window.alert(`Des modifications du ${quand} n'avaient pas été enregistrées, mais l'année scolaire a changé depuis sur un autre poste : elles ne peuvent pas être ajoutées automatiquement. Un fichier de secours va être téléchargé : gardez-le.`);
            telecharger(`secours-${copie.date.slice(0, 10)}.json`, JSON.stringify({ application: "le-cahier", date: copie.date, donnees: { ...copie.etat, config: { ...copie.etat.config, comptaPassword: undefined, comptaSecret: undefined } } }), "application/json");
          } else if (CLES_DONNEES.some(k => r.fusion[k] !== undefined && canon(r.fusion[k]) !== base[k] && !(serveur[k] === undefined && !Object.keys(r.fusion[k] || {}).length))) {
            const suite = douteux ? "\n\nCertaines de ces informations ont aussi été changées sur un autre poste : pour celles-là, votre version sera gardée." : "";
            if (window.confirm(`Des modifications du ${quand} n'avaient pas pu être enregistrées (coupure d'internet ou de courant). Elles ont été gardées sur cet appareil.${suite}\n\nOK : les récupérer.\nAnnuler : les abandonner.`)) d = { ...serveur, ...r.fusion };
          }
          if (d === serveur) secours.effacer(); else copieEcrite.current = true;
        }
        baseSync.current = base;
        setClasses(d.classes || initClasses());
        const studentsCharges = d.students || initStudents();
        const staffCharge = d.staff || initStaff();
        const idsEleves = new Set(studentsCharges.map(s => s.id));
        const idsStaff = new Set(staffCharge.map(s => s.id));

        setStudents(studentsCharges);
        setPaiements((d.paiements || initPaiements()).filter(p => idsEleves.has(p.studentId)));
        setStaff(staffCharge);
        setPaieHist((d.paieHist || initPaieHist()).filter(p => idsStaff.has(p.staffId)));
        setDepenses(d.depenses || initDepenses());
        setMatieresConfig(d.matieresConfig || initMatieres());
        setTranchesEcole(d.tranchesEcole || initTranches());
        setConfigNiveaux(d.configNiveaux || {});
        setNotes((d.notes || initNotes()).filter(n => idsEleves.has(n.studentId)));
        setMateriels(d.materiels || initMateriels());
        setArchives(d.archives || {});
        {
          // Données sans élève / sans membre du personnel : on ne les efface plus en silence, on les met à l'abri dans la Corbeille.
          const orph = {
            paiements: (d.paiements || []).filter(p => !idsEleves.has(p.studentId)),
            paieHist: (d.paieHist || []).filter(p => !idsStaff.has(p.staffId)),
            notes: (d.notes || []).filter(n => !idsEleves.has(n.studentId)),
            conduites: (d.conduites || []).filter(c => !idsEleves.has(c.studentId)),
          };
          const nbOrph = orph.paiements.length + orph.paieHist.length + orph.notes.length + orph.conduites.length;
          setCorbeille(nbOrph ? [...(d.corbeille || []), { id: uid("cb"), type: "orphelins", data: orph, label: `Données sans élève ni personnel rattaché (${orph.paiements.length} paiement(s), ${orph.notes.length} note(s), ${orph.paieHist.length} paie(s), ${orph.conduites.length} conduite(s))`, dateSuppression: new Date().toISOString().slice(0, 10), anneeScolaire: (d.config && d.config.anneeScolaire) || null }] : (d.corbeille || []));
        }
        setBudgets(d.budgets || []);
        setJournal(d.journal || []);
        setConduites((d.conduites || []).filter(c => idsEleves.has(c.studentId)));
        {
          const loadedConfig = d.config || { devise: "GNF", etablissement: "GROUPE SCOLAIRE PRIVÉ CARMEL", etablissementAdresse: "", etablissementTels: "", etablissementEmail: "", ire: "", dpe: "", anneeScolaire: "2026-2027", bareme: 20, comptaPassword: "compta2026", logo: null };
          setConfig({
            ...loadedConfig,
            anneeScolaire: ANNEES_SCOLAIRES.includes(loadedConfig.anneeScolaire) ? loadedConfig.anneeScolaire : ANNEES_SCOLAIRES[0],
          });
        }
      } else {
        // Aucune ligne trouvée ET aucune erreur : c'est vraiment une toute première installation.
        const ins = await supabase.from("app_state").insert({
          id: "main",
          data: {
            classes: initClasses(), students: initStudents(), paiements: initPaiements(),
            staff: initStaff(), paieHist: initPaieHist(), depenses: initDepenses(), matieresConfig: initMatieres(), tranchesEcole: initTranches(),
            notes: initNotes(), materiels: initMateriels(), archives: {}, corbeille: [], budgets: [], conduites: [], configNiveaux: {}, config: { devise: "GNF", etablissement: "GROUPE SCOLAIRE PRIVÉ CARMEL", etablissementAdresse: "", etablissementTels: "", etablissementEmail: "", ire: "", dpe: "", anneeScolaire: "2026-2027", bareme: 20, comptaPassword: "compta2026", logo: null },
          },
        }).select("updated_at");
        if (ins.error) { setLoadError(/row-level|policy|permission|42501/i.test(`${ins.error.message} ${ins.error.code}`) ? "Ce compte n'est pas autorisé à voir les données de l'école. Demandez à l'administrateur de l'ajouter." : (ins.error.message || "La base de données refuse l'accès.")); return; } // jamais d'affichage de données fictives
        versionServeur.current = (ins.data && ins.data[0] && ins.data[0].updated_at) || null;
        baseSync.current = {};
      }
      chargePour.current = userId;
      setDataLoaded(true);
    })();
    return () => { annule = true; clearTimeout(minuteur); };
  }, [userId, retryCount]);

  const saveEnCours = useRef(false);
  const saveEnAttente = useRef(false);
  const saveStatusRef = useRef("saved");
  const baseSync = useRef(null);   // version (par rubrique) de la dernière synchronisation avec le serveur
  const etatRef = useRef(null);    // dernier état complet affiché (toujours à jour)
  const setters = { classes: setClasses, students: setStudents, paiements: setPaiements, staff: setStaff, paieHist: setPaieHist, depenses: setDepenses, matieresConfig: setMatieresConfig, configNiveaux: setConfigNiveaux, tranchesEcole: setTranchesEcole, notes: setNotes, materiels: setMateriels, archives: setArchives, corbeille: setCorbeille, budgets: setBudgets, conduites: setConduites, config: setConfig, journal: setJournal };
  etatRef.current = { classes, students, paiements, staff, paieHist, depenses, matieresConfig, configNiveaux, tranchesEcole, notes, materiels, archives, corbeille, budgets, conduites, config, journal };
  useEffect(() => { saveStatusRef.current = saveStatus; }, [saveStatus]);
  const envois = useRef([]);          // derniers envois : permet de reconnaître notre propre écriture si la réponse du serveur s'est perdue
  const copieEcrite = useRef(false);
  const sansContenu = (v) => v == null || (typeof v === "object" && !Object.keys(v).length);
  const aDesModifs = () => !!baseSync.current && CLES_DONNEES.some(k => baseSync.current[k] === undefined ? !sansContenu(etatRef.current[k]) : canon(etatRef.current[k]) !== baseSync.current[k]);
  const garderCopie = () => { copieEcrite.current = true; return secours.ecrire({ userId, date: new Date().toISOString(), etat: etatRef.current, base: { ...baseSync.current } }); };
  const envoyer = async () => {
    // Un seul envoi à la fois : sur réseau lent, une ancienne sauvegarde ne peut plus écraser une plus récente.
    if (saveEnCours.current) { saveEnAttente.current = true; return; }
    if (!aDesModifs()) { setSaveStatus("saved"); if (copieEcrite.current) { copieEcrite.current = false; secours.effacer(); } return; } // rien de nouveau : aucun envoi
    saveEnCours.current = true;
    setSaveStatus("saving");
    const lent = setTimeout(garderCopie, 1500); // réseau lent : copie de secours sur l'appareil en attendant
    const noterBase = (e) => { const b = {}; CLES_DONNEES.forEach(k => { if (e[k] !== undefined) b[k] = canon(e[k]); }); baseSync.current = b; };
    const avecDelai = async (faire) => { const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 120000); try { return await faire(ctrl.signal); } finally { clearTimeout(t); } };
    let reussi = false, bloque = null;
    try {
      let aEnvoyer = etatRef.current;
      for (let tentative = 0; tentative < 6 && !reussi; tentative++) {
        // Mise à jour CONDITIONNELLE : n'écrit que si personne d'autre n'a enregistré depuis notre dernière synchronisation.
        const h = new Date().toISOString();
        envois.current = [...envois.current.slice(-5), { h, etat: aEnvoyer }];
        const { data: lignes, error } = await avecDelai(signal => {
          let req = supabase.from("app_state").update({ data: aEnvoyer, updated_at: h }).eq("id", "main");
          req = versionServeur.current ? req.eq("updated_at", versionServeur.current) : req.is("updated_at", null);
          return req.select("updated_at").abortSignal(signal);
        });
        if (error) break;
        if (lignes && lignes.length > 0) { versionServeur.current = lignes[0].updated_at; noterBase(aEnvoyer); reussi = true; break; }
        // Refusé : la base a changé depuis. On regarde ce qu'elle contient.
        const { data: ligne, error: e2 } = await avecDelai(signal => supabase.from("app_state").select("data, updated_at").eq("id", "main").abortSignal(signal).maybeSingle());
        if (e2 || !ligne || !ligne.data) break;
        const mien = envois.current.find(x => Date.parse(x.h) === Date.parse(ligne.updated_at));
        if (mien) { // c'était notre propre enregistrement, dont la réponse s'était perdue : on repart de là
          versionServeur.current = ligne.updated_at; noterBase(mien.etat);
          if (!aDesModifs()) { reussi = true; break; }
          aEnvoyer = etatRef.current; continue;
        }
        const r = fusionnerEtats(aEnvoyer, ligne.data, baseSync.current); // un autre poste a enregistré : on réunit les deux
        if (r.conflit) { bloque = r.cle; break; }
        const envoye = aEnvoyer;
        // Si l'utilisateur a continué à taper pendant l'échange, sa dernière frappe est conservée.
        r.adoptes.forEach(k => { setters[k](prev => canon(prev) === canon(envoye[k]) ? r.fusion[k] : fusionnerValeur(k, prev, r.fusion[k], envoye[k], true).v); });
        versionServeur.current = ligne.updated_at; noterBase(ligne.data); aEnvoyer = r.fusion;
      }
    } catch (e) { reussi = false; }
    clearTimeout(lent); saveEnCours.current = false;
    if (bloque) { saveEnAttente.current = false; await garderCopie(); setConflit(bloque); setSaveStatus("error"); return; }
    if (reussi) {
      saveEnAttente.current = false;
      setTimeout(() => envoyerRef.current(), 60); // envoie la suite s'il y en a, sinon marque « enregistré » et efface la copie de secours
    } else {
      saveEnAttente.current = false; garderCopie(); setSaveStatus("error");
      setTimeout(() => setRetrySaveTick(x => x + 1), 5000); // nouvelle tentative automatique (réseau faible ou coupé)
    }
  };
  const envoyerRef = useRef(null); envoyerRef.current = envoyer;
  useEffect(() => {
    if (!session || !dataLoaded || conflit) return;
    const t = setTimeout(() => envoyerRef.current(), 800);
    return () => clearTimeout(t);
  }, [classes, students, paiements, staff, paieHist, depenses, matieresConfig, configNiveaux, tranchesEcole, notes, materiels, archives, corbeille, budgets, conduites, config, journal, session, dataLoaded, retrySaveTick]);

  /* Va chercher ce que les AUTRES postes ont enregistré, sans rien perdre d'ici (même fusion que pour l'enregistrement).
     On demande d'abord seulement la date de la base : les données ne sont téléchargées que si elles ont changé. */
  const [actu, setActu] = useState({ etat: "", le: null }); const derniereActu = useRef(0);
  const actuEnCours = useRef(null);
  // silencieux = vérification automatique en arrière-plan : n'affiche rien pendant la recherche. Répond true si l'écran est à jour.
  const actualiser = async (silencieux = false) => {
    if (actuEnCours.current) { if (silencieux) return false; await actuEnCours.current; } // une vérification en cours a pu commencer avant le paiement : on refait
    if (!baseSync.current || conflit) return false;
    const travail = faireActualisation(silencieux); actuEnCours.current = travail;
    try { return await travail; } finally { if (actuEnCours.current === travail) actuEnCours.current = null; }
  };
  const faireActualisation = async (silencieux) => {
    derniereActu.current = Date.now(); if (!silencieux) setActu(a => ({ ...a, etat: "encours" }));
    const lire = async (champs) => { const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 90000); try { return await supabase.from("app_state").select(champs).eq("id", "main").abortSignal(ctrl.signal).maybeSingle(); } finally { clearTimeout(t); } };
    const libre = async () => { for (let i = 0; i < 600 && saveEnCours.current; i++) await new Promise(ok => setTimeout(ok, 200)); return !saveEnCours.current; };
    let ok = false;
    try {
      if (!(await libre())) throw new Error("occupé");
      const v = await lire("updated_at"); if (v.error || !v.data) throw new Error("lecture");
      if (Date.parse(v.data.updated_at) === Date.parse(versionServeur.current)) ok = true;
      else {
        const { data: ligne, error } = await lire("data, updated_at"); if (error || !ligne || !ligne.data) throw new Error("lecture");
        if (!(await libre())) throw new Error("occupé");
        // Rien d'asynchrone entre ici et la fin de l'application : aucune frappe ni aucun envoi ne peut s'intercaler.
        const connue = Date.parse(versionServeur.current) || 0, mien = envois.current.some(x => Date.parse(x.h) === Date.parse(ligne.updated_at));
        if (Date.parse(ligne.updated_at) <= connue) ok = true; // un enregistrement fait pendant le téléchargement a déjà réuni les deux
        else if (mien) { envoyerRef.current(); ok = true; }     // notre propre envoi dont la réponse s'était perdue
        else {
          const local = etatRef.current; const f = fusionnerEtats(local, ligne.data, baseSync.current);
          if (f.conflit) { envoyerRef.current(); throw new Error("conflit"); } // même case changée des deux côtés : la procédure d'enregistrement prévient et protège
          {
            const b = {}; CLES_DONNEES.forEach(k => { if (ligne.data[k] !== undefined) b[k] = canon(ligne.data[k]); });
            flushSync(() => { f.adoptes.forEach(k => setters[k](f.fusion[k])); });
            baseSync.current = b; versionServeur.current = ligne.updated_at; ok = true;
          }
        }
      }
    } catch (e) { ok = false; }
    // En arrière-plan, on ne redessine l'écran que si l'heure affichée (à la minute) ou l'état change.
    setActu(a => { const le = new Date(); if (!ok) return a.etat === "echec" ? a : { ...a, etat: "echec" }; return silencieux && a.etat === "ok" && a.le && Math.floor(a.le / 60000) === Math.floor(le / 60000) ? a : { etat: "ok", le }; });
    return ok;
  };
  const actualiserRef = useRef(null); actualiserRef.current = actualiser;

  // Avertit avant de fermer l'onglet si des modifications ne sont pas encore enregistrées (réseau lent ou coupé), et relance dès le retour d'internet.
  const aDesModifsRef = useRef(null); aDesModifsRef.current = aDesModifs;
  useEffect(() => {
    const avant = (e) => { if (saveStatusRef.current !== "reload" && aDesModifsRef.current()) { e.preventDefault(); e.returnValue = ""; } };
    const retour = () => setRetrySaveTick(x => x + 1);
    window.addEventListener("beforeunload", avant); window.addEventListener("online", retour);
    return () => { window.removeEventListener("beforeunload", avant); window.removeEventListener("online", retour); };
  }, []);
  /* ---- Sécurité : verrouillage automatique quand personne n'utilise l'appareil ---- */
  const COMPTA_MIN = 10, SESSION_MIN = 60; // minutes sans activité
  const derniereActivite = useRef(Date.now()); const verifierInactivite = useRef(null);
  verifierInactivite.current = () => {
    const minutes = (Date.now() - derniereActivite.current) / 60000;
    if (minutes >= COMPTA_MIN && (comptaAuthed || comptaPwd || comptaAChanger)) { setComptaAuthed(false); setComptaPwd(""); setComptaAChanger(false); }
    if (minutes >= SESSION_MIN && userId && dataLoaded && !aDesModifs()) { saveStatusRef.current = "reload"; Promise.resolve(supabase.auth.signOut()).catch(() => {}).then(() => window.location.reload()); }
  };
  useEffect(() => {
    const bouge = () => { derniereActivite.current = Date.now(); }; const ev = ["pointerdown", "keydown", "wheel", "touchstart"];
    ev.forEach(x => window.addEventListener(x, bouge, { passive: true, capture: true }));
    const t = setInterval(() => verifierInactivite.current(), 15000);
    return () => { clearInterval(t); ev.forEach(x => window.removeEventListener(x, bouge, { capture: true })); };
  }, []);
  useEffect(() => { derniereActivite.current = Date.now(); }, [notes]); // la dictée vocale compte comme une activité
  const noter = (quoi) => setJournal(prev => [...prev.slice(-799), { id: uid("j"), le: new Date().toISOString(), qui: (session && session.user && session.user.email) || "", quoi }]);
  const seDeconnecter = async () => {
    if (aDesModifs()) {
      if (!window.confirm("Des modifications ne sont pas encore enregistrées sur le serveur. Elles restent gardées sur cet appareil et vous seront proposées à la prochaine connexion.\n\nSe déconnecter quand même ?")) return;
      await garderCopie();
    }
    saveStatusRef.current = "reload";
    try { await supabase.auth.signOut(); } catch (e) {}
    window.location.reload(); // vide la mémoire : la personne suivante ne voit rien
  };

  /* ---- Élèves ---- */
  const [eleveForm, setEleveForm] = useState(null);
  const [eleveSearch, setEleveSearch] = useState(""); const [eleveFiltreClasse, setEleveFiltreClasse] = useState("");
  const [eleveSort, setEleveSort] = useState({ champ: "prenoms", dir: 1 });

  /* ---- Classes ---- */
  const [nouvelleClasseNiveau, setNouvelleClasseNiveau] = useState("");
  const [nouvelleClasseLibelle, setNouvelleClasseLibelle] = useState("");
  const [classeSelectionnee, setClasseSelectionnee] = useState(null);
  const [niveauConfigOuvert, setNiveauConfigOuvert] = useState(null);
  const [nouvellePeriodeNiveau, setNouvellePeriodeNiveau] = useState("");
  const [nouvelleTrancheNiveau, setNouvelleTrancheNiveau] = useState("");
  const [copieCibles, setCopieCibles] = useState([]);
  const [copieOptions, setCopieOptions] = useState({ matieres: true, bareme: false, periodes: false, frais: false });

  /* ---- Bulletin ---- */
  const [bulClasse, setBulClasse] = useState("cl1");
  const [bulTrimestre, setBulTrimestre] = useState("Trimestre 1");
  const [bulEleve, setBulEleve] = useState("");
  const [matiereForm, setMatiereForm] = useState(null);
  const [printAllView, setPrintAllView] = useState("");        // "" | "regle" | "attente" | "tout" : bulletins affichés pour l'impression
  const [verifPaie, setVerifPaie] = useState(false);
  // Menu Bulletin ouvert : on regarde toutes les 10 secondes si un autre poste a enregistré (paiement…). Seule la date est demandée tant que rien n'a changé.
  useEffect(() => {
    if (!dataLoaded || menu !== "bulletin") return;
    const voir = () => { if (!document.hidden) actualiserRef.current(true); };
    voir(); const t = setInterval(voir, 10000); document.addEventListener("visibilitychange", voir);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", voir); };
  }, [dataLoaded, menu]);
  const [listeAnnuelleView, setListeAnnuelleView] = useState(false);

  /* ---- Saisie de notes ---- */
  const [saisieClasse, setSaisieClasse] = useState("cl1");
  const [listeClasseId, setListeClasseId] = useState("cl1");
  const [ficheNotesView, setFicheNotesView] = useState(false);
  const [fichePeriode, setFichePeriode] = useState("");
  const [ficheParMatiere, setFicheParMatiere] = useState(false);  // 7ème à Terminale : fiche d'une seule matière (MCours, MCompo, MG)
  const [ficheAvecNotes, setFicheAvecNotes] = useState(false);
  useEffect(() => {
    if (dataLoaded && menu === "saisie" && ficheNotesView && ficheAvecNotes && Date.now() - derniereActu.current > 60000) actualiserRef.current();
  }, [dataLoaded, menu, ficheNotesView, ficheAvecNotes, saisieClasse, fichePeriode]);
  const [importNotes, setImportNotes] = useState(null);           // fiches Excel lues, en attente de confirmation
  const [dernierImport, setDernierImport] = useState(null);       // permet d'annuler le dernier import
  const [statSaisieClasse, setStatSaisieClasse] = useState("cl1");
  const [statSaisiePeriode, setStatSaisiePeriode] = useState("");
  const [resultatClasse, setResultatClasse] = useState("cl1");
  const [resultatAnnee, setResultatAnnee] = useState("");
  const [comptaAuthed, setComptaAuthed] = useState(false);
  const [comptaPwd, setComptaPwd] = useState(""); const [comptaErr, setComptaErr] = useState("");
  const [comptaAChanger, setComptaAChanger] = useState(false); const [comptaBloque, setComptaBloque] = useState(0); const comptaEssais = useRef(0);
  const [resultatPeriode, setResultatPeriode] = useState("");
  const [resultatTri, setResultatTri] = useState("rang");
  const [satisfecitView, setSatisfecitView] = useState(false);
  const [attestationView, setAttestationView] = useState(false);

  /* ---- Matériels didactiques ---- */
  const [materielForm, setMaterielForm] = useState(null);
  const [materielFiltreClasse, setMaterielFiltreClasse] = useState("");

  /* ---- Comptabilité (+ Finance + Statistiques, sous contrôle du comptable) ---- */
  const [compTab, setCompTab] = useState("effectifs");
  const [paieClasseFiltre, setPaieClasseFiltre] = useState("");
  const [paieRecherche, setPaieRecherche] = useState("");
  const [paieForm, setPaieForm] = useState({ studentId: "", trancheId: "", montant: "", mode: "Espèces" });
  const [recuId, setRecuId] = useState(null);
  const [ecouteVocalePaiement, setEcouteVocalePaiement] = useState(false);
  const [transcriptVocalPaiement, setTranscriptVocalPaiement] = useState("");
  const [ecouteVocaleNote, setEcouteVocaleNote] = useState(false);
  const [transcriptVocalNote, setTranscriptVocalNote] = useState("");
  const [eleveDictee, setEleveDictee] = useState("");
  const [periodeDictee, setPeriodeDictee] = useState("");
  const [notesDicteesEnAttente, setNotesDicteesEnAttente] = useState(null);
  const [staffForm, setStaffForm] = useState(null);
  const [paieAnnee, setPaieAnnee] = useState(new Date().getFullYear());
  const [rapportMoisIndex, setRapportMoisIndex] = useState(new Date().getMonth());
  const [rapportMoisAnnee, setRapportMoisAnnee] = useState(new Date().getFullYear());
  const [depForm, setDepForm] = useState({ categorie: "", montant: "", description: "" });
  const [suiviClasse, setSuiviClasse] = useState("cl1");
  const [suiviSort, setSuiviSort] = useState({ champ: "prenoms", dir: 1 });
  const [redevablesClasse, setRedevablesClasse] = useState("cl1");
  const [rappelClasse, setRappelClasse] = useState("cl1");
  const [anneeEnAttente, setAnneeEnAttente] = useState(null);

  const today = new Date().toISOString().slice(0, 10);

  /* ---------- Calculs ---------- */
  const classStats = (classeId) => {
    const l = students.filter(s => s.classeId === classeId);
    return { garcons: l.filter(s => s.sexe === "M").length, filles: l.filter(s => s.sexe === "F").length, total: l.length };
  };
  const niveauDe = (classeId) => { const c = indexParId(classes).get(classeId); return c ? (c.niveau || c.nom) : null; };
  const DEFAUT_NIVEAU = { fraisAnnuel: 0, bareme: 20, periodes: ["Trimestre 1", "Trimestre 2", "Trimestre 3"] };
  const configNiveau = (niveau) => configNiveaux[niveau] || DEFAUT_NIVEAU;
  const studentPaid = (id) => indexPaiements(paiements).get(id) || 0;
  const studentAttendu = (s) => {
    if (s?.montantPersonnalise !== undefined && s?.montantPersonnalise !== null && s?.montantPersonnalise !== "") return Number(s.montantPersonnalise);
    return Number(configNiveau(niveauDe(s?.classeId)).fraisAnnuel || 0);
  };
  const studentReste = (s) => studentAttendu(s) - studentPaid(s.id);
  const estBoursier = (s) => s?.montantPersonnalise !== undefined && s?.montantPersonnalise !== null && s?.montantPersonnalise !== "";
  // Éligible aux listes (saisie de notes, bulletin, liste de classe) : au moins un versement, ou boursier, ou case secrète (excluStats)
  const eligiblePourListes = (s) => indexPaiements(paiements).has(s.id) || estBoursier(s) || !!s?.excluStats;
  // En règle pour les bulletins : calculé en direct à partir des paiements, rien n'est mémorisé sur l'élève. Un boursier est jugé sur SON montant (0 = toujours en règle).
  // Les exceptions (excluStats) et les niveaux sans frais configurés ne sont jamais mis à part.
  const seuilBulletin = SEUILS_BULLETIN[config.regleBulletin] || SEUILS_BULLETIN.plus15;
  const enRegle = (s) => { if (!s || s.excluStats) return true; const a = studentAttendu(s); return !(a > 0) || seuilBulletin.ok(studentPaid(s.id), a); };
  const enRegleRef = useRef(null); enRegleRef.current = (id) => enRegle(students.find(x => x.id === id));
  // Avant d'imprimer des bulletins : on va chercher les tout derniers paiements enregistrés sur les autres ordinateurs.
  const verifierPaiements = async () => {
    if (verifPaie) return false;
    setVerifPaie(true);
    const ok = await Promise.race([actualiserRef.current(), new Promise(z => setTimeout(() => z(false), 15000))]);
    setVerifPaie(false);
    return !!ok || window.confirm("Impossible de vérifier les derniers paiements (connexion absente ou trop lente).\n\nUn parent a peut-être payé il y a quelques instants. Imprimer quand même avec la situation affichée ?");
  };
  const imprimerCategorie = async () => { if (await verifierPaiements()) setTimeout(() => window.print(), 150); };
  const imprimerUnBulletin = async (id) => {
    if (!(await verifierPaiements())) return;
    if (!enRegleRef.current(id) && !window.confirm(`Cet élève n'est pas encore en règle (il faut ${seuilBulletin.texte}).\n\nImprimer quand même son bulletin ?`)) return;
    setPrintAllView(""); setBulEleve(id); setTimeout(() => window.print(), 150); // on quitte l'aperçu de la classe, sinon tous les bulletins sortiraient
  };
  const totalEntrees = paiements.reduce((s, p) => { const el = indexParId(students).get(p.studentId); return (!el || el.excluStats) ? s : s + Number(p.montant); }, 0);
  const totalDepenses = depenses.reduce((s, d) => s + Number(d.montant), 0);
  const totalPaieVersee = paieHist.reduce((s, p) => staff.some(st => st.id === p.staffId) ? s + Number(p.montant) : s, 0);
  const bilan = totalEntrees - totalDepenses - totalPaieVersee;

  /* ---------- Actions Élèves / Classes ---------- */
  const saveEleve = () => {
    if (!eleveForm.prenoms || !eleveForm.nom) return;
    if (eleveForm.matricule && students.some(s => s.id !== eleveForm.id && (s.matricule || "").trim().toLowerCase() === eleveForm.matricule.trim().toLowerCase())) {
      window.alert(`Impossible d'enregistrer : le matricule "${eleveForm.matricule}" est déjà utilisé par un autre élève. Chaque élève doit avoir un matricule unique.`);
      return;
    }
    if (eleveForm.id) {
      const ancien = students.find(s => s.id === eleveForm.id);
      const changeDeNiveau = ancien && niveauDe(ancien.classeId) !== niveauDe(eleveForm.classeId);
      if (changeDeNiveau) {
        // Les notes sont reportées sur les matières de MÊME NOM du nouveau niveau (et les périodes existantes) ; seules les autres sont supprimées, après confirmation.
        const nAnc = niveauDe(ancien.classeId), nNouv = niveauDe(eleveForm.classeId);
        const norm = (t) => String(t || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const corr = {};
        (matieresConfig[nAnc] || []).forEach(mo => { const mn = (matieresConfig[nNouv] || []).find(m => norm(m.nom) === norm(mo.nom)); if (mn) corr[mo.id] = mn.id; });
        const perNouv = configNiveau(nNouv).periodes;
        const notesEleve = notes.filter(n => n.studentId === eleveForm.id);
        const gardees = notesEleve.filter(n => corr[n.matiereId] && perNouv.includes(n.trimestre)).length;
        const perdues = notesEleve.length - gardees;
        let msg = `Ce changement fait passer l'élève d'un niveau à un autre (${nAnc} → ${nNouv}).\n\n`;
        if (!notesEleve.length) msg += "Il n'a aucune note enregistrée.";
        else if (!perdues) msg += `Ses ${gardees} note(s) seront reportées sur les matières du même nom du nouveau niveau.`;
        else msg += `${gardees} note(s) seront reportées sur les matières du même nom.\n${perdues} note(s) n'ont pas de matière ou de période équivalente dans le nouveau niveau et seront SUPPRIMÉES.\n\nPour les conserver, annulez, configurez d'abord les mêmes matières et périodes dans le nouveau niveau (bouton « Copier cette configuration vers d'autres niveaux » dans Classes), puis recommencez.`;
        if (!window.confirm(msg + "\n\nContinuer ?")) return;
        setNotes(prev => prev.flatMap(n => n.studentId !== eleveForm.id ? [n] : (corr[n.matiereId] && perNouv.includes(n.trimestre) ? [{ ...n, matiereId: corr[n.matiereId] }] : [])));
        setConduites(prev => prev.filter(c => c.studentId !== eleveForm.id || perNouv.includes(c.trimestre)));
      }
      const montantDe = (x) => estBoursier(x) ? fmt(x.montantPersonnalise) : "tarif normal";
      if (ancien && montantDe(ancien) !== montantDe(eleveForm)) noter(`Montant annuel changé : ${montantDe(ancien)} → ${montantDe(eleveForm)} — ${eleveForm.prenoms} ${eleveForm.nom}`);
      setStudents(prev => prev.map(s => s.id === eleveForm.id ? eleveForm : s));
    } else {
      setStudents(prev => [...prev, { ...eleveForm, id: uid("e") }]);
    }
    setEleveForm(null);
  };
  const envoyerCorbeille = (type, data, label) => { noter(`Suppression — ${label}`); setCorbeille(prev => [...prev, { id: uid("cb"), type, data, label, dateSuppression: today, anneeScolaire: config.anneeScolaire }]); };
  const restaurerDepuisCorbeille = (cbId) => {
    const item = corbeille.find(c => c.id === cbId);
    if (!item) return;
    // Élément supprimé pendant une autre année scolaire : ses notes, paiements, dépenses… retournent dans CETTE année-là (archivée), pas dans l'année en cours.
    const an = item.anneeScolaire && item.anneeScolaire !== config.anneeScolaire ? item.anneeScolaire : null;
    const versArchive = !!(an && archives[an]);
    const parAnnee = ["eleve", "staff", "paiement", "depense", "materiel", "budget", "orphelins", "matiere"].includes(item.type);
    if (an && parAnnee && !window.confirm(versArchive
      ? `Cet élément a été supprimé pendant l'année ${an}. Ses notes, paiements et montants seront remis dans l'année ${an} (visible en revenant sur cette année dans Classes → Année scolaire), pas dans ${config.anneeScolaire}.\n\nContinuer ?`
      : `Attention : cet élément a été supprimé pendant l'année ${an}, qui n'est plus archivée. Il sera remis dans l'année en cours (${config.anneeScolaire}). Continuer ?`)) return;
    const poseurs = { notes: setNotes, paiements: setPaiements, conduites: setConduites, paieHist: setPaieHist, depenses: setDepenses, materiels: setMateriels, budgets: setBudgets };
    const remettre = (ajouts, plus) => {
      const sansDoublon = (l, a) => { const ids = new Set((l || []).map(x => x.id)); return [...(l || []), ...a.filter(x => !ids.has(x.id))]; };
      if (versArchive) setArchives(prev => { const ar = { ...prev[an] }; Object.entries(ajouts).forEach(([k, a]) => { if (a.length) ar[k] = sansDoublon(ar[k], a); }); return { ...prev, [an]: plus ? plus(ar) : ar }; });
      else Object.entries(ajouts).forEach(([k, a]) => { if (a.length) poseurs[k](prev => sansDoublon(prev, a)); });
    };
    if (item.type === "eleve") {
      const el = item.data.student, mat = (el.matricule || "").trim().toLowerCase();
      if (students.some(x => x.id === el.id)) { window.alert("Cet élève est déjà présent dans la liste."); return; }
      if (mat && students.some(x => (x.matricule || "").trim().toLowerCase() === mat)) window.alert(`Attention : le matricule "${el.matricule}" est déjà utilisé par un autre élève. Corrigez-le dans le menu Élèves après la restauration.`);
      const classeExiste = classes.some(c => c.id === el.classeId);
      if (!classeExiste) window.alert("Attention : la classe de cet élève n'existe plus (elle a été supprimée entre-temps). L'élève sera restauré sans classe — pensez à lui en réattribuer une dans le menu Élèves.");
      setStudents(prev => [...prev, { ...el, classeId: classeExiste ? el.classeId : null }]);
      const trancheIds = new Set(((versArchive && archives[an].tranchesEcole) || tranchesEcole).map(t => t.id));
      const paiementsValides = item.data.paiements.map(p => trancheIds.has(p.trancheId) ? p : { ...p, trancheId: null });
      if (paiementsValides.some(p => p.trancheId === null)) window.alert("Attention : au moins une tranche de paiement liée à cet élève n'existe plus — vérifiez ses paiements après restauration.");
      remettre({ paiements: paiementsValides, notes: item.data.notes || [], conduites: item.data.conduites || [] }, ar => ({ ...ar, studentClasses: { ...(ar.studentClasses || {}), [el.id]: el.classeId }, studentStatuts: { ...(ar.studentStatuts || {}), [el.id]: el.statut || "Nouveau" } }));
    } else if (item.type === "orphelins") {
      // Données dont l'élève (ou l'employé) avait disparu : on remet celles dont la personne existe de nouveau, le reste demeure ici.
      const ids = new Set(students.map(x => x.id)), idsS = new Set(staff.map(x => x.id)), d = item.data;
      const trier = (l, ens, champ) => [(l || []).filter(x => ens.has(x[champ])), (l || []).filter(x => !ens.has(x[champ]))];
      const [pOk, pNon] = trier(d.paiements, ids, "studentId"), [nOk, nNon] = trier(d.notes, ids, "studentId"), [cOk, cNon] = trier(d.conduites, ids, "studentId"), [hOk, hNon] = trier(d.paieHist, idsS, "staffId");
      const nb = pOk.length + nOk.length + cOk.length + hOk.length;
      if (!nb) { window.alert("Les personnes concernées ne sont pas dans la liste : ces données restent gardées ici. Restaurez d'abord l'élève (ou l'employé) depuis la Corbeille, puis revenez restaurer cette ligne."); return; }
      remettre({ paiements: pOk, notes: nOk, conduites: cOk, paieHist: hOk });
      const reste = pNon.length + nNon.length + cNon.length + hNon.length;
      if (reste) { setCorbeille(prev => prev.map(c => c.id === cbId ? { ...c, data: { paiements: pNon, notes: nNon, conduites: cNon, paieHist: hNon }, label: `Données sans élève ni personnel rattaché (${pNon.length} paiement(s), ${nNon.length} note(s), ${hNon.length} paie(s), ${cNon.length} conduite(s))` } : c)); window.alert(`${nb} donnée(s) remise(s) en place. ${reste} restent ici : leur élève n'est plus dans la liste.`); return; }
    } else if (item.type === "matiere") {
      const { niveau, matiere, rang = 999 } = item.data; const config0 = (versArchive ? archives[an].matieresConfig : matieresConfig) || {}; const liste = config0[niveau] || [];
      const jumelle = liste.find(m => m.id !== matiere.id && sansAccent(m.nom) === sansAccent(matiere.nom));
      if (versArchive && jumelle) { window.alert(`La matière « ${matiere.nom} » existe déjà en ${an}.`); return; }
      if (jumelle) {
        // Matière recréée entre-temps sous le même nom : on y remet les anciennes notes, sans toucher à celles déjà saisies.
        if (!window.confirm(`La matière « ${matiere.nom} » a déjà été recréée pour ${niveau}.\n\nRemettre les anciennes notes dans cette matière ? Les notes déjà saisies depuis ne seront pas remplacées.`)) return;
        const duNiveau = new Set(students.filter(x => niveauDe(x.classeId) === niveau).map(x => x.id));
        setNotes(prev => {
          const cle = (n) => `${n.studentId}|${n.trimestre}`; const prises = new Set(prev.filter(n => n.matiereId === jumelle.id && n.note != null).map(cle));
          const aRemettre = prev.filter(n => n.matiereId === matiere.id && n.note != null && duNiveau.has(n.studentId) && !prises.has(cle(n))); const ids = new Set(aRemettre.map(n => n.id)), cles = new Set(aRemettre.map(cle));
          return prev.filter(n => !(n.matiereId === jumelle.id && n.note == null && cles.has(cle(n)))).map(n => ids.has(n.id) ? { ...n, matiereId: jumelle.id } : n);
        });
      } else {
        const remise = (c) => ({ ...c, [niveau]: (c[niveau] || []).some(m => m.id === matiere.id) ? c[niveau] : [...(c[niveau] || []).slice(0, rang), matiere, ...(c[niveau] || []).slice(rang)] }); // à sa place d'origine
        if (versArchive) setArchives(prev => ({ ...prev, [an]: { ...prev[an], matieresConfig: remise(prev[an].matieresConfig || {}) } })); else setMatieresConfig(remise);
      }
    } else if (item.type === "classe") {
      setClasses(prev => [...prev, item.data]);
    } else if (item.type === "staff") {
      setStaff(prev => [...prev, item.data.staffMember]);
      remettre({ paieHist: item.data.paieHist || [] });
    } else if (item.type === "paiement") {
      if (!students.some(x => x.id === item.data.studentId)) { window.alert("Impossible de restaurer : l'élève concerné par ce paiement n'existe plus. Restaurez d'abord l'élève."); return; }
      if (!tranchesEcole.some(t => t.id === item.data.trancheId)) window.alert("Attention : la tranche de paiement concernée n'existe plus — vérifiez ce paiement après restauration.");
      remettre({ paiements: [item.data] });
    } else if (item.type === "depense") {
      remettre({ depenses: [item.data] });
    } else if (item.type === "materiel") {
      remettre({ materiels: [item.data] });
    } else if (item.type === "budget") {
      remettre({ budgets: [item.data] });
    }
    noter(`Restauration depuis la Corbeille — ${item.label}`);
    setCorbeille(prev => prev.filter(c => c.id !== cbId));
  };
  const supprimerDefinitivementCorbeille = (cbId) => {
    if (!window.confirm("Supprimer définitivement ? Cette action est irréversible, même via la corbeille.")) return;
    noter(`Suppression définitive — ${corbeille.find(c => c.id === cbId)?.label || ""}`);
    setCorbeille(prev => prev.filter(c => c.id !== cbId));
  };

  const deleteEleve = (id) => {
    const student = students.find(s => s.id === id);
    if (!student) return;
    if (!window.confirm(`Supprimer ${student.prenoms} ${student.nom} (${classes.find(c => c.id === student.classeId)?.nom || "sans classe"}) ?\n\nSes notes et paiements partent avec lui dans la Corbeille, d'où tout peut être restauré.`)) return;
    envoyerCorbeille("eleve", {
      student,
      paiements: paiements.filter(p => p.studentId === id),
      notes: notes.filter(n => n.studentId === id),
      conduites: conduites.filter(c => c.studentId === id),
    }, `Élève : ${student.prenoms} ${student.nom}`);
    setStudents(prev => prev.filter(s => s.id !== id));
    setPaiements(prev => prev.filter(p => p.studentId !== id));
    setNotes(prev => prev.filter(n => n.studentId !== id));
    setConduites(prev => prev.filter(c => c.studentId !== id));
  };
  const importElevesCSV = async (file) => {
      const lignes = parseCSV(await lireTexteFichier(file));
      if (lignes.length < 2) { window.alert("Fichier vide ou illisible."); return; }
      const entetes = lignes[0].map(sansAccent);
      const idx = (nom) => entetes.indexOf(sansAccent(nom));
      const iPrenoms = idx("prénoms"), iNom = idx("nom"), iSexe = idx("sexe"), iNaissance = idx("naissance"),
        iMatricule = idx("matricule"), iClasse = idx("classe"), iStatut = idx("statut"), iParent = idx("parent"), iTel = idx("téléphone");

      if (iPrenoms < 0 || iNom < 0) { window.alert('Import impossible : le fichier doit contenir au moins les colonnes "Prénoms" et "Nom" sur la première ligne. Rien n\'a été ajouté.'); return; }
      const matriculesPris = new Set(students.map(s => (s.matricule || "").trim().toLowerCase()).filter(Boolean));
      const nouveaux = []; const classesIntrouvables = new Set(); const dejaExistants = [];
      for (let i = 1; i < lignes.length; i++) {
        const l = lignes[i];
        if (!l.some(v => v && v.trim())) continue;
        const nomClasse = iClasse >= 0 ? (l[iClasse] || "").trim() : "";
        if (!(l[iPrenoms] || "").trim() && !(l[iNom] || "").trim()) continue;
        const classe = classes.find(c => sansAccent(c.nom) === sansAccent(nomClasse));
        if (nomClasse && !classe) classesIntrouvables.add(nomClasse);
        const matriculeLigne = iMatricule >= 0 ? (l[iMatricule] || "").trim() : "";
        if (matriculeLigne && matriculesPris.has(matriculeLigne.toLowerCase())) {
          dejaExistants.push(matriculeLigne);
          continue;
        }
        if (matriculeLigne) matriculesPris.add(matriculeLigne.toLowerCase());
        nouveaux.push({
          id: uid("e"),
          prenoms: iPrenoms >= 0 ? (l[iPrenoms] || "").trim() : "",
          nom: iNom >= 0 ? (l[iNom] || "").trim() : "",
          sexe: iSexe >= 0 && (l[iSexe] || "").trim().toUpperCase() === "M" ? "M" : "F",
          naissance: iNaissance >= 0 ? (l[iNaissance] || "").trim() : "",
          lieuNaissance: "",
          statut: iStatut >= 0 && (l[iStatut] || "").trim() ? l[iStatut].trim() : "Nouveau",
          matricule: matriculeLigne,
          classeId: classe ? classe.id : (classes[0]?.id || ""),
          parent: iParent >= 0 ? (l[iParent] || "").trim() : "",
          telephone: iTel >= 0 ? (l[iTel] || "").trim() : "",
          photo: null,
        });
      }
      if (!nouveaux.length && !dejaExistants.length) { window.alert("Aucun élève trouvé dans ce fichier."); return; }
      if (!nouveaux.length) { window.alert(`Rien à importer : tous les élèves de ce fichier existent déjà (${dejaExistants.length} ignoré(s), même matricule).`); return; }
      let msg = `${nouveaux.length} élève(s) prêt(s) à être importé(s).`;
      if (dejaExistants.length) msg += `\n\nIgnorés (déjà présents avec le même matricule, pour éviter un doublon) : ${dejaExistants.join(", ")}`;
      if (classesIntrouvables.size) msg += `\n\nAttention : ces classes n'existent pas exactement sous ce nom, les élèves concernés seront mis dans "${classes[0]?.nom}" par défaut (à corriger ensuite) : ${[...classesIntrouvables].join(", ")}`;
      if (!window.confirm(msg + "\n\nContinuer l'import ?")) return;
      setStudents(prev => [...prev, ...nouveaux]);
      window.alert(`${nouveaux.length} élève(s) importé(s) avec succès.`);
  };
  const importRegistreCSV = async (file) => {
      const lignes = parseCSV(await lireTexteFichier(file));
      if (lignes.length < 2) { window.alert("Fichier vide ou illisible."); return; }
      const entetes = lignes[0].map(sansAccent);
      const iMatricule = entetes.indexOf("matricule");
      const iPaye = entetes.indexOf("montant total paye");
      if (iMatricule === -1 || iPaye === -1) { window.alert('Le fichier doit contenir au moins les colonnes "Matricule" et "Montant total payé".'); return; }

      const aCreer = []; const introuvables = []; const dejaExistants = [];
      for (let i = 1; i < lignes.length; i++) {
        const l = lignes[i];
        if (!l.some(v => v && v.trim())) continue;
        const matricule = (l[iMatricule] || "").trim();
        const montant = Number((l[iPaye] || "0").replace(/[^\d.-]/g, "")) || 0;
        const eleve = students.find(s => matricule && (s.matricule || "").trim().toLowerCase() === matricule.toLowerCase());
        if (!eleve) { if (matricule) introuvables.push(matricule); continue; }
        if (studentPaid(eleve.id) > 0) { dejaExistants.push(`${eleve.prenoms} ${eleve.nom}`); continue; }
        if (montant > 0) aCreer.push({ id: uid("p"), studentId: eleve.id, trancheId: tranchesEcole[0]?.id || "", montant, date: today, mode: "Import (restauration)" });
      }

      let msg = `${aCreer.length} élève(s) vont recevoir un paiement de restauration correspondant au montant total importé.`;
      if (dejaExistants.length) msg += `\n\nIgnorés (ont déjà des paiements enregistrés, pour éviter un doublon) : ${dejaExistants.join(", ")}`;
      if (introuvables.length) msg += `\n\nMatricules introuvables : ${introuvables.join(", ")}`;
      if (!aCreer.length) { window.alert(msg || "Rien à importer."); return; }
      if (!window.confirm(msg + "\n\nContinuer l'import ?")) return;
      setPaiements(prev => [...prev, ...aCreer]);
      window.alert(`${aCreer.length} paiement(s) de restauration importé(s) avec succès.`);
  };
  const handlePhoto = (file) => {
    lireImage(file, 360).then(photo => setEleveForm(f => f && ({ ...f, photo }))).catch(() => window.alert("Cette photo est illisible. Essayez une image JPG ou PNG."));
  };
  const addClasse = () => {
    if (!nouvelleClasseNiveau.trim()) return;
    const nom = nouvelleClasseLibelle.trim() ? `${nouvelleClasseNiveau.trim()} ${nouvelleClasseLibelle.trim()}` : nouvelleClasseNiveau.trim();
    setClasses(prev => [...prev, { id: uid("cl"), nom, niveau: nouvelleClasseNiveau.trim() }]);
    setNouvelleClasseLibelle("");
  };
  // Change le niveau d'une classe SANS perdre la configuration : matières (mêmes identifiants, donc notes conservées), barème, périodes et frais
  // sont copiés vers le nouveau niveau s'il n'en a pas encore. L'ancien niveau n'est pas modifié.
  const changerNiveauClasse = (id, nouveau) => {
    const c = classes.find(x => x.id === id); if (!c) return;
    const ancien = c.niveau || c.nom;
    if (!nouveau || nouveau === ancien) return;
    setClasses(prev => prev.map(x => x.id === id ? { ...x, niveau: nouveau } : x));
    setMatieresConfig(prev => (prev[ancien] && prev[ancien].length && !(prev[nouveau] && prev[nouveau].length)) ? { ...prev, [nouveau]: prev[ancien] } : prev);
    setConfigNiveaux(prev => (prev[ancien] && !prev[nouveau]) ? { ...prev, [nouveau]: prev[ancien] } : prev);
  };
  // Sépare les classes de lycée en filières (11ème → 11ème SM / 11ème SE, 12ème → 12ème SM / 12ème SE, Terminale → TSM / TSE)
  // en conservant matières, notes, barème, périodes et frais. Rien n'est supprimé.
  const separerFilieres = () => {
    const detecter = (nom) => /(?:^|[^a-z])T?S\.?M(?![a-z])|sciences?\s*math/i.test(nom) ? "SM" : /(?:^|[^a-z])T?S\.?E(?![a-z])|sciences?\s*exp/i.test(nom) ? "SE" : /(?:^|[^a-z])T?S\.?S(?![a-z])|sciences?\s*soc/i.test(nom) ? "SS" : "";
    const plan = [];
    classes.forEach(c => {
      const ancien = c.niveau || c.nom; const a = analyserNiveau(ancien);
      if (!a || a.rang < 13 || a.filiere) return;
      const f = detecter(c.nom); if (!f) return;
      plan.push({ id: c.id, nom: c.nom, ancien, nouveau: a.rang === 13 ? `11ème ${f}` : a.rang === 14 ? `12ème ${f}` : `T${f}`, nb: students.filter(st => st.classeId === c.id).length });
    });
    if (!plan.length) { window.alert("Aucune classe de lycée à séparer : soit les filières sont déjà séparées, soit le nom des classes ne contient pas SM / SE / SS."); return; }
    if (!window.confirm(`Séparer les filières du lycée :\n\n${plan.map(p => `• ${p.nom} (${p.nb} élève(s)) : niveau « ${p.ancien} » → « ${p.nouveau} »`).join("\n")}\n\nLes matières, notes, barème, périodes et frais sont conservés et copiés vers chaque filière. Rien n'est supprimé.\n\nContinuer ?`)) return;
    const copierListes = (obj) => { const r = { ...obj }; plan.forEach(p => { if (obj[p.ancien] && obj[p.ancien].length && !(obj[p.nouveau] && obj[p.nouveau].length)) r[p.nouveau] = obj[p.ancien]; }); return r; };
    const copierConfigs = (obj) => { const r = { ...obj }; plan.forEach(p => { if (obj[p.ancien] && !obj[p.nouveau]) r[p.nouveau] = obj[p.ancien]; }); return r; };
    setClasses(prev => prev.map(c => { const p = plan.find(x => x.id === c.id); return p ? { ...c, niveau: p.nouveau } : c; }));
    setMatieresConfig(prev => copierListes(prev));
    setConfigNiveaux(prev => copierConfigs(prev));
    // Les années déjà archivées gardent leurs réglages sous le nouveau nom de niveau aussi.
    setArchives(prev => Object.fromEntries(Object.entries(prev || {}).map(([an, ar]) => [an, { ...ar, matieresConfig: ar && ar.matieresConfig ? copierListes(ar.matieresConfig) : ar && ar.matieresConfig, configNiveaux: ar && ar.configNiveaux ? copierConfigs(ar.configNiveaux) : ar && ar.configNiveaux }])));
    window.alert("Filières séparées. Ouvrez « Configuration pédagogique et financière par niveau » : chaque filière apparaît maintenant séparément.");
  };
  const configurerNiveauxStandards = () => {
    const niveauxExistants = new Set(classes.map(c => c.niveau || c.nom));
    const manquants = NIVEAUX_STANDARDS.filter(n => !niveauxExistants.has(n));
    if (!manquants.length) { window.alert("Tous les niveaux standards existent déjà."); return; }
    if (!window.confirm(`Créer les ${manquants.length} niveau(x) manquant(s) : ${manquants.join(", ")} ?\n\nLes niveaux déjà présents ne sont pas touchés.`)) return;
    setClasses(prev => [
      ...prev,
      ...manquants.map(n => ({ id: uid("cl"), nom: n, niveau: n })),
    ]);
  };
  const renameClasse = (id, nom) => setClasses(prev => prev.map(c => c.id === id ? { ...c, nom } : c));
  const setFraisNiveau = (niveau, montant) => setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), fraisAnnuel: montant } }));
  const setBaremeNiveau = (niveau, bareme) => setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), bareme } }));
  const addPeriodeNiveau = (niveau, nom) => {
    if (!nom.trim()) return;
    if (configNiveau(niveau).periodes.some(p => sansAccent(p) === sansAccent(nom))) { window.alert(`La période « ${nom.trim()} » existe déjà.`); return; }
    setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), periodes: [...configNiveau(niveau).periodes, nom.trim()] } }));
  };
  const renamePeriodeNiveau = (niveau, index, val) => {
    const ancien = configNiveau(niveau).periodes[index];
    if (!val) { window.alert("Le nom de la période ne peut pas être vide. Pour l'enlever, utilisez la corbeille à côté."); return false; }
    if (configNiveau(niveau).periodes.some((p, i) => i !== index && sansAccent(p) === sansAccent(val))) { window.alert(`La période « ${val} » existe déjà : deux périodes ne peuvent pas avoir le même nom (leurs notes seraient mélangées).`); return false; }
    setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), periodes: configNiveau(niveau).periodes.map((p, i) => i === index ? val : p) } }));
    if (ancien !== val) {
      const idsEleves = new Set(students.filter(s => niveauDe(s.classeId) === niveau).map(s => s.id));
      setNotes(prev => prev.map(n => (idsEleves.has(n.studentId) && n.trimestre === ancien) ? { ...n, trimestre: val } : n));
      setConduites(prev => prev.map(cd => (idsEleves.has(cd.studentId) && cd.trimestre === ancien) ? { ...cd, trimestre: val } : cd));
    }
  };
  const deletePeriodeNiveau = (niveau, index) => {
    const nom = configNiveau(niveau).periodes[index];
    const idsEleves = new Set(students.filter(s => niveauDe(s.classeId) === niveau).map(s => s.id));
    const aDesNotes = nom && notes.some(n => idsEleves.has(n.studentId) && n.trimestre === nom);
    if (aDesNotes && !window.confirm(`Des notes existent déjà pour "${nom}". Les supprimer de la liste des périodes les rendra inaccessibles (elles ne seront pas effacées, mais invisibles tant que "${nom}" n'est pas recréée à l'identique). Continuer ?`)) return;
    setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), periodes: configNiveau(niveau).periodes.filter((_, i) => i !== index) } }));
  };
  const appliquerChangementAnnee = () => {
    const nouvelle = anneeEnAttente;
    if (!nouvelle || nouvelle === config.anneeScolaire) { setAnneeEnAttente(null); return; }
    const anneeQuittee = config.anneeScolaire;
    let archiveExistante = archives[nouvelle];
    const versAvant = nouvelle > anneeQuittee;
    // Année ouverte trop tôt puis quittée (vide) : on propose de refaire le passage de classe avec les moyennes d'aujourd'hui.
    const nonVide = (l) => (l || []).length > 0;
    if (archiveExistante && versAvant && !(archiveExistante.notes || []).some(n => n.note != null) && ![archiveExistante.paiements, archiveExistante.depenses, archiveExistante.paieHist, archiveExistante.conduites].some(nonVide)
      && window.confirm(`L'année ${nouvelle} a déjà été ouverte, mais elle est encore vide (aucune note, aucun paiement).\n\nOK : refaire le passage en classe supérieure avec les moyennes actuelles de ${anneeQuittee}.\nAnnuler : reprendre les classes telles qu'elles étaient en ${nouvelle}.`)) archiveExistante = undefined;
    const donneesCibles = archiveExistante || { notes: [], paiements: [], paieHist: [], depenses: [], materiels: (archives[nouvelle] || {}).materiels || [], conduites: [], budgets: [], studentClasses: null, configNiveaux: null, matieresConfig: null, tranchesEcole: null };

    if (archiveExistante && !archiveExistante.studentClasses) {
      if (!window.confirm(`Attention : les données de ${nouvelle} ont été archivées avant une correction technique importante. La classe de chaque élève, ainsi que les frais/barème/matières de cette année, pourraient ne pas être restaurés fidèlement — vérifiez-les manuellement après le changement si besoin.\n\nContinuer quand même ?`)) return;
    }

    // Étape 1 : mémoriser la classe de chaque élève, ET les réglages (frais, barème, matières, tranches) tels qu'ils étaient durant l'année qu'on quitte
    const studentClassesQuittee = {};
    const studentStatutsQuittee = {};
    students.forEach(s => { studentClassesQuittee[s.id] = s.classeId; studentStatutsQuittee[s.id] = s.statut || "Nouveau"; });
    setArchives(prev => ({ ...prev, [anneeQuittee]: { notes, paiements, paieHist, depenses, materiels, conduites, budgets, studentClasses: studentClassesQuittee, studentStatuts: studentStatutsQuittee, configNiveaux, matieresConfig, tranchesEcole } }));

    if (donneesCibles.studentClasses) {
      // On a déjà visité cette année auparavant : on restaure exactement la classe de chacun telle qu'elle était, sans recalculer.
      setStudents(prev => prev.map(s => {
        const restaure = donneesCibles.studentClasses[s.id] ? { ...s, classeId: donneesCibles.studentClasses[s.id] } : s;
        // Statut (Nouveau/Ancien) tel qu'il était durant cette année, si on l'avait mémorisé ; sinon on ne touche à rien.
        return donneesCibles.studentStatuts && donneesCibles.studentStatuts[s.id] ? { ...restaure, statut: donneesCibles.studentStatuts[s.id] } : restaure;
      }));
    } else if (versAvant) {
      // Première fois qu'on atteint cette année : on calcule le passage en classe supérieure selon la moyenne annuelle.
      // La filière du lycée est conservée (11ème SM → 12ème SM → TSM ; 11ème SE → 12ème SE → TSE).
      const niveauxOrdonnes = [];
      classes.forEach(c => { const niv = c.niveau || c.nom; if (!niveauxOrdonnes.includes(niv)) niveauxOrdonnes.push(niv); });
      const decisions = {}; let aOrienter = 0;
      students.forEach(s => {
        const cl = classes.find(c => c.id === s.classeId);
        if (!cl) return;
        const niveauActuel = cl.niveau || cl.nom;
        const moy = moyenneEleve(s.id, s.classeId, "ANNUEL");
        const admis = moy != null && (moy / (configNiveau(niveauActuel).bareme || 20) * 20) >= 10;
        if (!admis) return;
        const cible = niveauSuivantDe(niveauActuel, niveauxOrdonnes);
        if (cible === ORIENTATION) { aOrienter++; return; }
        if (!cible) return;
        const classeSuivante = classes.find(c => (c.niveau || c.nom) === cible);
        if (classeSuivante) decisions[s.id] = classeSuivante.id;
      });
      setStudents(prev => prev.map(s => decisions[s.id] ? { ...s, classeId: decisions[s.id] } : s));
      if (aOrienter > 0) window.setTimeout(() => window.alert(`${aOrienter} élève(s) admis n'ont pas pu être placés automatiquement : le choix de la filière est nécessaire (ex : 10ème → 11ème SM ou 11ème SE) ou la classe suivante de leur filière n'existe pas.\n\nIls restent dans leur classe actuelle. Changez leur classe dans le menu Élèves.`), 300);
      // Nouvelle année scolaire : tous les élèves déjà inscrits deviennent "Ancien" (seules les inscriptions à venir seront "Nouveau").
      setStudents(prev => prev.map(s => s.statut === "Ancien" ? s : { ...s, statut: "Ancien" }));
    }

    setNotes(donneesCibles.notes || []);
    setPaiements(donneesCibles.paiements || []);
    setPaieHist(donneesCibles.paieHist || []);
    setDepenses(donneesCibles.depenses || []);
    setMateriels(donneesCibles.materiels || []);
    // (Les archives faites avant décembre 2026 ne contiennent ni conduites ni budgets : dans ce cas on laisse ceux affichés.)
    if (donneesCibles.conduites) setConduites(donneesCibles.conduites);
    if (donneesCibles.budgets) setBudgets(donneesCibles.budgets);
    // Étape 2 : réglages (frais, barème, matières, tranches) — restaurés si l'année a déjà été visitée, sinon on garde ceux en cours comme point de départ de la nouvelle année.
    if (donneesCibles.configNiveaux) setConfigNiveaux(donneesCibles.configNiveaux);
    if (donneesCibles.matieresConfig) setMatieresConfig(donneesCibles.matieresConfig);
    if (donneesCibles.tranchesEcole) setTranchesEcole(donneesCibles.tranchesEcole);
    noter(`Changement d'année scolaire : ${anneeQuittee} → ${nouvelle}`);
    setConfig(prev => ({ ...prev, anneeScolaire: nouvelle }));
    setAnneeEnAttente(null);
  };
  const deleteClasse = (id) => {
    const n = students.filter(s => s.classeId === id).length;
    if (n > 0) { window.alert(`Impossible de supprimer cette classe : ${n} élève(s) y sont encore inscrit(s). Déplacez-les d'abord vers une autre classe.`); return; }
    const classe = classes.find(c => c.id === id);
    const anciennes = Object.entries(archives).filter(([, a]) => a && a.studentClasses && Object.values(a.studentClasses).includes(id)).map(([an]) => an);
    if (!window.confirm(`Supprimer la classe « ${classe?.nom} » ?${anciennes.length ? `\n\nAttention : des élèves y étaient inscrits en ${anciennes.join(", ")}. En revenant sur ces années, ils apparaîtraient sans classe.` : ""}\n\nElle pourra être restaurée depuis la Corbeille.`)) return;
    if (classe) envoyerCorbeille("classe", classe, `Classe : ${classe.nom}`);
    setClasses(prev => prev.filter(c => c.id !== id));
    if (classeSelectionnee === id) setClasseSelectionnee(null);
    if (listeClasseId === id) setListeClasseId(classes.find(c => c.id !== id)?.id || "");
  };

  /* ---------- Actions Bulletin ---------- */
  // Copie la configuration d'un niveau vers d'autres niveaux, SANS jamais effacer de matière ni de note existante.
  const copierConfigNiveau = () => {
    const source = niveauConfigOuvert;
    const cibles = copieCibles.filter(n => n !== source);
    const o = copieOptions;
    if (!source || !cibles.length) { window.alert("Cochez au moins un niveau de destination."); return; }
    if (!o.matieres && !o.bareme && !o.periodes && !o.frais) { window.alert("Cochez au moins un élément à copier."); return; }
    const cfgSource = configNiveau(source);
    const matSource = matieresConfig[source] || [];
    const norm = (t) => String(t || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const aDesNotes = (niveau) => {
      const ids = new Set(students.filter(st => niveauDe(st.classeId) === niveau).map(st => st.id));
      return notes.some(n => ids.has(n.studentId)) || conduites.some(cd => ids.has(cd.studentId));
    };
    const lignes = [];
    cibles.forEach(n => {
      const l = [];
      if (o.matieres) l.push("matières et coefficients (ajout/mise à jour, rien n'est supprimé)");
      if (o.frais) l.push(`frais annuel ${fmt(cfgSource.fraisAnnuel)}`);
      if (o.bareme) l.push(aDesNotes(n) ? "barème (IGNORÉ : des notes existent)" : `barème ${cfgSource.bareme}`);
      if (o.periodes) l.push(aDesNotes(n) ? "périodes (IGNORÉ : des notes existent)" : `périodes (${cfgSource.periodes.join(", ")})`);
      lignes.push(`• ${n} : ${l.join(" ; ")}`);
    });
    if (!window.confirm(`Copier la configuration de « ${source} » vers :\n\n${lignes.join("\n")}\n\nContinuer ?`)) return;
    if (o.matieres) {
      setMatieresConfig(prev => {
        const suite = { ...prev };
        cibles.forEach(n => {
          let liste = [...(suite[n] || [])];
          matSource.forEach(ms => {
            const i = liste.findIndex(m => norm(m.nom) === norm(ms.nom));
            if (i >= 0) liste[i] = { ...liste[i], coef: ms.coef };
            else liste.push({ id: uid("mt"), nom: ms.nom, coef: ms.coef });
          });
          suite[n] = liste;
        });
        return suite;
      });
    }
    if (o.frais || o.bareme || o.periodes) {
      setConfigNiveaux(prev => {
        const suite = { ...prev };
        cibles.forEach(n => {
          const base = prev[n] || { fraisAnnuel: 0, bareme: 20, periodes: ["Trimestre 1", "Trimestre 2", "Trimestre 3"] };
          const modif = {};
          if (o.frais) modif.fraisAnnuel = cfgSource.fraisAnnuel;
          if (o.bareme && !aDesNotes(n)) modif.bareme = cfgSource.bareme;
          if (o.periodes && !aDesNotes(n)) modif.periodes = [...cfgSource.periodes];
          suite[n] = { ...base, ...modif };
        });
        return suite;
      });
    }
    window.alert(`Configuration copiée vers ${cibles.length} niveau(x). Vérifiez dans chaque niveau si besoin.`);
    setCopieCibles([]);
  };
  const saveMatiere = (niveau) => {
    if (!matiereForm.nom || !matiereForm.nom.trim() || !matiereForm.coef) return;
    if ((matieresConfig[niveau] || []).some(m => m.id !== matiereForm.id && sansAccent(m.nom) === sansAccent(matiereForm.nom))) { window.alert(`La matière « ${matiereForm.nom.trim()} » existe déjà pour ce niveau.`); return; }
    setMatieresConfig(prev => {
      const list = prev[niveau] || [];
      const updated = matiereForm.id ? list.map(m => m.id === matiereForm.id ? matiereForm : m) : [...list, { ...matiereForm, id: uid("mt") }];
      return { ...prev, [niveau]: updated };
    });
    setMatiereForm(null);
  };
  const deleteMatiere = (niveau, id) => {
    const idsEleves = new Set(students.filter(s => niveauDe(s.classeId) === niveau).map(s => s.id));
    const aDesNotes = notes.some(n => idsEleves.has(n.studentId) && n.matiereId === id);
    const matiere = (matieresConfig[niveau] || []).find(m => m.id === id); if (!matiere) return;
    if (!window.confirm(`Retirer la matière « ${matiere.nom} » du niveau ${niveau} ?\n\n${aDesNotes ? "Des notes existent déjà pour cette matière : elles ne sont pas effacées, mais ne compteront plus (saisie, bulletins, résultats). " : ""}Pour la retrouver${aDesNotes ? " avec ses notes" : ""}, restaurez-la depuis la Corbeille.`)) return;
    envoyerCorbeille("matiere", { niveau, matiere, rang: matieresConfig[niveau].indexOf(matiere) }, `Matière : ${matiere.nom} (${niveau})`);
    setMatieresConfig(prev => ({ ...prev, [niveau]: (prev[niveau] || []).filter(m => m.id !== id) }));
  };
  const setNote = (studentId, matiereId, trimestre, value, bareme = 20) => {
    setNotes(prev => {
      const existing = prev.find(n => n.studentId === studentId && n.matiereId === matiereId && n.trimestre === trimestre);
      let val = value === "" ? null : Number(value);
      if (val != null && val > bareme) val = bareme;
      if (val != null && val < 0) val = 0;
      if (existing) return prev.map(n => n === existing ? { ...n, note: val } : n);
      return [...prev, { id: uid("n"), studentId, matiereId, trimestre, note: val }];
    });
  };
  const getConduite = (studentId, trimestre) => conduites.find(c => c.studentId === studentId && c.trimestre === trimestre)?.texte || "";
  const demarrerEcouteVocaleNote = (matieresDisponibles, bareme) => {
    if (!eleveDictee || !periodeDictee) { window.alert("Sélectionnez d'abord l'élève et la période avant de dicter les notes."); return; }
    if (!matieresDisponibles.length) { window.alert("Aucune matière configurée pour cette classe."); return; }
    const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Reco) { window.alert("La reconnaissance vocale n'est pas disponible sur ce navigateur. Utilisez Google Chrome pour cette fonctionnalité."); return; }
    const reco = new Reco();
    reco.lang = "fr-FR";
    reco.interimResults = false;
    reco.onstart = () => setEcouteVocaleNote(true);
    reco.onend = () => setEcouteVocaleNote(false);
    reco.onerror = () => setEcouteVocaleNote(false);
    reco.onresult = (e) => {
      const texte = e.results[0][0].transcript;
      setTranscriptVocalNote(texte);
      const resultats = analyserNotesMultiplesVocal(texte, matieresDisponibles).map(r => ({
        ...r, note: r.note != null ? Math.min(r.note, bareme) : null,
      }));
      setNotesDicteesEnAttente(resultats);
    };
    reco.start();
  };
  const setConduiteTexte = (studentId, trimestre, texte) => {
    setConduites(prev => {
      const existing = prev.find(c => c.studentId === studentId && c.trimestre === trimestre);
      if (existing) return prev.map(c => c === existing ? { ...c, texte } : c);
      return [...prev, { id: uid("cd"), studentId, trimestre, texte }];
    });
  };
  const noteDe = (studentId, matiereId, trimestre) => {
    if (trimestre === "ANNUEL") {
      const vals = configNiveau(niveauDe(indexParId(students).get(studentId)?.classeId)).periodes.map(per => valeurNote(notes, studentId, matiereId, per)).filter(v => v != null);
      return vals.length ? moyenneMatiere(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    }
    return valeurNote(notes, studentId, matiereId, trimestre);
  };
  const rangMatiere = (matiereId, trimestre, studentId) => {
    const classeId = indexParId(students).get(studentId)?.classeId;
    const eleves = students.filter(s => s.classeId === classeId && eligiblePourListes(s));
    const valeurs = eleves.map(s => ({ id: s.id, v: noteDe(s.id, matiereId, trimestre) })).filter(x => x.v != null);
    const mine = valeurs.find(x => x.id === studentId)?.v;
    if (mine == null) return "—";
    const meilleurs = valeurs.filter(x => x.v > mine).length;
    const exaequo = valeurs.filter(x => x.v === mine).length > 1;
    const rang = meilleurs + 1;
    return `${rang}${rang === 1 ? "er" : "e"}${exaequo ? " exo" : ""}`;
  };
  const moyenneEleve = (studentId, classeId, trimestre) => {
    const mats = matieresConfig[niveauDe(classeId)] || [];
    let sc = 0, sp = 0;
    mats.forEach(m => {
      const n = noteDe(studentId, m.id, trimestre);
      if (n != null) { sc += Number(m.coef); sp += n * Number(m.coef); }
    });
    return sc ? moyenneJuste(sp / sc) : null;
  };
  const classementClasse = (classeId, trimestre) => {
    const eleves = students.filter(s => s.classeId === classeId && eligiblePourListes(s)); // seulement les élèves passés à la comptabilité
    return eleves.map(s => ({ student: s, moyenne: moyenneEleve(s.id, classeId, trimestre) })).sort(parMoyenne);
  };
  const rangGeneral = (studentId, classeId, trimestre) => {
    const classement = classementClasse(classeId, trimestre).filter(x => x.moyenne != null);
    const moy = classement.find(x => x.student.id === studentId)?.moyenne;
    if (moy == null) return "—";
    const meilleurs = classement.filter(x => x.moyenne > moy).length;
    const exaequo = classement.filter(x => x.moyenne === moy).length > 1;
    const rang = meilleurs + 1;
    return `${rang}${rang === 1 ? "er" : "e"}${exaequo ? " exo" : ""} / ${classement.length}`;
  };
  const appreciationGenerale = (moy, bareme = 20) => {
    if (moy == null) return "—";
    const r = moy / bareme * 20;
    return r >= 16 ? "Très Bien" : r >= 14 ? "Bien" : r >= 12 ? "Assez Bien" : r >= 10 ? "Passable" : "Insuffisant";
  };

  /* ---------- Actions Comptabilité / Finance ---------- */
  const addTrancheEcole = (nom) => {
    if (!nom.trim()) return;
    setTranchesEcole(prev => [...prev, { id: uid("tr"), nom: nom.trim(), limite: "" }]);
  };
  const renameTrancheEcole = (id, nom) => setTranchesEcole(prev => prev.map(t => t.id === id ? { ...t, nom } : t));
  const deleteTrancheEcole = (id) => {
    const aDesPaiements = paiements.some(p => p.trancheId === id);
    if (aDesPaiements && !window.confirm("Des paiements existent déjà pour cette tranche. La supprimer ne les efface pas, mais son nom n'apparaîtra plus. Continuer ?")) return;
    setTranchesEcole(prev => prev.filter(t => t.id !== id));
  };
  // Numéros de reçu définitifs : supprimer un paiement ne décale plus les numéros des reçus déjà remis aux parents.
  const figerNumeros = (l) => {
    if (l.every(p => p.numero)) return l;
    let max = l.reduce((m, p) => Math.max(m, p.numero || 0), 0);
    return max === 0 ? l.map((p, i) => ({ ...p, numero: i + 1 })) : l.map(p => p.numero ? p : { ...p, numero: ++max });
  };
  const enregistrerPaiement = () => {
    if (!paieForm.studentId || !paieForm.trancheId || !paieForm.montant) { window.alert("Choisissez l'élève, la tranche et le montant."); return; }
    if (!(Number(paieForm.montant) > 0)) { window.alert("Le montant doit être supérieur à zéro."); return; }
    const el = students.find(s => s.id === paieForm.studentId);
    const reste = studentReste(el);
    if (Number(paieForm.montant) > reste) {
      if (reste <= 0) {
        window.alert(`Cet élève a déjà réglé l'intégralité de ses frais${reste < 0 ? ` (et même ${fmt(-reste)} de plus, probablement suite à une baisse des frais)` : ""}. Aucun nouveau paiement n'est nécessaire.`);
      } else {
        window.alert(`Ce montant dépasse ce qui reste dû pour cet élève (${fmt(reste)} restant). Corrigez le montant avant d'enregistrer.`);
      }
      return;
    }
    const id = uid("p");
    setPaiements(prev => { const l = figerNumeros(prev); return [...l, { id, ...paieForm, montant: Number(paieForm.montant), date: today, numero: l.reduce((m, p) => Math.max(m, p.numero), 0) + 1 }]; });
    noter(`Paiement enregistré : ${fmt(paieForm.montant)} — ${el.prenoms} ${el.nom} (${el.matricule || "sans matricule"})`);
    setPaieForm({ studentId: "", trancheId: "", montant: "", mode: "Espèces" });
    setTranscriptVocalPaiement("");
    setRecuId(id);
  };
  const [paiementEnEdition, setPaiementEnEdition] = useState(null);
  // Garde des sélections valables : classe supprimée, période renommée ou classe en semestres (sinon l'écran affichait une classe ou une période vide).
  useEffect(() => {
    if (!dataLoaded || !classes.length) return;
    const ids = new Set(classes.map(c => c.id)), p = classes[0].id;
    [[saisieClasse, setSaisieClasse], [bulClasse, setBulClasse], [listeClasseId, setListeClasseId], [statSaisieClasse, setStatSaisieClasse], [resultatClasse, setResultatClasse], [suiviClasse, setSuiviClasse], [redevablesClasse, setRedevablesClasse], [rappelClasse, setRappelClasse]].forEach(([v, fixer]) => { if (!ids.has(v)) fixer(p); });
    const per = configNiveau(niveauDe(ids.has(bulClasse) ? bulClasse : p)).periodes;
    if (bulTrimestre !== "ANNUEL" && !per.includes(bulTrimestre)) setBulTrimestre(per[0] || "ANNUEL");
    if (statSaisiePeriode && !configNiveau(niveauDe(statSaisieClasse)).periodes.includes(statSaisiePeriode)) setStatSaisiePeriode("");
    if (resultatPeriode && resultatPeriode !== "ANNUEL" && !resultatAnnee && !configNiveau(niveauDe(resultatClasse)).periodes.includes(resultatPeriode)) setResultatPeriode("");
  }, [dataLoaded, classes, configNiveaux, bulClasse, bulTrimestre, statSaisieClasse, resultatClasse]);
  const demarrerEcouteVocalePaiement = () => {
    const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Reco) { window.alert("La reconnaissance vocale n'est pas disponible sur ce navigateur. Utilisez Google Chrome pour cette fonctionnalité."); return; }
    const reco = new Reco();
    reco.lang = "fr-FR";
    reco.interimResults = false;
    reco.onstart = () => setEcouteVocalePaiement(true);
    reco.onend = () => setEcouteVocalePaiement(false);
    reco.onerror = () => setEcouteVocalePaiement(false);
    reco.onresult = (e) => {
      const texte = e.results[0][0].transcript;
      setTranscriptVocalPaiement(texte);
      const { studentId, trancheId, montant, mode } = analyserPaiementVocal(texte, students, tranchesEcole);
      setPaieForm(prev => ({
        studentId: studentId || prev.studentId,
        trancheId: trancheId || prev.trancheId,
        montant: montant != null ? String(montant) : prev.montant,
        mode: mode || prev.mode,
      }));
      if (studentId) { const el = students.find(s => s.id === studentId); if (el) setPaieClasseFiltre(el.classeId); }
    };
    reco.start();
  };
  const modifierPaiement = (id, nouveauMontant) => {
    const p = paiements.find(x => x.id === id);
    if (!p) return;
    if (!(Number(nouveauMontant) > 0)) { window.alert("Le montant doit être supérieur à zéro. Pour annuler ce paiement, utilisez la corbeille à côté."); return; }
    const el = students.find(s => s.id === p.studentId);
    const resteHorsCePaiement = studentReste(el) + Number(p.montant);
    if (Number(nouveauMontant) > resteHorsCePaiement) {
      if (resteHorsCePaiement <= 0) {
        window.alert(`Même sans ce paiement, cet élève a déjà réglé l'intégralité de ses frais${resteHorsCePaiement < 0 ? ` (et même ${fmt(-resteHorsCePaiement)} de plus, probablement suite à une baisse des frais)` : ""}. Ce paiement ne peut donc pas être augmenté.`);
      } else {
        window.alert(`Ce montant dépasse ce qui resterait dû pour cet élève (${fmt(resteHorsCePaiement)} maximum). Corrigez avant d'enregistrer.`);
      }
      return;
    }
    if (Number(nouveauMontant) !== Number(p.montant)) noter(`Paiement modifié : ${fmt(p.montant)} → ${fmt(nouveauMontant)} — ${el ? `${el.prenoms} ${el.nom}` : "élève inconnu"}`);
    setPaiements(prev => prev.map(x => x.id === id ? { ...x, montant: Number(nouveauMontant) } : x));
    setPaiementEnEdition(null);
  };
  const supprimerPaiement = (id) => {
    if (!window.confirm("Supprimer ce paiement ? Il pourra être restauré depuis la corbeille si besoin.")) return;
    const paiement = paiements.find(p => p.id === id);
    if (paiement) {
      const elP = students.find(s => s.id === paiement.studentId);
      const dernier = paiements.filter(p => p.studentId === paiement.studentId).length === 1;
      if (elP && dernier && !estBoursier(elP) && !elP.excluStats && !window.confirm(`C'est le seul paiement de ${elP.prenoms} ${elP.nom}. Sans paiement (et sans être boursier), cet élève disparaîtra des listes (saisie de notes, bulletins, liste de classe, redevables). Ses notes ne sont pas effacées et réapparaîtront dès qu'un paiement sera enregistré ou le paiement restauré.\n\nContinuer la suppression ?`)) return;
    }
    if (paiement) { const el = students.find(s => s.id === paiement.studentId); envoyerCorbeille("paiement", figerNumeros(paiements).find(p => p.id === id), `Paiement de ${el ? `${el.prenoms} ${el.nom}` : "élève inconnu"} — ${fmt(paiement.montant, config.devise)}`); }
    setPaiements(prev => figerNumeros(prev).filter(p => p.id !== id));
    setRecuId(prev => prev === id ? null : prev);
  };
  const saveStaff = () => {
    if (!staffForm.nom || !staffForm.salaire) return;
    if (staffForm.id) setStaff(prev => prev.map(s => s.id === staffForm.id ? staffForm : s));
    else setStaff(prev => [...prev, { ...staffForm, id: uid("s") }]);
    setStaffForm(null);
  };
  const deleteStaff = (id) => {
    const staffMember = staff.find(s => s.id === id);
    if (!window.confirm(`Supprimer ${staffMember?.nom || "cet employé"} et ses paies ? Tout pourra être restauré depuis la Corbeille.`)) return;
    if (staffMember) envoyerCorbeille("staff", { staffMember, paieHist: paieHist.filter(p => p.staffId === id) }, `Personnel : ${staffMember.nom}`);
    setStaff(prev => prev.filter(s => s.id !== id));
    setPaieHist(prev => prev.filter(p => p.staffId !== id));
  };
  const dejaPayeMois = (staffId, moisLabel) => paieHist.some(p => p.staffId === staffId && p.mois === moisLabel);
  const payerMois = (s, moisLabel) => setPaieHist(prev => [...prev, { id: uid("ph"), staffId: s.id, mois: moisLabel, montant: s.salaire, date: today }]);
  const annulerPaieMois = (staffId, moisLabel) => { if (window.confirm("Annuler cette paie ? Elle redeviendra à payer.")) setPaieHist(prev => prev.filter(p => !(p.staffId === staffId && p.mois === moisLabel))); };
  const addDepense = () => {
    if (!depForm.categorie || !depForm.montant) return;
    if (depForm.id) {
      setDepenses(prev => prev.map(d => d.id === depForm.id ? { ...d, categorie: depForm.categorie, montant: Number(depForm.montant), description: depForm.description } : d));
    } else {
      setDepenses(prev => [...prev, { id: uid("d"), ...depForm, montant: Number(depForm.montant), date: today }]);
    }
    setDepForm({ categorie: "", montant: "", description: "" });
  };
  const deleteDepense = (id) => {
    const d = depenses.find(x => x.id === id);
    if (!window.confirm("Supprimer cette dépense ? Elle pourra être restaurée depuis la Corbeille.")) return;
    if (d) envoyerCorbeille("depense", d, `Dépense : ${d.categorie} — ${fmt(d.montant, config.devise)}`);
    setDepenses(prev => prev.filter(x => x.id !== id));
  };

  /* ---------- Budget (nouvel onglet, purement additif) ---------- */
  const [budgetForm, setBudgetForm] = useState({ date: today, type: "", montantPrevu: "" });
  const depensesPourType = (type) => depenses.filter(d => (d.categorie || "").trim().toLowerCase() === (type || "").trim().toLowerCase()).reduce((s, d) => s + Number(d.montant || 0), 0);
  const saveBudget = () => {
    if (!budgetForm.type || budgetForm.montantPrevu === "") return;
    if (budgetForm.id) setBudgets(prev => prev.map(b => b.id === budgetForm.id ? { ...budgetForm, montantPrevu: Number(budgetForm.montantPrevu) } : b));
    else setBudgets(prev => [...prev, { ...budgetForm, id: uid("bg"), montantPrevu: Number(budgetForm.montantPrevu) }]);
    setBudgetForm({ date: today, type: "", montantPrevu: "" });
  };
  const deleteBudget = (id) => {
    const b = budgets.find(x => x.id === id);
    if (!window.confirm("Supprimer cette ligne de budget ? (les dépenses déjà enregistrées ne sont pas affectées)")) return;
    if (b) envoyerCorbeille("budget", b, `Budget : ${b.type} — ${fmt(b.montantPrevu)}`);
    setBudgets(prev => prev.filter(x => x.id !== id));
  };

  /* ---------- Actions Matériels didactiques ---------- */
  const saveMateriel = () => {
    if (!materielForm.nom || !materielForm.quantite) return;
    if (materielForm.id) setMateriels(prev => prev.map(m => m.id === materielForm.id ? materielForm : m));
    else setMateriels(prev => [...prev, { dateEntree: today, ...materielForm, id: uid("mat") }]);
    setMaterielForm(null);
  };
  const deleteMateriel = (id) => {
    const m = materiels.find(x => x.id === id);
    if (!window.confirm(`Supprimer « ${m?.nom || "ce matériel"} » ? Il pourra être restauré depuis la Corbeille.`)) return;
    if (m) envoyerCorbeille("materiel", m, `Matériel : ${m.nom}`);
    setMateriels(prev => prev.filter(x => x.id !== id));
  };

  /* ---------- Logo de l'établissement ---------- */
  const handleLogo = (file) => {
    lireImage(file, 400, "image/png").then(logo => setConfig(prev => ({ ...prev, logo }))).catch(() => window.alert("Ce logo est illisible. Essayez une image JPG ou PNG."));
  };
  /* ---------- Mot de passe de la comptabilité ---------- */
  // Mot de passe oublié : dans Supabase (table app_state, ligne main, colonne data → config), ajouter "comptaPassword": "un-mot-provisoire" ; il redevient valable et sera à nouveau remplacé par une empreinte.
  const mdpComptaJuste = async (mdp) => {
    if (config.comptaPassword) return mdp === config.comptaPassword;
    const c = config.comptaSecret; if (!c || !chiffrementPossible()) return false;
    return (await empreinteMdp(mdp, c.sel, c.tours)).hache === c.hache;
  };
  const changerMdpCompta = async (mdp) => {
    const secret = chiffrementPossible() ? await empreinteMdp(mdp) : null;
    setConfig(prev => { const { comptaPassword, comptaSecret, ...reste } = prev; return secret ? { ...reste, comptaSecret: secret } : { ...reste, comptaPassword: mdp }; });
  };
  /* ---------- Mot de passe de connexion (compte unique de l'école) ---------- */
  const deconnecterAutres = async () => { const { error } = await supabase.auth.signOut({ scope: "others" }); return !error; };
  const changerMdpConnexion = async (nouveau, ancien) => {
    const mail = session && session.user && session.user.email;
    if (!mail || !ancien) return "Tapez d'abord le mot de passe actuel.";
    const reseau = (e) => /fetch|network|failed|timeout/i.test((e && e.message) || "");
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: mail, password: ancien });
    if (e1) return reseau(e1) ? "Pas de connexion internet. Rien n'a été changé." : "Le mot de passe actuel est incorrect.";
    const { error: e2 } = await supabase.auth.updateUser({ password: nouveau });
    if (e2) return reseau(e2) ? "Pas de connexion internet. Rien n'a été changé." : /different|same/i.test(e2.message || "") ? "Choisissez un mot de passe différent de l'actuel." : /weak|short|least|contain/i.test(e2.message || "") ? "Mot de passe trop simple : mélangez majuscules, minuscules, chiffres et signes." : `Refusé : ${e2.message}`;
    noter("Mot de passe de connexion changé");
    if (!(await deconnecterAutres())) window.alert("Le mot de passe est changé, mais les autres appareils n'ont pas pu être déconnectés. Utilisez le bouton « Déconnecter tous les autres appareils ».");
    return true;
  };
  /* ---------- Sauvegarde complète / restauration ---------- */
  const allegerPhotos = async () => {
    const lourdes = students.filter(x => x.photo && x.photo.length > 60000); const petites = {};
    for (const x of lourdes) { try { const p = await reduireImage(x.photo, 360); if (p.length < x.photo.length) petites[x.id] = p; } catch (e) {} }
    let logo = null; if (config.logo && config.logo.length > 150000) { try { const l = await reduireImage(config.logo, 400, "image/png"); if (l.length < config.logo.length) logo = l; } catch (e) {} }
    setStudents(prev => prev.map(x => petites[x.id] ? { ...x, photo: petites[x.id] } : x)); if (logo) setConfig(prev => ({ ...prev, logo }));
    window.alert(`${Object.keys(petites).length + (logo ? 1 : 0)} image(s) allégée(s).`);
  };
  const telechargerSauvegarde = (prefixe = "sauvegarde") => {
    const { comptaPassword, comptaSecret, ...cfg } = etatRef.current.config; const d = new Date();
    telecharger(`${prefixe}-carmel-${today}-${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}.json`, JSON.stringify({ application: "le-cahier", version: 1, date: d.toISOString(), donnees: { ...etatRef.current, config: cfg } }), "application/json");
    try { localStorage.setItem("cahier-derniere-sauvegarde", d.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })); } catch (e) {}
  };
  const restaurerSauvegarde = async (file) => {
    let o = null; try { o = JSON.parse(await file.text()); } catch (e) {}
    const d = o && o.application === "le-cahier" && o.donnees;
    if (!d || !["students", "classes", "notes", "paiements"].every(k => Array.isArray(d[k])) || !d.config) { window.alert("Ce fichier n'est pas une sauvegarde de l'application. Rien n'a été modifié."); return; }
    const resume = (e) => `${e.students.length} élèves, ${e.notes.length} notes, ${e.paiements.length} paiements (année ${e.config.anneeScolaire})`;
    const rep = window.prompt(`Remplacer TOUTES les données actuelles par la sauvegarde du ${o.date ? new Date(o.date).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "?"} ?\n\nActuellement : ${resume(etatRef.current)}\nSauvegarde : ${resume(d)}\n\nUne copie de l'état actuel sera d'abord téléchargée.\nPour confirmer, tapez RESTAURER`);
    if (!rep || rep.trim().toUpperCase() !== "RESTAURER") return;
    telechargerSauvegarde("avant-restauration");
    CLES_DONNEES.forEach(k => { if (k !== "config" && k !== "journal" && d[k] !== undefined) setters[k](d[k]); });
    setConfig(prev => ({ ...prev, ...d.config, comptaPassword: prev.comptaPassword, comptaSecret: prev.comptaSecret }));
    noter(`Restauration complète depuis une sauvegarde du ${o.date ? new Date(o.date).toLocaleString("fr-FR") : "?"}`);
    window.alert("Sauvegarde restaurée. Attendez la fin de l'enregistrement avant de fermer la page.");
  };

  /* ---------- Écran de connexion principal ---------- */
  if (authChecking) {
    return <div className="f-body" style={{ minHeight: "100vh", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>{FONTS}Chargement…</div>;
  }

  if (!session) {
    const seConnecter = async () => {
      setPwdErr(false);
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pwd });
      if (error) setPwdErr(/fetch|network|failed|timeout/i.test(error.message || "") ? "Pas de connexion internet. Vérifiez le réseau puis réessayez." : "E-mail ou mot de passe incorrect.");
      else setPwd("");
    };
    return (
      <div className="f-body" style={{ minHeight: "100vh", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        {FONTS}
        <Card style={{ width: 340, textAlign: "center" }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", border: `2px solid ${C.brass}`, margin: "0 auto 12px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GraduationCap color={C.brass} size={26} />
          </div>
          <div className="f-display" style={{ fontSize: 22, fontWeight: 600, color: C.text }}>Le Cahier — Gestion</div>
          <div style={{ fontSize: 12, color: C.textSoft, marginBottom: 16 }}>Accès réservé au gestionnaire</div>
          <Input type="email" placeholder="Adresse e-mail" value={email} onChange={e => { setEmail(e.target.value); setPwdErr(false); }}
            style={{ width: "100%", marginBottom: 8, boxSizing: "border-box" }} />
          <Input type="password" placeholder="Mot de passe" value={pwd} onChange={e => { setPwd(e.target.value); setPwdErr(false); }}
            onKeyDown={e => e.key === "Enter" && seConnecter()}
            style={{ width: "100%", marginBottom: 10, boxSizing: "border-box" }} />
          {pwdErr && <div style={{ color: C.rose, fontSize: 12, marginBottom: 8 }}>{pwdErr}</div>}
          <Btn style={{ width: "100%", justifyContent: "center" }} onClick={seConnecter}><Lock size={14} /> Se connecter</Btn>
        </Card>
      </div>
    );
  }

  if (conflit) {
    return (
      <div className="f-body" style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        {FONTS}
        <div style={{ maxWidth: 440, textAlign: "center", background: "#fff", borderRadius: 14, padding: 30, border: `1px solid ${C.line}` }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🔒</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8, color: C.text }}>Enregistrement suspendu par sécurité</div>
          <div style={{ fontSize: 13, color: C.textSoft, marginBottom: 18 }}>
            {conflit === "annee"
              ? "L'année scolaire a été changée sur un autre appareil pendant que vous travailliez. Pour ne pas mélanger deux années, cette page n'enregistre plus. Vos dernières modifications sont gardées sur cet appareil."
              : "La même information a été modifiée en même temps, avec deux valeurs différentes, sur un autre appareil. Pour ne rien écraser, cette page s'est arrêtée. Vos dernières modifications sont gardées ici : après le rechargement, l'application vous proposera de les récupérer."}
          </div>
          <button onClick={() => { saveStatusRef.current = "reload"; window.location.reload(); }} style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 10, padding: "10px 22px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Recharger les données</button>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="f-body" style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        {FONTS}
        <div style={{ maxWidth: 420, textAlign: "center", background: "#fff", borderRadius: 14, padding: 30, border: `1px solid ${C.line}` }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>⚠️</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8, color: C.text }}>Impossible de charger vos données</div>
          <div style={{ fontSize: 13, color: C.textSoft, marginBottom: 18 }}>
            Rien n'a été modifié ni effacé — l'application a volontairement bloqué l'accès plutôt que de risquer d'afficher ou d'écraser vos vraies données. Vérifiez votre connexion internet, puis réessayez.
          </div>
          <button onClick={() => setRetryCount(c => c + 1)} style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 10, padding: "10px 22px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Réessayer</button>
          <div style={{ fontSize: 10.5, color: C.textSoft, marginTop: 14 }}>Détail technique : {loadError}</div>
        </div>
      </div>
    );
  }

  if (!dataLoaded) {
    return <div className="f-body" style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>{FONTS}<style>{`@keyframes apparait{to{opacity:1}}`}</style><div>Chargement des données…</div><div style={{ fontSize: 12, color: C.textSoft, opacity: 0, animation: "apparait .4s 8s forwards" }}>Connexion lente : patientez, ne fermez pas la page.</div></div>;
  }


  const items = [
    { k: "accueil", label: "Accueil", icon: Home },
    { k: "eleves", label: "Élèves", icon: Users },
    { k: "classes", label: "Classes", icon: Layers },
    { k: "listeClasse", label: "Liste de la classe", icon: ListOrdered },
    { k: "materiels", label: "Matériels didactiques", icon: Package },
    { k: "saisie", label: "Saisie de notes", icon: BookOpen },
    { k: "statSaisies", label: "Stat. des saisies", icon: ClipboardCheck },
    { k: "bulletin", label: "Bulletin", icon: Award },
    { k: "resultats", label: "Résultats", icon: Trophy },
    { k: "comptabilite", label: "Comptabilité", icon: Wallet },
    { k: "corbeille", label: "Corbeille", icon: Trash2 },
  ];

  /* ================= Rendu des menus ================= */
  const renderListeClasse = () => {
    if (!classes.length) return <Card><div style={{ textAlign: "center", color: C.textSoft, padding: 20 }}>Aucune classe n'existe encore — créez-en une dans le menu Classes.</div></Card>;
    const classeListe = classes.find(c => c.id === listeClasseId) || classes[0];
    const elevesListe = students.filter(s => s.classeId === classeListe.id && eligiblePourListes(s)).sort(parPrenoms);
    return (
      <div>
        <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={classeListe.id} onChange={e => setListeClasseId(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
          <Btn kind="ghost" onClick={() => exportCSV(
            `liste-${classeListe?.nom}.csv`,
            ["N°", "Prénoms et Nom", "Matricule", "Sexe", "Nom du parent", "Contact parent"],
            elevesListe.map((s, i) => [i + 1, `${s.prenoms} ${s.nom}`, s.matricule, s.sexe, s.parent || "", s.telephone])
          )}><Download size={13} /> Exporter vers Excel</Btn>
        </div>
        <div className="no-print" style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Figurent ici les élèves passés à la comptabilité.</div>

        <Card className="print-area">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
            <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700 }}>
              <div>{config.etablissement}</div>
              {config.etablissementAdresse && <div>{config.etablissementAdresse}</div>}
              {config.etablissementTels && <div>TÉLS : {config.etablissementTels}</div>}
              {config.ire && <div>IRE : {config.ire}</div>}
              {config.dpe && <div>DPE : {config.dpe}</div>}
            </div>
            <div style={{ width: 58, height: 58, borderRadius: "50%", border: `2px solid ${C.brass}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={24} color={C.brass} />}
            </div>
            <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700, textAlign: "right" }}>
              <div>RÉPUBLIQUE DE GUINÉE</div>
              <div style={{ fontWeight: 400, fontSize: 10.5 }}>Travail – Justice – Solidarité</div>
            </div>
          </div>

          <div className="f-display" style={{ textAlign: "center", fontWeight: 700, fontSize: 22, color: C.text, margin: "18px 0 14px", textTransform: "uppercase" }}>
            Les élèves de la {classeListe?.nom}
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", border: `1.5px solid ${C.ink}` }}>
            <thead><tr>
              <th style={{ background: C.ink, color: "#fff", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}`, textAlign: "center", width: 50 }}>N°</th>
              <th style={{ background: C.ink, color: "#fff", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}`, textAlign: "left" }}>Prénoms et Nom</th>
              <th style={{ background: C.ink, color: "#fff", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>Matricule</th>
              <th style={{ background: C.ink, color: "#fff", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}`, width: 70 }}>Sexe</th>
              <th style={{ background: C.ink, color: "#fff", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}`, textAlign: "left" }}>Nom du parent</th>
              <th style={{ background: C.ink, color: "#fff", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>Contact parent</th>
            </tr></thead>
            <tbody>
              {elevesListe.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ padding: "7px 10px", fontSize: 12.5, border: `1px solid ${C.line}`, textAlign: "center" }}>{i + 1}</td>
                  <td style={{ padding: "7px 10px", fontSize: 12.5, border: `1px solid ${C.line}`, fontWeight: 600 }}>{s.prenoms} {s.nom}{estBoursier(s) && <span style={{ fontWeight: 400, fontSize: 10.5, color: C.textSoft }}> (Boursier)</span>}</td>
                  <td className="f-mono" style={{ padding: "7px 10px", fontSize: 12.5, border: `1px solid ${C.line}`, textAlign: "center" }}>{s.matricule}</td>
                  <td style={{ padding: "7px 10px", fontSize: 12.5, border: `1px solid ${C.line}`, textAlign: "center" }}>{s.sexe}</td>
                  <td style={{ padding: "7px 10px", fontSize: 12.5, border: `1px solid ${C.line}` }}>{s.parent}</td>
                  <td style={{ padding: "7px 10px", fontSize: 12.5, border: `1px solid ${C.line}` }}>{s.telephone}</td>
                </tr>
              ))}
              {!elevesListe.length && <tr><td colSpan={6} style={{ padding: 20, textAlign: "center", color: C.textSoft, border: `1px solid ${C.line}` }}>Aucun élève de cette classe n'a encore effectué de versement.</td></tr>}
            </tbody>
          </table>
          <div style={{ marginTop: 14, fontSize: 11, fontWeight: 700 }}>Effectif : {elevesListe.length} élève(s)</div>
        </Card>
      </div>
    );
  };

  const renderCorbeille = () => (
    <div>
      <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Corbeille</div>
      <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Tout élément supprimé apparaît ici et peut être restauré à sa place d'origine.</div>
      <Card style={{ padding: 0 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><Th>Date de suppression</Th><Th>Année scolaire</Th><Th>Type</Th><Th>Détail</Th><Th>Actions</Th></tr></thead>
          <tbody>
            {[...corbeille].reverse().map(item => (
              <tr key={item.id}>
                <Td>{dateFr(item.dateSuppression)}</Td>
                <Td style={item.anneeScolaire && item.anneeScolaire !== config.anneeScolaire ? { color: C.rose, fontWeight: 700 } : {}}>{item.anneeScolaire || "—"}</Td>
                <Td style={{ textTransform: "capitalize" }}>{item.type}</Td>
                <Td style={{ fontWeight: 600 }}>{item.label}</Td>
                <Td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Btn kind="ghost" onClick={() => restaurerDepuisCorbeille(item.id)}><ArrowUpDown size={13} /> Restaurer</Btn>
                    <button onClick={() => supprimerDefinitivementCorbeille(item.id)} style={{ background: "none", border: "none", cursor: "pointer" }} title="Supprimer définitivement"><Trash2 size={14} color={C.rose} /></button>
                  </div>
                </Td>
              </tr>
            ))}
            {!corbeille.length && <tr><Td colSpan={5} style={{ textAlign: "center", color: C.textSoft }}>La corbeille est vide.</Td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );

  const renderAccueil = () => (
    <div>
      <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Tableau de bord</div>
      <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Vue d'ensemble de l'établissement</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
        <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.ink, fontWeight: 600 }}>{students.length}</div><div style={{ fontSize: 11, color: C.textSoft }}>élèves inscrits</div></Card>
        <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.brass, fontWeight: 600 }}>{classes.length}</div><div style={{ fontSize: 11, color: C.textSoft }}>classes</div></Card>
        <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.sage, fontWeight: 600 }}>{notes.filter(n => n.note != null && indexParId(students).has(n.studentId)).length}</div><div style={{ fontSize: 11, color: C.textSoft }}>notes saisies</div></Card>
        <Card style={{ textAlign: "center" }}>
          <div className="f-mono" style={{ fontSize: 24, color: C.textSoft, fontWeight: 600 }}>••••</div>
          <div style={{ fontSize: 11, color: C.textSoft }}>infos financières réservées au comptable</div>
        </Card>
      </div>
    </div>
  );

  const renderEleves = () => {
    let list = students.filter(s =>
      (!eleveFiltreClasse || s.classeId === eleveFiltreClasse) &&
      (`${s.prenoms} ${s.nom} ${s.matricule}`.toLowerCase().includes(eleveSearch.toLowerCase()))
    );
    list = [...list].sort((a, b) => {
      if (eleveSort.champ === "prenoms") return parPrenoms(a, b) * eleveSort.dir;
      const va = eleveSort.champ === "classe" ? (classes.find(c => c.id === a.classeId)?.nom || "") : a[eleveSort.champ];
      const vb = eleveSort.champ === "classe" ? (classes.find(c => c.id === b.classeId)?.nom || "") : b[eleveSort.champ];
      return String(va).localeCompare(String(vb)) * eleveSort.dir;
    });
    const toggleSort = (champ) => setEleveSort(s => s.champ === champ ? { champ, dir: -s.dir } : { champ, dir: 1 });

    return (
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
          <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600 }}>Élèves</div>
          <div style={{ display: "flex", gap: 8 }}>
            <Btn kind="ghost" onClick={() => exportCSV("eleves.csv", ["Prénoms", "Nom", "Sexe", "Naissance", "Matricule", "Classe", "Statut", "Parent", "Téléphone"], list.map(s => [s.prenoms, s.nom, s.sexe, s.naissance, s.matricule, classes.find(c => c.id === s.classeId)?.nom, s.statut, s.parent, s.telephone]))}><Download size={13} /> Exporter</Btn>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: `1px solid ${C.line}`, background: "#fff", fontSize: 13, fontWeight: 600, color: C.text, cursor: "pointer" }}>
              <Download size={13} style={{ transform: "rotate(180deg)" }} /> Importer CSV
              <input type="file" accept=".csv" style={{ display: "none" }} onChange={e => e.target.files[0] && importElevesCSV(e.target.files[0])} />
            </label>
            <Btn onClick={() => setEleveForm({ prenoms: "", nom: "", sexe: "F", naissance: "", lieuNaissance: "", statut: "Nouveau", matricule: "", classeId: classes[0]?.id || "", parent: "", telephone: "", photo: null })}><Plus size={13} /> Ajouter un élève</Btn>
          </div>
        </div>

        {eleveForm && (
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>{eleveForm.id ? "Modifier l'élève" : "Nouvel élève"}</div>
              <label style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 8, color: C.textSoft, cursor: "pointer", lineHeight: 1 }}>
                <input type="checkbox" checked={!!eleveForm.excluStats} onChange={e => setEleveForm({ ...eleveForm, excluStats: e.target.checked })} style={{ width: 9, height: 9, margin: 0 }} />
              </label>
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: 70, height: 70, borderRadius: "50%", background: C.paper, border: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {eleveForm.photo ? <img src={eleveForm.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Camera size={20} color={C.textSoft} />}
                </div>
                <label style={{ fontSize: 10, color: C.brass, cursor: "pointer", fontWeight: 700 }}>
                  Choisir une photo
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files[0] && handlePhoto(e.target.files[0])} />
                </label>
              </div>
              <div style={{ flex: 1, minWidth: 260, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Input placeholder="Prénoms" value={eleveForm.prenoms} onChange={e => setEleveForm({ ...eleveForm, prenoms: e.target.value })} />
                <Input placeholder="Nom" value={eleveForm.nom} onChange={e => setEleveForm({ ...eleveForm, nom: e.target.value })} />
                <Select value={eleveForm.sexe} onChange={e => setEleveForm({ ...eleveForm, sexe: e.target.value })}><option value="F">Féminin</option><option value="M">Masculin</option></Select>
                <Input type="date" value={eleveForm.naissance} onChange={e => setEleveForm({ ...eleveForm, naissance: e.target.value })} />
                <Input placeholder="Lieu de naissance" value={eleveForm.lieuNaissance || ""} onChange={e => setEleveForm({ ...eleveForm, lieuNaissance: e.target.value })} />
                <Input placeholder="Matricule" value={eleveForm.matricule} onChange={e => setEleveForm({ ...eleveForm, matricule: e.target.value })} />
                <Select value={eleveForm.classeId} onChange={e => setEleveForm({ ...eleveForm, classeId: e.target.value })}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
                <Input placeholder="Nom du parent" value={eleveForm.parent} onChange={e => setEleveForm({ ...eleveForm, parent: e.target.value })} />
                <Input placeholder="Téléphone" value={eleveForm.telephone} onChange={e => setEleveForm({ ...eleveForm, telephone: e.target.value })} />
                <Select value={eleveForm.statut || "Nouveau"} onChange={e => setEleveForm({ ...eleveForm, statut: e.target.value })}><option value="Nouveau">Nouveau</option><option value="Ancien">Ancien</option></Select>
                <div>
                  <Input type="number" min="0" placeholder="Montant annuel personnalisé" value={eleveForm.montantPersonnalise ?? ""} onChange={e => setEleveForm({ ...eleveForm, montantPersonnalise: e.target.value === "" ? null : e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
                  <div style={{ fontSize: 9.5, color: C.textSoft, marginTop: 2 }}>Boursier/exonéré : laissez vide sinon (0 = gratuit)</div>
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <Btn onClick={saveEleve}><Check size={13} /> Enregistrer</Btn>
              <Btn kind="ghost" onClick={() => setEleveForm(null)}><X size={13} /> Annuler</Btn>
            </div>
          </Card>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
          <Input placeholder="Rechercher un élève ou matricule…" value={eleveSearch} onChange={e => setEleveSearch(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
          <Select value={eleveFiltreClasse} onChange={e => setEleveFiltreClasse(e.target.value)}><option value="">Toutes les classes</option>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
        </div>

        <Card style={{ padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Photo</Th>
              <Th sortable onClick={() => toggleSort("nom")}>Nom</Th>
              <Th sortable onClick={() => toggleSort("sexe")}>Sexe</Th>
              <Th sortable onClick={() => toggleSort("naissance")}>Naissance</Th>
              <Th sortable onClick={() => toggleSort("matricule")}>Matricule</Th>
              <Th sortable onClick={() => toggleSort("classe")}>Classe</Th>
              <Th sortable onClick={() => toggleSort("statut")}>Statut</Th>
              <Th>Parent</Th><Th>Téléphone</Th><Th>Actions</Th>
            </tr></thead>
            <tbody>
              {list.map(s => (
                <tr key={s.id}>
                  <Td><div style={{ width: 30, height: 30, borderRadius: "50%", background: C.paper, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>{s.photo ? <img src={s.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Camera size={12} color={C.textSoft} />}</div></Td>
                  <Td style={{ fontWeight: 600 }}>{s.prenoms} {s.nom}</Td>
                  <Td>{s.sexe}</Td><Td>{s.naissance}</Td><Td className="f-mono">{s.matricule}</Td>
                  <Td>{classes.find(c => c.id === s.classeId)?.nom || "—"}</Td>
                  <Td>
                    <Pill_ text={s.statut || "Nouveau"} color={s.statut === "Ancien" ? C.brass : C.sage} bg={s.statut === "Ancien" ? C.brassSoft : C.sageSoft} />
                    {(s.montantPersonnalise !== undefined && s.montantPersonnalise !== null && s.montantPersonnalise !== "") && <span style={{ marginLeft: 4 }}><Pill_ text="Boursier" color={C.rose} bg={C.roseSoft} /></span>}
                  </Td>
                  <Td>{s.parent}</Td><Td>{s.telephone}</Td>
                  <Td><div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => setEleveForm(s)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={14} color={C.textSoft} /></button>
                    <button onClick={() => deleteEleve(s.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
                  </div></Td>
                </tr>
              ))}
              {!list.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={10}>Aucun élève trouvé.</Td></tr>}
            </tbody>
          </table>
        </Card>
      </div>
    );
  };

  const renderClasses = () => {
    const selStudents = classeSelectionnee ? students.filter(s => s.classeId === classeSelectionnee).sort(parPrenoms) : [];
    return (
      <div>
        <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Classes</div>
        <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Ajoutez autant de niveaux que nécessaire — aucune limite. Pour plusieurs sections d'un même niveau (ex : 1ère A, 1ère B, 1ère C), donnez-leur le même "Niveau" — le passage en classe supérieure s'appuiera dessus, pas sur le nom de la classe.</div>

        <Pliable key="pl-Séparer les filières du lycée" titre="Séparer les filières du lycée (11ème SM / SE, 12ème SM / SE, TSM / TSE)">
          <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Pour vos classes de lycée dont le niveau est « 11ème », « 12ème » ou « Terminale » avec SM, SE (ou SS) dans leur nom : chaque filière devient son propre niveau, avec sa propre configuration. Matières, notes, barème, périodes et frais sont conservés. Le passage automatique gardera la filière.</div>
          <Btn kind="brass" onClick={separerFilieres}><Check size={13} /> Séparer les filières</Btn>
        </Pliable>

        <Pliable key="pl-Configuration rapide" titre="Configuration rapide">
          <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Crée en un clic les niveaux manquants, dans l'ordre : {NIVEAUX_STANDARDS.join(" → ")}.</div>
          <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Au lycée, les filières sont séparées. Le passage automatique garde la filière : 11ème SM → 12ème SM → TSM, et 11ème SE → 12ème SE → TSE. Depuis la 10ème, le choix SM / SE se fait à la main (menu Élèves).</div>
          <Btn kind="brass" onClick={configurerNiveauxStandards}><Plus size={13} /> Configurer les {NIVEAUX_STANDARDS.length} niveaux standards</Btn>
        </Pliable>

        <Pliable key="pl-Année scolaire" titre="Année scolaire">
          <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Chaque année scolaire garde ses propres notes, paiements, salaires, dépenses et matériels — vous pouvez revenir sur une année passée à tout moment. Au passage à la nouvelle année, chaque élève admis (moyenne annuelle ≥ 10/20) passe automatiquement dans la classe suivante ; les élèves en échec restent dans leur classe actuelle.</div>
          <Select value={anneeEnAttente || config.anneeScolaire} onChange={e => setAnneeEnAttente(e.target.value)}>
            {ANNEES_SCOLAIRES.map(a => <option key={a} value={a}>{a}</option>)}
          </Select>

          {anneeEnAttente && anneeEnAttente !== config.anneeScolaire && (
            <div style={{ marginTop: 12, padding: 12, background: C.brassSoft, borderRadius: 8 }}>
              <div style={{ fontSize: 12.5, color: C.text, marginBottom: 8 }}>
                {archives[anneeEnAttente]
                  ? <>Revenir sur <b>{anneeEnAttente}</b> ? Les données de <b>{config.anneeScolaire}</b> seront mises de côté et celles de <b>{anneeEnAttente}</b> restaurées.</>
                  : <>Passer à <b>{anneeEnAttente}</b> ? Les données de <b>{config.anneeScolaire}</b> (notes, paiements, salaires, dépenses) seront archivées. Les classes restent inchangées ; les élèves restent inscrits (passage en classe supérieure selon leur moyenne) et leur statut devient « Ancien ».</>}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn onClick={appliquerChangementAnnee}><Check size={13} /> Confirmer le passage à {anneeEnAttente}</Btn>
                <Btn kind="ghost" onClick={() => setAnneeEnAttente(null)}><X size={13} /> Annuler</Btn>
              </div>
            </div>
          )}

          <div style={{ marginTop: 12, padding: 10, background: C.paper, borderRadius: 8, fontSize: 11.5, color: C.textSoft }}>
            Contenu actuel de <b style={{ color: C.text }}>{config.anneeScolaire}</b> : {notes.length} note(s) · {paiements.length} paiement(s) · {paieHist.length} salaire(s) versé(s) · {depenses.length} dépense(s) · {materiels.length} matériel(s)
          </div>
        </Pliable>
        <Pliable key="pl-Ajouter une classe (section)" titre="Ajouter une classe (section)">
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            <Select value={nouvelleClasseNiveau} onChange={e => setNouvelleClasseNiveau(e.target.value)} style={{ flex: 1, minWidth: 160 }}>
              <option value="">Choisir un niveau…</option>
              {[...new Set([...NIVEAUX_STANDARDS, ...classes.map(c => c.niveau || c.nom)])].map(n => <option key={n} value={n}>{n}</option>)}
            </Select>
            <Input placeholder="Libellé (ex : A, B, C — laisser vide si une seule section)" value={nouvelleClasseLibelle} onChange={e => setNouvelleClasseLibelle(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addClasse()} style={{ flex: 1, minWidth: 200 }} />
            <Btn onClick={addClasse}><Plus size={13} /> Ajouter</Btn>
          </div>
          {classes.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderTop: `1px solid ${C.line}`, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 140, fontWeight: 600 }}>{c.nom}</div>
              <ChampValide valeur={c.niveau || ""} placeholder="Niveau (ex : 1ère)" style={{ width: 130 }} onValider={(v) => changerNiveauClasse(c.id, v)} />
              <Input placeholder="Cycle (ex : Secondaire)" value={c.cycle || ""} onChange={e => setClasses(prev => prev.map(x => x.id === c.id ? { ...x, cycle: e.target.value } : x))} style={{ width: 150 }} />
              <span style={{ fontSize: 11, color: C.textSoft }}>{classStats(c.id).total} élève(s)</span>
              <Btn kind="ghost" onClick={() => setClasseSelectionnee(c.id)}>Voir la liste</Btn>
              <button onClick={() => deleteClasse(c.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
            </div>
          ))}
        </Pliable>

        <Pliable key="pl-Tranches de paiement" titre="Tranches de paiement">
          <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Configuration unique, commune à toute l'école (pas de montant propre — le montant se fixe par niveau ci-dessous).</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <Input placeholder="Ex : 1ère Tranche" value={nouvelleTrancheNiveau} onChange={e => setNouvelleTrancheNiveau(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { addTrancheEcole(nouvelleTrancheNiveau); setNouvelleTrancheNiveau(""); } }} style={{ flex: 1 }} />
            <Btn onClick={() => { addTrancheEcole(nouvelleTrancheNiveau); setNouvelleTrancheNiveau(""); }}><Plus size={13} /></Btn>
          </div>
          {tranchesEcole.map(t => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 0", borderTop: `1px solid ${C.line}` }}>
              <Input value={t.nom} onChange={e => renameTrancheEcole(t.id, e.target.value)} style={{ flex: 1 }} />
              <button onClick={() => deleteTrancheEcole(t.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
            </div>
          ))}
        </Pliable>

        <Pliable key="pl-Configuration pédagogique et financière par niveau" titre="Configuration pédagogique et financière par niveau">
          <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Un seul réglage par niveau s'applique automatiquement à toutes ses sections (1ère A, 1ère B, 1ère C…).</div>
          <Select value={niveauConfigOuvert || ""} onChange={e => setNiveauConfigOuvert(e.target.value || null)} style={{ marginBottom: 12 }}>
            <option value="">Choisir un niveau à configurer…</option>
            {[...new Set(classes.map(c => c.niveau || c.nom))].map(n => <option key={n} value={n}>{n}</option>)}
          </Select>

          {niveauConfigOuvert && (() => { const cfg = configNiveau(niveauConfigOuvert); return (
            <div style={{ background: C.paper, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11.5, color: C.textSoft, marginBottom: 10 }}>
                Sections concernées : <b>{classes.filter(c => (c.niveau || c.nom) === niveauConfigOuvert).map(c => c.nom).join(", ")}</b>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 16 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6 }}>Frais de scolarité annuel</div>
                  <Input type="number" min="0" value={cfg.fraisAnnuel} onChange={e => setFraisNiveau(niveauConfigOuvert, Number(e.target.value) || 0)} style={{ width: "100%", boxSizing: "border-box" }} />
                  <div style={{ fontSize: 10, color: C.textSoft, marginTop: 3 }}>{config.devise} — identique pour toutes les sections de ce niveau</div>

                  <div style={{ fontWeight: 700, fontSize: 12.5, margin: "14px 0 6px" }}>Barème</div>
                  <Input type="number" min="1" value={cfg.bareme} onChange={e => setBaremeNiveau(niveauConfigOuvert, Number(e.target.value) || 20)} style={{ width: 100 }} />

                  <div style={{ fontWeight: 700, fontSize: 12.5, margin: "14px 0 6px" }}>Trimestres / semestres</div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                    <Input placeholder="Ex : Semestre 1" value={nouvellePeriodeNiveau} onChange={e => setNouvellePeriodeNiveau(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") { addPeriodeNiveau(niveauConfigOuvert, nouvellePeriodeNiveau); setNouvellePeriodeNiveau(""); } }} style={{ flex: 1 }} />
                    <Btn onClick={() => { addPeriodeNiveau(niveauConfigOuvert, nouvellePeriodeNiveau); setNouvellePeriodeNiveau(""); }}><Plus size={13} /></Btn>
                  </div>
                  {cfg.periodes.map((p, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 0" }}>
                      <ChampValide valeur={p} onValider={v => renamePeriodeNiveau(niveauConfigOuvert, i, v)} style={{ flex: 1 }} />
                      <button onClick={() => deletePeriodeNiveau(niveauConfigOuvert, i)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={13} color={C.rose} /></button>
                    </div>
                  ))}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6 }}>Matières & coefficients</div>
                  <Btn onClick={() => setMatiereForm({ nom: "", coef: 1 })} style={{ marginBottom: 8 }}><Plus size={13} /> Ajouter une matière</Btn>
                  {matiereForm && (
                    <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                      <Input placeholder="Nom de la matière" value={matiereForm.nom} onChange={e => setMatiereForm({ ...matiereForm, nom: e.target.value })} />
                      <Input type="number" min="1" placeholder="Coefficient" value={matiereForm.coef} onChange={e => setMatiereForm({ ...matiereForm, coef: e.target.value })} style={{ width: 100 }} />
                      <Btn onClick={() => saveMatiere(niveauConfigOuvert)}><Check size={13} /></Btn>
                      <Btn kind="ghost" onClick={() => setMatiereForm(null)}><X size={13} /></Btn>
                    </div>
                  )}
                  {(matieresConfig[niveauConfigOuvert] || []).map(m => (
                    <div key={m.id} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderTop: `1px solid ${C.line}` }}>
                      <div>{m.nom} <span className="f-mono" style={{ color: C.textSoft, fontSize: 11 }}>coef {m.coef}</span></div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => setMatiereForm(m)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={13} color={C.textSoft} /></button>
                        <button onClick={() => deleteMatiere(niveauConfigOuvert, m.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={13} color={C.rose} /></button>
                      </div>
                    </div>
                  ))}
                  {!(matieresConfig[niveauConfigOuvert] || []).length && <div style={{ fontSize: 11.5, color: C.textSoft }}>Aucune matière configurée.</div>}
                </div>
              </div>
              {(() => { const autres = [...new Set(classes.map(c => c.niveau || c.nom))].filter(n => n !== niveauConfigOuvert); return autres.length > 0 && (
                <div style={{ marginTop: 16, borderTop: `2px dashed ${C.line}`, paddingTop: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>Copier cette configuration vers d'autres niveaux</div>
                  <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 8 }}>Cochez les niveaux de destination, puis ce qu'il faut copier. Rien n'est supprimé : les matières sont ajoutées ou mises à jour ; le barème et les périodes ne sont copiés que si le niveau n'a encore aucune note.</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginBottom: 8 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                      <input type="checkbox" checked={copieCibles.filter(n => autres.includes(n)).length === autres.length} onChange={e => setCopieCibles(e.target.checked ? [...autres] : [])} /> Tout sélectionner
                    </label>
                    {autres.map(n => (
                      <label key={n} style={{ fontSize: 12, cursor: "pointer" }}>
                        <input type="checkbox" checked={copieCibles.includes(n)} onChange={e => setCopieCibles(prev => e.target.checked ? [...prev, n] : prev.filter(x => x !== n))} /> {n}
                      </label>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginBottom: 10 }}>
                    {[["matieres", "Matières et coefficients"], ["frais", "Frais annuel"], ["bareme", "Barème"], ["periodes", "Trimestres / semestres"]].map(([k, l]) => (
                      <label key={k} style={{ fontSize: 12, cursor: "pointer", color: C.ink, fontWeight: 600 }}>
                        <input type="checkbox" checked={!!copieOptions[k]} onChange={e => setCopieOptions(prev => ({ ...prev, [k]: e.target.checked }))} /> {l}
                      </label>
                    ))}
                  </div>
                  <Btn onClick={copierConfigNiveau}><Check size={13} /> Copier vers {copieCibles.filter(n => autres.includes(n)).length} niveau(x)</Btn>
                </div>
              ); })()}
            </div>
          ); })()}
        </Pliable>

        {classeSelectionnee && (
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontWeight: 700 }}>{classes.find(c => c.id === classeSelectionnee)?.nom} — {selStudents.length} élève(s)</div>
              <Btn kind="ghost" onClick={() => exportCSV(`${classes.find(c => c.id === classeSelectionnee)?.nom}.csv`, ["Prénoms", "Nom", "Sexe", "Matricule"], selStudents.map(s => [s.prenoms, s.nom, s.sexe, s.matricule]))}><Download size={13} /> Exporter</Btn>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><Th>Nom</Th><Th>Sexe</Th><Th>Matricule</Th><Th>Parent</Th></tr></thead>
              <tbody>{[...selStudents].sort(parPrenoms).map(s => (
                <tr key={s.id}><Td style={{ fontWeight: 600 }}>{s.prenoms} {s.nom}</Td><Td>{s.sexe}</Td><Td className="f-mono">{s.matricule}</Td><Td>{s.parent}</Td></tr>
              ))}</tbody>
            </table>
          </Card>
        )}
      </div>
    );
  };

  /* ----- Saisie de notes (tableau classe entière) ----- */
  const renderSaisie = () => {
    const niveauSaisie = niveauDe(saisieClasse);
    const matieres = matieresConfig[niveauSaisie] || [];
    const classeSaisie = classes.find(c => c.id === saisieClasse);
    const periodesClasse = configNiveau(niveauSaisie).periodes;
    const eleves = students.filter(s => s.classeId === saisieClasse && eligiblePourListes(s)).sort(parPrenoms);
    const noteA = (studentId, matiereId, periode) => valeurNote(notes, studentId, matiereId, periode);

    // Fiche complète (toutes les classes) : en paysage, tous les élèves en lignes et toutes les matières en colonnes, pour une période.
    // De la 7ème à la Terminale, l'ancienne fiche d'une seule matière (MCours, MCompo, MG) reste disponible.
    const cycleSaisie = cycleDeNiveau(niveauSaisie);
    const secondaire = cycleSaisie === "college" || cycleSaisie === "lycee";
    const ficheComplete = !(secondaire && ficheParMatiere);
    const baremeSaisie = configNiveau(niveauSaisie).bareme;
    const periodeFiche = periodesClasse.includes(fichePeriode) ? fichePeriode : (periodesClasse[0] || "");

    // Fiche de contrôle : la même fiche, avec les notes déjà saisies. Case jaune = note manquante, rouge = au-dessus du barème.
    const controle = ficheComplete && ficheAvecNotes;
    const manque = (eid, mid) => { const v = noteA(eid, mid, periodeFiche); return v == null || v === ""; };
    const manquantes = controle && ficheNotesView ? matieres.map(m => eleves.filter(x => manque(x.id, m.id)).length) : [];
    const totalManquantes = manquantes.reduce((a, b) => a + b, 0);
    const totalCases = matieres.length * eleves.length;
    // Notes gardées dans la base mais rattachées à une matière ou une période retirée de la configuration : on les signale au lieu de les cacher.
    const idsFiche = new Set(eleves.map(x => x.id)), idsMat = new Set(matieres.map(m => m.id));
    const horsConfig = controle && ficheNotesView ? notes.filter(n => n.note != null && idsFiche.has(n.studentId) && (!idsMat.has(n.matiereId) || !periodesClasse.includes(n.trimestre))).length : 0;
    const heureActu = actu.le ? `${actu.le.toLocaleDateString("fr-FR")} à ${actu.le.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "";

    const telechargerFicheExcel = () => {
      if (!matieres.length || !periodeFiche) { window.alert("Configurez d'abord les matières et les périodes de ce niveau (menu Classes)."); return; }
      if (!eleves.length) { window.alert("Aucun élève dans cette classe."); return; }
      const fichier = construireFicheExcel({ config, classe: classeSaisie, periode: periodeFiche, bareme: baremeSaisie, matieres, eleves, noteDe: ficheAvecNotes ? (eid, mid) => noteA(eid, mid, periodeFiche) : null });
      telecharger(`Fiche de notes ${classeSaisie.nom} - ${periodeFiche}.xlsx`, fichier, fichier.type);
    };
    const importerFiches = async (fichiers) => {
      const liste = Array.from(fichiers || []); if (!liste.length) return;
      const contexte = { eligible: eligiblePourListes, classes, students, notes, config, matieresDe: (cid) => matieresConfig[niveauDe(cid)] || [], configDe: (cid) => configNiveau(niveauDe(cid)) };
      const lus = [];
      for (const f of liste) {
        try {
          if (f.size > 15e6) throw new Error("fichier trop volumineux.");
          const feuilles = /\.(csv|txt)$/i.test(f.name) ? [{ nom: f.name, grille: parseCSV(await lireTexteFichier(f)) }] : await lireClasseur(await f.arrayBuffer());
          const analyse = analyserFicheRemplie(feuilles, contexte, { classeId: saisieClasse, periode: periodeFiche });
          if (lus.some(x => x.analyse && x.analyse.classe.id === analyse.classe.id && x.analyse.periode === analyse.periode)) analyse.avertissements.push("Un autre fichier de cette liste concerne la même classe et la même période : en cas de différence, c'est ce dernier fichier qui compte.");
          lus.push({ nom: f.name, analyse });
        } catch (e) { lus.push({ nom: f.name, erreur: (e && e.message) || "fichier illisible." }); }
      }
      setDernierImport(null); setImportNotes(lus);
    };
    const validerImport = (avecRemplacements) => {
      const bons = importNotes.filter(x => x.analyse);
      const m = new Map(); bons.forEach(x => [...x.analyse.nouvelles, ...(avecRemplacements ? x.analyse.differentes : [])].forEach(c => m.set(cleNote(c.studentId, c.matiereId, c.trimestre), c)));
      const changements = [...m.values()];
      setNotes(prev => appliquerNotes(prev, changements));
      setDernierImport({ nb: changements.length, ou: [...new Set(bons.map(x => `${x.analyse.classe.nom} (${x.analyse.periode})`))].join(", "), retour: changements.map(c => ({ ...c, note: c.avant })) });
      if (bons[0]) setSaisieClasse(bons[0].analyse.classe.id);
      noter(`Import Excel : ${changements.length} note(s) — ${[...new Set(bons.map(x => `${x.analyse.classe.nom}, ${x.analyse.periode}`))].join(" ; ")}`);
      setImportNotes(null); setFicheNotesView(false);
    };
    const annulerImport = () => {
      if (!window.confirm(`Annuler cet import ? Les ${dernierImport.nb} note(s) concernées reviennent à leur valeur d'avant l'import.`)) return;
      noter(`Import Excel annulé : ${dernierImport.nb} note(s) — ${dernierImport.ou}`); setNotes(prev => appliquerNotes(prev, dernierImport.retour)); setDernierImport(null);
    };
    const boutonImport = (
      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, background: C.brass, color: "#fff", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>
        <Download size={13} style={{ transform: "rotate(180deg)" }} /> Importer une fiche Excel remplie
        <input type="file" multiple accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style={{ display: "none" }} onChange={e => { const f = Array.from(e.target.files || []); e.target.value = ""; importerFiches(f); }} />
      </label>
    );
    const panneauImport = importNotes && <ApercuImport fichiers={importNotes} onValider={validerImport} onAnnuler={() => setImportNotes(null)} />;

    if (ficheNotesView) {
      const thF = { background: C.ink, color: "#fff", padding: "7px 4px", textAlign: "center", fontSize: 10.5, border: `1px solid ${C.ink}`, lineHeight: 1.2 };
      const tdF = { padding: controle ? "4px 5px" : "8px 5px", border: "1px solid #8A958C" }; // rien à écrire à la main sur la fiche de contrôle : lignes serrées, moins de papier
      return (
        <div>
          <style>{`@media print { @page { size: A4 landscape; } }`}</style>
          <Card className="no-print">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
              <Select value={saisieClasse} onChange={e => setSaisieClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
              {ficheComplete && <Select value={periodeFiche} onChange={e => setFichePeriode(e.target.value)}>{periodesClasse.map(x => <option key={x} value={x}>{x}</option>)}</Select>}
              {secondaire && <Select value={ficheParMatiere ? "1" : ""} onChange={e => setFicheParMatiere(!!e.target.value)}><option value="">Toutes les matières (paysage)</option><option value="1">Une seule matière : MCours, MCompo, MG</option></Select>}
              {ficheComplete && <Select aria-label="Contenu de la fiche" value={ficheAvecNotes ? "1" : ""} onChange={e => setFicheAvecNotes(!!e.target.value)}><option value="">Fiche vierge (à remplir)</option><option value="1">Avec les notes déjà saisies (contrôle)</option></Select>}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
              {ficheComplete
                ? <Btn onClick={telechargerFicheExcel} style={{ background: C.sage }}><Download size={13} /> {controle ? "Télécharger en Excel (avec les notes)" : "Télécharger en Excel (à remplir)"}</Btn>
                : <Btn kind="ghost" onClick={() => exportCSV(`fiche-de-notes-${classeSaisie?.nom}.csv`, ["N°", "Prénoms et Nom", "Matricule", "Sexe", "MCours", "MCompo", "MG"], eleves.map((x, i) => [i + 1, `${x.prenoms} ${x.nom}`, x.matricule, x.sexe, "", "", ""]))}><Download size={13} /> Exporter vers Excel</Btn>}
              {controle && <Btn kind="ghost" onClick={() => actualiser()}>↻ Actualiser</Btn>}
              {ficheComplete && boutonImport}
              <Btn kind="ghost" onClick={() => { setFicheNotesView(false); setImportNotes(null); }}><X size={13} /> Fermer l'aperçu</Btn>
            </div>
            {controle && <div style={{ fontSize: 12.5, marginTop: 10, lineHeight: 1.6 }}>
              <b style={{ color: totalManquantes ? C.rose : C.sage }}>{!totalCases ? "Aucune note à contrôler." : totalManquantes ? `Il manque ${totalManquantes} note(s) sur ${totalCases}.` : `Toutes les notes sont saisies (${totalCases}).`}</b>{" "}
              <span style={{ background: JAUNE_MANQUE, border: "1px solid #8A958C", padding: "0 8px", marginLeft: 6 }}>&nbsp;</span> note pas encore saisie
              <span style={{ color: C.rose, fontWeight: 700, marginLeft: 12 }}>Rouge</span> : note au-dessus de {baremeSaisie}
              <div style={{ fontSize: 12, color: actu.etat === "echec" ? C.rose : C.textSoft, fontWeight: actu.etat === "echec" ? 700 : 400 }}>
                {actu.etat === "encours" ? "Recherche des notes saisies sur les autres appareils…" : actu.etat === "echec" ? `Pas de connexion : la fiche peut manquer de notes saisies sur un autre appareil${heureActu ? ` (dernière actualisation : ${heureActu})` : ""}. Réessayez avec « Actualiser ».` : heureActu ? `À jour : ${heureActu}, y compris les notes enregistrées sur les autres appareils.` : ""}
              </div>
              {horsConfig > 0 && <div style={{ fontSize: 12, color: C.rose, fontWeight: 700 }}>⚠ {horsConfig} note(s) de cette classe sont rattachées à une matière ou une période retirée de la configuration : elles sont gardées dans la base mais ne s'affichent pas.</div>}
            </div>}
            {ficheComplete && !controle && <div style={{ fontSize: 11.5, color: C.textSoft, marginTop: 10, lineHeight: 1.5 }}>Téléchargez la fiche, remplissez les cases blanches dans Excel, enregistrez, puis importez-la ici : la classe, la période, les élèves et les matières sont reconnus automatiquement. Vous pouvez importer plusieurs fiches à la fois.</div>}
          </Card>
          {panneauImport}
          <Card className="print-area" style={{ background: "#fff" }}>
            <EnTeteDoc config={config} titre={controle ? "Fiche de contrôle des notes" : "Fiche de notes"} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 10, fontWeight: 700 }}>
              <div>Classe : {classeSaisie?.nom}</div>
              {ficheComplete ? <><div>Période : {periodeFiche || "…………………………"}</div><div>{cycleSaisie === "primaire" ? "Note de composition" : "Notes"} sur {baremeSaisie}</div></> : <div>Matière : ……………………………………………………</div>}
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, border: `1px solid ${C.text}` }}>
              <thead><tr>
                <th style={{ ...thF, width: 28 }}>N°</th><th style={{ ...thF, textAlign: "left", paddingLeft: 6, whiteSpace: "nowrap", width: ficheComplete ? "1%" : undefined }}>PRÉNOMS ET NOM</th><th style={{ ...thF, width: 78 }}>MATRICULE</th>
                {ficheComplete ? matieres.map(m => <th key={m.id} style={{ ...thF, width: `${(100 / matieres.length).toFixed(2)}%`, padding: "7px 2px", fontSize: matieres.length > 11 ? 8 : 10, overflowWrap: matieres.length > 13 ? "anywhere" : "normal" }}>{m.nom}<div style={{ fontWeight: 400, fontSize: 8.5, opacity: .85 }}>coef {m.coef}</div></th>)
                  : ["SEXE", "MCOURS", "MCOMPO", "MG"].map(h => <th key={h} style={thF}>{h}</th>)}
              </tr></thead>
              <tbody>
                {eleves.map((x, i) => (
                  <tr key={x.id} style={{ background: i % 2 ? "#F4F6F1" : "#fff" }}>
                    <td style={{ ...tdF, textAlign: "center" }}>{i + 1}</td>
                    <td style={{ ...tdF, fontWeight: 600, whiteSpace: ficheComplete ? "nowrap" : "normal" }}>{x.prenoms} {x.nom}</td>
                    <td className="f-mono" style={{ ...tdF, textAlign: "center", fontSize: 11, whiteSpace: "nowrap" }}>{x.matricule}</td>
                    {controle ? matieres.map(m => { const v = noteA(x.id, m.id, periodeFiche); return <td key={m.id} className="f-mono" style={{ ...tdF, textAlign: "center", fontWeight: 600, background: manque(x.id, m.id) ? JAUNE_MANQUE : "#fff", color: Number(v) > baremeSaisie ? C.rose : C.text }}>{v ?? ""}</td>; })
                      : ficheComplete ? matieres.map(m => <td key={m.id} style={{ ...tdF, background: "#fff" }}></td>)
                      : <><td style={{ ...tdF, textAlign: "center" }}>{x.sexe}</td><td style={tdF}></td><td style={tdF}></td><td style={tdF}></td></>}
                  </tr>
                ))}
                {controle && totalCases > 0 && <tr className="insecable" style={{ background: C.sageSoft, fontWeight: 700 }}>
                  <td style={{ ...tdF, textAlign: "right" }} colSpan={3}>Notes manquantes</td>
                  {matieres.map((m, i) => <td key={m.id} className="f-mono" style={{ ...tdF, textAlign: "center", color: manquantes[i] ? C.rose : C.sage }}>{manquantes[i]}</td>)}
                </tr>}
                {!eleves.length && <tr><td style={{ textAlign: "center", color: C.textSoft, padding: 10, border: `1px solid ${C.line}` }} colSpan={ficheComplete ? 3 + Math.max(matieres.length, 1) : 7}>Aucun élève dans cette classe.</td></tr>}
              </tbody>
            </table>
            <div className="insecable" style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 11.5, fontWeight: 700 }}><span>Effectif : {eleves.length} élève(s)</span>{controle && <span>Notes saisies : {totalCases - totalManquantes} / {totalCases}{heureActu ? ` — situation du ${heureActu}` : ""}</span>}<span>{controle ? "Contrôlé par (nom et signature)" : "Nom et signature de l'enseignant(e)"} : ……………………………………</span></div>
          </Card>
        </div>
      );
    }

    return (
      <div>
        <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Saisie de notes</div>
        <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Sélectionnez une classe : chaque matière affiche une case par trimestre/semestre, toutes visibles en même temps — rien ne disparaît quand vous changez de période.</div>

        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={saisieClasse} onChange={e => setSaisieClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <div className="no-print" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn kind="ghost" onClick={() => exportCSV(
              `notes-${classes.find(c => c.id === saisieClasse)?.nom}.csv`,
              ["Nom", "Matricule", ...matieres.flatMap(m => periodesClasse.map(p => `${m.nom} — ${p}`))],
              eleves.map(s => [`${s.prenoms} ${s.nom}`, s.matricule, ...matieres.flatMap(m => periodesClasse.map(p => noteA(s.id, m.id, p) ?? ""))])
            )}><Download size={13} /> Exporter tout le tableau</Btn>
            <Btn onClick={() => { setFicheAvecNotes(false); setFicheNotesView(true); setDernierImport(null); }}><Printer size={13} /> Fiche de notes (imprimer ou Excel)</Btn>
            <Btn onClick={() => { derniereActu.current = 0; setFicheAvecNotes(true); setFicheParMatiere(false); setFicheNotesView(true); setDernierImport(null); }} style={{ background: C.sage }}><Printer size={13} /> Contrôler les notes saisies</Btn>
            {boutonImport}
          </div>
        </div>

        {panneauImport}
        {dernierImport && (
          <div className="no-print" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", background: C.sageSoft, color: C.ink, borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, fontWeight: 600 }}>
            <span>✔ {dernierImport.nb} note(s) enregistrée(s) : {dernierImport.ou}</span>
            <Btn kind="ghost" onClick={annulerImport}>↩ Annuler cet import</Btn>
            <button onClick={() => setDernierImport(null)} title="Fermer" style={{ background: "none", border: "none", cursor: "pointer", marginLeft: "auto" }}><X size={14} /></button>
          </div>
        )}

        {matieres.length > 0 && periodesClasse.length > 0 && eleves.length > 0 && (
          <Pliable key="pl-Dictée vocale des notes" titre="Dictée vocale des notes (élève par élève ou matière par matière)" className="no-print" style={{ background: C.paperCard }}>
            <DicteeVocale key={saisieClasse} eleves={eleves} matieres={matieres} periodes={periodesClasse} bareme={configNiveau(niveauSaisie).bareme} noteA={noteA} setNote={setNote} />
          </Pliable>
        )}

        {!matieres.length ? (
          <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucune matière configurée pour cette classe. Rendez-vous dans le menu <b>Classes</b>, bloc « Configuration pédagogique et financière par niveau », pour ajouter les matières et coefficients.</div></Card>
        ) : !periodesClasse.length ? (
          <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucune période (trimestre/semestre) configurée pour cette classe. Rendez-vous dans le menu <b>Classes</b> pour en ajouter.</div></Card>
        ) : (
          <Card style={{ padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, border: `1px solid ${C.text}` }}>
              <thead>
                <tr>
                  <th rowSpan={2} style={{ background: C.ink, color: "#fff", padding: "8px 10px", textAlign: "left", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}`, verticalAlign: "bottom" }}>Élève</th>
                  {matieres.map(m => (
                    <th key={m.id} colSpan={periodesClasse.length} style={{ background: C.ink, color: "#fff", padding: "6px 8px", textAlign: "center", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>
                      {m.nom} <span style={{ fontWeight: 400, opacity: 0.85 }}>(coef {m.coef})</span>
                    </th>
                  ))}
                </tr>
                <tr>
                  {matieres.map(m => periodesClasse.map(p => (
                    <th key={m.id + p} style={{ background: C.inkDeep, color: "#fff", padding: "5px 6px", textAlign: "center", fontSize: 9.5, fontWeight: 500, border: `1px solid ${C.ink}` }}>{p}</th>
                  )))}
                </tr>
              </thead>
              <tbody>
                {eleves.map((s, i) => (
                  <tr key={s.id} style={{ background: i % 2 ? C.paper : "#fff" }}>
                    <td style={{ padding: "7px 10px", fontWeight: 600, whiteSpace: "nowrap", border: `1px solid ${C.line}`, position: "sticky", left: 0, background: i % 2 ? C.paper : "#fff" }}>{s.prenoms} {s.nom}<div className="f-mono" style={{ fontWeight: 400, fontSize: 10.5, color: C.textSoft }}>Matricule : {s.matricule}</div></td>
                    {matieres.map(m => periodesClasse.map(p => (
                      <td key={m.id + p} style={{ padding: "4px 5px", textAlign: "center", border: `1px solid ${C.line}` }}>
                        <input type="number" min="0" max={configNiveau(niveauSaisie).bareme} step="0.5" value={noteA(s.id, m.id, p) ?? ""} placeholder="—"
                          onChange={e => setNote(s.id, m.id, p, e.target.value, configNiveau(niveauSaisie).bareme)}
                          style={{ width: 42, textAlign: "center", padding: "3px 2px", borderRadius: 5, border: `1px solid ${C.line}`, fontSize: 11.5 }} />
                      </td>
                    )))}
                  </tr>
                ))}
                {!eleves.length && <tr><td style={{ textAlign: "center", color: C.textSoft, padding: "10px", border: `1px solid ${C.line}` }} colSpan={matieres.length * periodesClasse.length + 1}>Aucun élève dans cette classe.</td></tr>}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    );
  };

  /* ----- Matériels didactiques ----- */
  const renderMateriels = () => {
    const liste = materiels.filter(m => !materielFiltreClasse || m.classeId === materielFiltreClasse);
    const totalGeneral = materiels.reduce((s, m) => s + Number(m.quantite || 0), 0);

    return (
      <div>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
          <div>
            <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600 }}>Matériels didactiques</div>
            <div style={{ color: C.textSoft, fontSize: 13 }}>Enregistrez le matériel de l'école et répartissez-le entre les classes.</div>
          </div>
          <div className="no-print" style={{ display: "flex", gap: 8 }}>
            <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer le rapport</Btn>
            <Btn onClick={() => setMaterielForm({ nom: "", quantite: "", classeId: "", etat: "Bon état" })}><Plus size={13} /> Ajouter un matériel</Btn>
          </div>
        </div>

        {materielForm && (
          <Card className="no-print">
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>{materielForm.id ? "Modifier le matériel" : "Nouveau matériel"}</div>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 8, marginBottom: 10 }}>
              <Input placeholder="Nom du matériel" value={materielForm.nom} onChange={e => setMaterielForm({ ...materielForm, nom: e.target.value })} />
              <Input type="number" min="0" placeholder="Quantité" value={materielForm.quantite} onChange={e => setMaterielForm({ ...materielForm, quantite: e.target.value })} />
              <Select value={materielForm.classeId} onChange={e => setMaterielForm({ ...materielForm, classeId: e.target.value })}>
                <option value="">Magasin / non affecté</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </Select>
              <Select value={materielForm.etat} onChange={e => setMaterielForm({ ...materielForm, etat: e.target.value })}>
                <option>Bon état</option><option>Usé</option><option>À remplacer</option>
              </Select>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Btn onClick={saveMateriel}><Check size={13} /> Enregistrer</Btn>
              <Btn kind="ghost" onClick={() => setMaterielForm(null)}><X size={13} /> Annuler</Btn>
            </div>
          </Card>
        )}

        <div className="no-print" style={{ marginBottom: 10 }}>
          <Select value={materielFiltreClasse} onChange={e => setMaterielFiltreClasse(e.target.value)}>
            <option value="">Toutes les classes (et magasin)</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
          </Select>
        </div>

        <Card className="print-area" style={{ padding: 0, overflowX: "auto" }}>
          <div style={{ padding: 12 }}><EnTeteDoc config={config} titre="Matériels didactiques" sousTitre={materielFiltreClasse ? classes.find(c => c.id === materielFiltreClasse)?.nom : "Toutes les classes et magasin"} /></div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><Th>Matériel</Th><Th>Quantité</Th><Th>Classe / Emplacement</Th><Th>État</Th><Th>Entrée</Th><Th className="no-print">Actions</Th></tr></thead>
            <tbody>
              {liste.map(m => (
                <tr key={m.id}>
                  <Td style={{ fontWeight: 600 }}>{m.nom}</Td>
                  <Td className="f-mono">{m.quantite}</Td>
                  <Td>{classes.find(c => c.id === m.classeId)?.nom || "Magasin"}</Td>
                  <Td>{m.etat}</Td>
                  <Td>{dateFr(m.dateEntree)}</Td>
                  <Td className="no-print"><div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => setMaterielForm(m)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={14} color={C.textSoft} /></button>
                    <button onClick={() => deleteMateriel(m.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
                  </div></Td>
                </tr>
              ))}
              {!liste.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={6}>Aucun matériel enregistré.</Td></tr>}
              <tr style={{ background: C.paper, fontWeight: 700 }}>
                <Td>Total général</Td><Td className="f-mono">{totalGeneral}</Td><Td /><Td /><Td /><Td className="no-print" />
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    );
  };

  /* ----- Résultats (classement imprimable, par classe / période / année) ----- */
  const renderResultats = () => {
    const classeR = classes.find(c => c.id === resultatClasse);
    const niveauR = niveauDe(resultatClasse);
    const anneeChoisie = resultatAnnee || config.anneeScolaire;
    const anneesDisponibles = [config.anneeScolaire, ...Object.keys(archives)].filter((v, i, a) => a.indexOf(v) === i);
    const estAncienneAnnee = anneeChoisie !== config.anneeScolaire;
    const configNiveauSource = estAncienneAnnee ? (archives[anneeChoisie]?.configNiveaux?.[niveauR] || DEFAUT_NIVEAU) : configNiveau(niveauR);
    const matieresSource = estAncienneAnnee ? (archives[anneeChoisie]?.matieresConfig?.[niveauR] || []) : (matieresConfig[niveauR] || []);
    const bareme = configNiveauSource.bareme;
    const periodesClasse = configNiveauSource.periodes;
    const periodeChoisie = resultatPeriode || periodesClasse[0] || "ANNUEL";
    const notesSource = anneeChoisie === config.anneeScolaire ? notes : (archives[anneeChoisie]?.notes || []);
    const matieres = matieresSource;

    const noteDeSrc = (studentId, matiereId, trimestre) => {
      if (trimestre === "ANNUEL") {
        const vals = periodesClasse.map(per => valeurNote(notesSource, studentId, matiereId, per)).filter(v => v != null);
        return vals.length ? moyenneMatiere(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
      }
      return valeurNote(notesSource, studentId, matiereId, trimestre);
    };
    const moyenneDe = (studentId) => {
      let sc = 0, sp = 0;
      matieres.forEach(m => { const n = noteDeSrc(studentId, m.id, periodeChoisie); if (n != null) { sc += Number(m.coef); sp += n * Number(m.coef); } });
      return sc ? moyenneJuste(sp / sc) : null;
    };

    // Année archivée : on reprend la classe que chaque élève avait CETTE année-là.
    const classesAlors = estAncienneAnnee ? archives[anneeChoisie]?.studentClasses : null;
    // Seulement les élèves passés à la comptabilité cette année-là (versement, boursier ou case discrète), comme dans toutes les listes de notes.
    const passes = (s) => estAncienneAnnee ? (indexPaiements(archives[anneeChoisie]?.paiements || []).has(s.id) || estBoursier(s) || !!s.excluStats) : eligiblePourListes(s);
    const eleves = students.filter(s => (classesAlors ? classesAlors[s.id] : s.classeId) === resultatClasse && passes(s));
    const resultats = eleves.map(s => ({ student: s, moyenne: moyenneDe(s.id) })).sort(parMoyenne);
    const lignesResultats = resultatTri === "prenoms" ? [...resultats].sort((a, b) => parPrenoms(a.student, b.student)) : resultats;

    const garcons = eleves.filter(s => s.sexe === "M");
    const filles = eleves.filter(s => s.sexe === "F");
    const estAdmis = (s) => { const m = moyenneDe(s.id); return m != null && (m / bareme * 20) >= 10; };
    const admisG = garcons.filter(estAdmis).length;
    const admisF = filles.filter(estAdmis).length;
    const tauxG = garcons.length ? Math.round(admisG / garcons.length * 100) : 0;
    const tauxF = filles.length ? Math.round(admisF / filles.length * 100) : 0;
    const tauxTotal = eleves.length ? Math.round((admisG + admisF) / eleves.length * 100) : 0;

    const resultatsAvecRang = resultats.map(r => {
      const rang = r.moyenne != null ? resultats.filter(x => x.moyenne != null && x.moyenne > r.moyenne).length + 1 : null;
      return { ...r, rang };
    });
    const top3 = resultatsAvecRang.filter(r => r.rang != null && r.rang <= 3);
    const estGrandeSection = /grande section/i.test(niveauR || "");
    const admisAttestation = resultatsAvecRang.filter(r => r.moyenne != null && (r.moyenne / bareme * 20) >= 10);

    const renderAttestationEleve = (r) => (
      <div style={{ border: `4px double ${C.ink}`, borderRadius: 6, padding: "36px 46px", background: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24 }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <div style={{ width: 62, height: 62, borderRadius: "50%", border: `2px solid ${C.brass}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
              {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={28} color={C.brass} />}
            </div>
            <div>
              <div className="f-display" style={{ fontSize: 19, fontWeight: 700, color: C.text, lineHeight: 1.25 }}>ATTESTATION DE FIN DE CYCLE</div>
              <div className="f-display" style={{ fontSize: 14, fontWeight: 700, color: C.brass, letterSpacing: 1 }}>PRÉSCOLAIRE</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, textAlign: "right", lineHeight: 1.6, whiteSpace: "nowrap" }}>
              <div>RÉPUBLIQUE DE GUINÉE</div>
              <div style={{ fontWeight: 400, fontSize: 9.5 }}>Travail – Justice – Solidarité</div>
            </div>
            <div style={{ width: 64, height: 76, border: `1px solid ${C.text}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
              {r.student.photo ? <img src={r.student.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 8.5, color: C.textSoft }}>PHOTO</span>}
            </div>
          </div>
        </div>

        <div style={{ background: C.ink, color: "#fff", textAlign: "center", padding: "10px 0", fontWeight: 700, fontSize: 13.5, letterSpacing: 0.5, margin: "26px 0 24px", borderRadius: 3 }}>NOUS ATTESTONS QUE L'ÉLÈVE</div>

        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div className="f-display" style={{ fontSize: 27, fontWeight: 700, color: C.text, textTransform: "uppercase" }}>{r.student.prenoms} {r.student.nom}</div>
          <div className="f-mono" style={{ fontSize: 11.5, color: C.textSoft, marginTop: 3 }}>Matricule : {r.student.matricule}</div>
        </div>

        <div style={{ fontSize: 13.5, lineHeight: 2, color: C.text, textAlign: "center", maxWidth: 560, margin: "0 auto" }}>
          A terminé(e) avec succès sa formation de préscolaire au sein de notre établissement le <b>{config.etablissement}</b>, et est admis(e) pour poursuivre ses études au cycle élémentaire.
          <br /><br />
          En foi de quoi nous lui décernons cette attestation pour servir et valoir ce que de droit.
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 70 }}>
          <div style={{ textAlign: "center", fontSize: 11 }}>
            <div style={{ width: 160, borderTop: `1px solid ${C.text}`, marginBottom: 4 }} />
            Date
          </div>
          <div style={{ textAlign: "center", fontSize: 11 }}>
            <div style={{ width: 200, borderTop: `1px solid ${C.text}`, marginBottom: 4 }} />
            Signature du chef de l'établissement
            {config.responsable && <div style={{ fontWeight: 700, marginTop: 2 }}>{config.responsable}</div>}
            {config.etablissementTels && <div>Tél : {config.etablissementTels}</div>}
          </div>
        </div>
      </div>
    );

    if (attestationView) {
      return (
        <div>
          <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <Btn kind="ghost" onClick={() => setAttestationView(false)}><X size={13} /> Fermer l'aperçu</Btn>
            <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer les attestations</Btn>
          </div>
          {!admisAttestation.length && <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucun élève admis (moyenne annuelle manquante) pour cette classe.</div></Card>}
          {admisAttestation.map((r, i) => (
            <div key={r.student.id} className="print-page" style={{ pageBreakAfter: i < admisAttestation.length - 1 ? "always" : "auto", marginBottom: 16 }}>
              {renderAttestationEleve(r)}
            </div>
          ))}
        </div>
      );
    }

    const renderSatisfecitEleve = (r) => (
      <div style={{ border: `3px double ${C.brass}`, borderRadius: 6, padding: "50px 40px", textAlign: "center", background: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", border: `2px solid ${C.brass}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={28} color={C.brass} />}
          </div>
        </div>
        <div style={{ fontSize: 12, fontWeight: 700 }}>{config.etablissement}</div>
        <div style={{ fontSize: 10.5, color: C.textSoft }}>
          {[config.etablissementAdresse, config.etablissementTels].filter(Boolean).join(" · ")}
        </div>
        <div style={{ fontSize: 10.5, letterSpacing: 3, color: C.textSoft, marginTop: 18 }}>ANNÉE SCOLAIRE {anneeChoisie}</div>
        <div className="f-display" style={{ fontSize: 36, fontWeight: 700, color: C.ink, margin: "18px 0 6px", letterSpacing: 4 }}>SATISFECIT</div>
        <div style={{ width: 110, height: 2, background: C.brass, margin: "0 auto 26px" }} />
        <div style={{ fontSize: 12.5, color: C.textSoft }}>Ce prix d'excellence est décerné à</div>
        <div className="f-display" style={{ fontSize: 25, fontWeight: 700, margin: "8px 0 6px", textTransform: "uppercase" }}>{r.student.prenoms} {r.student.nom}</div>
        <div className="f-mono" style={{ fontSize: 11.5, color: C.textSoft, marginBottom: 18 }}>Matricule : {r.student.matricule}</div>
        <div style={{ fontSize: 13, lineHeight: 1.9, maxWidth: 620, margin: "0 auto", color: C.text }}>
          Élève de la classe <b>{classeR?.nom}</b>, classé <b>{r.rang}{r.rang === 1 ? "er" : "e"}</b>, Moyenne Générale de <b>{r.moyenne.toFixed(2)} / {bareme}</b>, pour son brillant parcours académique au cours de l'année scolaire : <b>{anneeChoisie}</b>.
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 60 }}>
          <div style={{ fontSize: 10.5, color: C.textSoft }}>Fait le {new Date().toLocaleDateString("fr-FR")}</div>
          <div style={{ textAlign: "center", fontSize: 11, color: C.textSoft }}>
            <div style={{ width: 170, borderTop: `1px solid ${C.text}`, marginBottom: 4 }} />
            Le Chef d'établissement
          </div>
        </div>
      </div>
    );

    if (satisfecitView) {
      return (
        <div>
          <style>{`@media print { @page { size: A4 landscape; } }`}</style>
          <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <Btn kind="ghost" onClick={() => setSatisfecitView(false)}><X size={13} /> Fermer l'aperçu</Btn>
            <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer les satisfécits</Btn>
          </div>
          {!top3.length && <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucun élève classé (moyenne annuelle manquante) pour cette classe.</div></Card>}
          {top3.map((r, i) => (
            <div key={r.student.id}>
              <div className="no-print" style={{ marginBottom: 6 }}>
                <Btn kind="brass" onClick={() => envoyerWhatsApp(r.student.telephone, `Satisfécit — ${config.etablissement}\nToutes nos félicitations à ${r.student.prenoms} ${r.student.nom}, classé(e) ${r.rang}${r.rang === 1 ? "er" : "e"} avec une moyenne de ${r.moyenne.toFixed(2)} / ${bareme} pour l'année scolaire ${anneeChoisie}.`)}>Envoyer par WhatsApp — {r.student.prenoms} {r.student.nom}</Btn>
              </div>
              <div className="print-page" style={{ pageBreakAfter: i < top3.length - 1 ? "always" : "auto", marginBottom: 16 }}>
                {renderSatisfecitEleve(r)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div>
        <div className="f-display no-print" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Résultats</div>
        <div className="no-print" style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Classement imprimable de la classe, par trimestre, semestre ou en annuel. Seuls les élèves passés à la comptabilité y figurent.</div>

        <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={resultatClasse} onChange={e => { setResultatClasse(e.target.value); setResultatPeriode(""); }}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <Select value={anneeChoisie} onChange={e => setResultatAnnee(e.target.value)}>{anneesDisponibles.map(a => <option key={a} value={a}>{a}</option>)}</Select>
          <Select value={periodeChoisie} onChange={e => setResultatPeriode(e.target.value)}>
            {periodesClasse.map(p => <option key={p} value={p}>{p}</option>)}
            <option value="ANNUEL">Annuel (moyenne des périodes)</option>
          </Select>
          <Select value={resultatTri} onChange={e => setResultatTri(e.target.value)}><option value="rang">Trier par rang</option><option value="prenoms">Trier par prénoms (A → Z)</option></Select>
          <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
          {periodeChoisie === "ANNUEL" && !estGrandeSection && (
            <Btn kind="brass" onClick={() => setSatisfecitView(true)}><Award size={13} /> Générer les satisfécits (Top 3)</Btn>
          )}
          {periodeChoisie === "ANNUEL" && estGrandeSection && (
            <Btn kind="brass" onClick={() => setAttestationView(true)}><Award size={13} /> Générer les attestations (admis)</Btn>
          )}
        </div>

        {anneeChoisie !== config.anneeScolaire && (
          <div className="no-print" style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Année archivée : notes{classesAlors ? " et classes" : ""} de {anneeChoisie}{classesAlors ? "" : ", mais la liste des élèves reflète leur classe actuelle"}.</div>
        )}

        <Card className="print-area">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
            <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700 }}>
              <div>{config.etablissement}</div>
              {config.etablissementAdresse && <div>{config.etablissementAdresse}</div>}
              {config.etablissementTels && <div>TÉLS : {config.etablissementTels}</div>}
              {config.ire && <div>IRE : {config.ire}</div>}
              {config.dpe && <div>DPE : {config.dpe}</div>}
            </div>
            <div style={{ width: 60, height: 60, borderRadius: "50%", border: `2px solid ${C.brass}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={26} color={C.brass} />}
            </div>
            <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700, textAlign: "right" }}>
              <div>RÉPUBLIQUE DE GUINÉE</div>
              <div style={{ fontWeight: 400, fontSize: 10.5 }}>Travail – Justice – Solidarité</div>
            </div>
          </div>

          <div className="f-display" style={{ textAlign: "center", fontWeight: 700, fontSize: 17, color: C.text, margin: "14px 0 2px", textTransform: "uppercase" }}>
            Rapport du {periodeChoisie === "ANNUEL" ? "Bilan Annuel" : periodeChoisie}
          </div>
          <div style={{ textAlign: "center", fontSize: 12, fontWeight: 700, marginBottom: 2 }}>Année Scolaire : {anneeChoisie}</div>
          <div style={{ textAlign: "center", fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Classe : {classeR?.nom}</div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, border: `1px solid ${C.text}` }}>
            <thead><tr>
              {["Rang", "Prénoms et Nom", "Matricule", "Moyenne Générale", "Appréciation"].map(h => (
                <th key={h} style={{ background: C.ink, color: "#fff", padding: "7px 8px", textAlign: h === "Prénoms et Nom" ? "left" : "center", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {lignesResultats.map(r => {
                const rang = r.moyenne != null ? resultats.filter(x => x.moyenne != null && x.moyenne > r.moyenne).length + 1 : null;
                const exaequo = r.moyenne != null && resultats.filter(x => x.moyenne === r.moyenne).length > 1;
                return (
                  <tr key={r.student.id}>
                    <td style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, border: `1px solid ${C.line}` }}>{rang != null ? `${rang}${rang === 1 ? "er" : "e"}${exaequo ? " exo" : ""}` : "—"}</td>
                    <td style={{ padding: "6px 8px", fontWeight: 600, border: `1px solid ${C.line}` }}>{r.student.prenoms} {r.student.nom}</td>
                    <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{r.student.matricule}</td>
                    <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, border: `1px solid ${C.line}` }}>{r.moyenne != null ? r.moyenne.toFixed(2) : "—"} / {bareme}</td>
                    <td style={{ padding: "6px 8px", border: `1px solid ${C.line}` }}>{appreciationGenerale(r.moyenne, bareme)}</td>
                  </tr>
                );
              })}
              {!resultats.length && <tr><td style={{ textAlign: "center", color: C.textSoft, padding: 10, border: `1px solid ${C.line}` }} colSpan={5}>Aucun élève passé à la comptabilité dans cette classe.</td></tr>}
            </tbody>
          </table>

          <div className="insecable"><div className="f-display" style={{ fontWeight: 700, fontSize: 13, margin: "20px 0 8px" }}>Statistiques de la classe</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, border: `1px solid ${C.text}` }}>
            <thead><tr>
              {["", "Garçons", "Filles", "Total"].map(h => (
                <th key={h} style={{ background: C.ink, color: "#fff", padding: "7px 8px", textAlign: "center", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              <tr>
                <td style={{ padding: "6px 8px", fontWeight: 700, border: `1px solid ${C.line}` }}>Effectif</td>
                <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{garcons.length}</td>
                <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{filles.length}</td>
                <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, border: `1px solid ${C.line}` }}>{eleves.length}</td>
              </tr>
              <tr>
                <td style={{ padding: "6px 8px", fontWeight: 700, border: `1px solid ${C.line}` }}>Taux d'admission</td>
                <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{tauxG}%</td>
                <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{tauxF}%</td>
                <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, border: `1px solid ${C.line}` }}>{tauxTotal}%</td>
              </tr>
            </tbody>
          </table></div>
        </Card>
      </div>
    );
  };

  /* ----- Statistiques des saisies (repérer les notes manquantes ou à 0) ----- */
  const renderStatSaisies = () => {
    const niveauStat = niveauDe(statSaisieClasse);
    const matieres = matieresConfig[niveauStat] || [];
    const periodesClasse = configNiveau(niveauStat).periodes;
    const periodeChoisie = statSaisiePeriode || periodesClasse[0] || "";
    const eleves = students.filter(s => s.classeId === statSaisieClasse && eligiblePourListes(s)).sort(parPrenoms);

    const analyse = eleves.map(s => {
      const problemes = matieres.map(m => {
        const n = valeurNote(notes, s.id, m.id, periodeChoisie);
        if (n == null) return { matiere: m.nom, etat: "manquante" };
        if (n === 0) return { matiere: m.nom, etat: "à 0" };
        return null;
      }).filter(Boolean);
      return { student: s, problemes };
    });
    const complets = analyse.filter(a => !a.problemes.length);
    const incomplets = analyse.filter(a => a.problemes.length);

    return (
      <div>
        <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Statistiques des saisies</div>
        <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Repère les élèves dont toutes les notes de la période sont saisies et différentes de zéro dans toutes les matières.</div>

        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={statSaisieClasse} onChange={e => { setStatSaisieClasse(e.target.value); setStatSaisiePeriode(""); }}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <Select value={periodeChoisie} onChange={e => setStatSaisiePeriode(e.target.value)}>{periodesClasse.map(p => <option key={p} value={p}>{p}</option>)}</Select>
        </div>

        {!matieres.length ? (
          <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucune matière configurée pour ce niveau (menu Classes → Configuration pédagogique et financière par niveau).</div></Card>
        ) : !periodeChoisie ? (
          <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucune période configurée pour ce niveau.</div></Card>
        ) : (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, marginBottom: 16 }}>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.sage, fontWeight: 600 }}>{complets.length}</div><div style={{ fontSize: 11, color: C.textSoft }}>élèves avec saisie complète</div></Card>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.rose, fontWeight: 600 }}>{incomplets.length}</div><div style={{ fontSize: 11, color: C.textSoft }}>élèves avec au moins un problème</div></Card>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.ink, fontWeight: 600 }}>{eleves.length}</div><div style={{ fontSize: 11, color: C.textSoft }}>effectif de la classe</div></Card>
            </div>

            <div className="f-display" style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Élèves avec des notes manquantes ou à 0</div>
            {!incomplets.length ? (
              <Card><div style={{ fontSize: 12.5, color: C.sage, fontWeight: 600 }}>Aucun problème — toutes les notes sont saisies et différentes de zéro pour cette période.</div></Card>
            ) : incomplets.map(a => (
              <Card key={a.student.id}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{a.student.prenoms} {a.student.nom} <span className="f-mono" style={{ fontWeight: 400, fontSize: 11, color: C.textSoft }}>({a.student.matricule})</span></div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  {a.problemes.map((p, i) => (
                    <Pill_ key={i} text={`${p.matiere} : ${p.etat}`} color={p.etat === "manquante" ? C.brass : C.rose} bg={p.etat === "manquante" ? C.brassSoft : C.roseSoft} />
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  };

  /* ----- Bulletin (au choix du responsable) ----- */
  const renderBulletinEleve = (studentId) => {
    const eleve = students.find(s => s.id === studentId);
    if (!eleve) return null;
    const classeId = eleve.classeId;
    const classeEleve = classes.find(c => c.id === classeId);
    const niveauEleve = niveauDe(classeId);
    const bareme = configNiveau(niveauEleve).bareme;
    const periodesClasse = configNiveau(niveauEleve).periodes;
    const estAnnuel = bulTrimestre === "ANNUEL";
    const matieres = matieresConfig[niveauEleve] || [];
    const noteOf = (matiereId) => noteDe(studentId, matiereId, bulTrimestre);
    let sommeCoef = 0, sommePondere = 0;
    matieres.forEach(m => { const n = noteOf(m.id); if (n != null) { sommeCoef += Number(m.coef); sommePondere += n * Number(m.coef); } });
    const moyenne = sommeCoef ? moyenneJuste(sommePondere / sommeCoef) : null;

    return (
      <Card className="bulletin">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
          <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700 }}>
            <div>{config.etablissement}</div>
            {config.etablissementAdresse && <div>{config.etablissementAdresse}</div>}
            {config.etablissementTels && <div>TÉLS : {config.etablissementTels}</div>}
            {config.ire && <div>IRE : {config.ire}</div>}
            {config.dpe && <div>DPE : {config.dpe}</div>}
          </div>
          <div style={{ width: 60, height: 60, borderRadius: "50%", border: `2px solid ${C.brass}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={26} color={C.brass} />}
          </div>
          <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700, textAlign: "right" }}>
            <div>RÉPUBLIQUE DE GUINÉE</div>
            <div style={{ fontWeight: 400, fontSize: 10.5 }}>Travail – Justice – Solidarité</div>
          </div>
        </div>

        <div className="f-display" style={{ textAlign: "center", fontWeight: 700, fontSize: 17, color: C.text, margin: "14px 0 2px", textTransform: "uppercase" }}>Bulletin de notes — {estAnnuel ? "Annuel" : bulTrimestre}</div>
        {config.anneeScolaire && <div style={{ textAlign: "center", fontSize: 12, fontWeight: 700, marginBottom: 12 }}>Année Scolaire : {config.anneeScolaire}</div>}

        <div style={{ border: `1px solid ${C.text}`, padding: 10, marginBottom: 12, fontSize: 12.5 }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
            <span><b>NOM ET PRÉNOMS :</b> {eleve.nom} {eleve.prenoms}</span>
            <span><b>CLASSE :</b> {classeEleve?.nom}</span>
          </div>
          <div style={{ marginTop: 4 }}><b>MATRICULE :</b> <span className="f-mono">{eleve.matricule}</span></div>
          <div style={{ marginTop: 4 }}><b>DATE ET LIEU DE NAISSANCE :</b> {dateFr(eleve.naissance)}{eleve.lieuNaissance ? ` à ${eleve.lieuNaissance}` : ""}</div>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, border: `1px solid ${C.text}` }}>
          <thead><tr>
            {["Matière", ...(estAnnuel ? periodesClasse : []), estAnnuel ? "Moyenne" : "Moy", "Coeff", "Moy Coeff", "Rang", "Appréciation"].map((h, i) => (
              <th key={h + i} style={{ background: C.ink, color: "#fff", padding: "7px 8px", textAlign: (i === 0 || h === "Appréciation") ? "left" : "center", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {matieres.map(m => {
              const n = noteOf(m.id);
              return (
                <tr key={m.id}>
                  <td style={{ padding: "6px 8px", fontWeight: 600, border: `1px solid ${C.line}` }}>{m.nom}</td>
                  {estAnnuel && periodesClasse.map(per => {
                    const val = valeurNote(notes, studentId, m.id, per);
                    return <td key={per} className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}`, color: C.textSoft }}>{val != null ? val : "—"}</td>;
                  })}
                  <td style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>
                    {estAnnuel
                      ? <span className="f-mono" style={{ fontWeight: 700 }}>{n != null ? n.toFixed(1).replace(/\.0$/, "") : "—"}</span>
                      : <input type="number" min="0" max={bareme} step="0.5" value={n ?? ""} placeholder="—"
                          onChange={e => setNote(studentId, m.id, bulTrimestre, e.target.value, bareme)}
                          style={{ width: 50, textAlign: "center", padding: "3px 4px", borderRadius: 6, border: `1px solid ${C.line}`, fontSize: 12.5 }} />}
                  </td>
                  <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{m.coef}</td>
                  <td className="f-mono" style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{n != null ? (n * m.coef).toFixed(1).replace(/\.0$/, "") : "—"}</td>
                  <td style={{ padding: "6px 8px", textAlign: "center", whiteSpace: "nowrap", border: `1px solid ${C.line}` }}>{rangMatiere(m.id, bulTrimestre, studentId)}</td>
                  <td style={{ padding: "6px 8px", border: `1px solid ${C.line}` }}>{mention(n, bareme)}</td>
                </tr>
              );
            })}
            <tr style={{ background: C.ink, color: "#fff", fontWeight: 700 }}>
              <td style={{ padding: "7px 8px", border: `1px solid ${C.ink}` }}>TOTAL</td>
              {estAnnuel && periodesClasse.map(per => <td key={per} style={{ border: `1px solid ${C.ink}` }}></td>)}
              <td style={{ border: `1px solid ${C.ink}` }}></td>
              <td className="f-mono" style={{ padding: "7px 8px", textAlign: "center", border: `1px solid ${C.ink}` }}>{sommeCoef}</td>
              <td className="f-mono" style={{ padding: "7px 8px", textAlign: "center", border: `1px solid ${C.ink}` }}>{sommePondere.toFixed(1).replace(/\.0$/, "")}</td>
              <td style={{ border: `1px solid ${C.ink}` }}></td><td style={{ border: `1px solid ${C.ink}` }}></td>
            </tr>
          </tbody>
        </table>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginTop: 10 }}>
          <tbody><tr>
            <td style={{ background: C.ink, color: "#fff", fontWeight: 700, padding: "8px 10px" }}>MOYENNE</td>
            <td className="f-mono" style={{ padding: "8px 10px", border: `1px solid ${C.line}`, fontWeight: 700 }}>{moyenne != null ? moyenne.toFixed(2) : "—"} / {bareme}</td>
            <td style={{ background: C.ink, color: "#fff", fontWeight: 700, padding: "8px 10px" }}>RANG</td>
            <td className="f-mono" style={{ padding: "8px 10px", border: `1px solid ${C.line}`, fontWeight: 700 }}>{rangGeneral(studentId, classeId, bulTrimestre)}</td>
            <td style={{ background: C.ink, color: "#fff", fontWeight: 700, padding: "8px 10px" }}>APPRÉCIATION</td>
            <td style={{ padding: "8px 10px", border: `1px solid ${C.line}`, fontWeight: 700 }}>{appreciationGenerale(moyenne, bareme)}</td>
          </tr></tbody>
        </table>

        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: C.text, marginBottom: 4 }}>Conduite et recommandations de suivi</div>
          <textarea value={getConduite(studentId, bulTrimestre)} onChange={e => setConduiteTexte(studentId, bulTrimestre, e.target.value)}
            placeholder="Remarques sur la conduite de l'élève, recommandations…" rows={2}
            style={{ width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 6, padding: 8, fontSize: 12.5, fontFamily: "'Public Sans',sans-serif", resize: "vertical" }} />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 30 }}>
          <div style={{ textAlign: "center", fontSize: 11, color: C.textSoft }}>
            <div style={{ width: 180, borderTop: `1px solid ${C.text}`, marginBottom: 4 }} />
            Signature du chef d'établissement
          </div>
        </div>

        <div className="no-print" style={{ marginTop: 14, display: "flex", gap: 8 }}>
          {!enRegle(eleve) && <Pill_ text="Pas encore en règle" color={C.rose} bg={C.roseSoft} />}
          <Btn kind="ghost" onClick={() => imprimerUnBulletin(studentId)}><Printer size={13} /> Imprimer ce bulletin</Btn>
          <Btn kind="brass" onClick={() => (enRegle(eleve) || window.confirm(`Cet élève n'est pas encore en règle (il faut ${seuilBulletin.texte}).\n\nEnvoyer quand même son bulletin ?`)) && envoyerWhatsApp(eleve.telephone, `Bulletin de notes — ${config.etablissement}\nÉlève : ${eleve.prenoms} ${eleve.nom}\nClasse : ${classeEleve?.nom}\nPériode : ${estAnnuel ? "Annuel" : bulTrimestre}\nMoyenne : ${moyenne != null ? moyenne.toFixed(2) : "—"} / ${bareme}\nRang : ${rangGeneral(studentId, classeId, bulTrimestre)}\nAppréciation : ${appreciationGenerale(moyenne, bareme)}`)}>Envoyer par WhatsApp</Btn>
        </div>
      </Card>
    );
  };

  const etatPaiements = () => actu.etat === "echec" ? <b style={{ color: C.rose }}>Pas de connexion : les derniers paiements ne sont peut-être pas pris en compte.</b> : actu.le ? `Paiements à jour à ${actu.le.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.` : "";
  const renderImpressionTousBulletins = () => {
    const attente = printAllView === "attente", tout = printAllView === "tout";
    const classe = students.filter(s => s.classeId === bulClasse && eligiblePourListes(s)).sort(parPrenoms);
    const bons = attente ? [] : classe.filter(enRegle), autres = printAllView === "regle" ? [] : classe.filter(s => !enRegle(s));
    const total = bons.length + autres.length, nomClasse = classes.find(c => c.id === bulClasse)?.nom, periode = bulTrimestre === "ANNUEL" ? "Bulletin annuel" : bulTrimestre;
    const separation = tout && bons.length > 0 && autres.length > 0; // feuille entre les deux paquets, pour les séparer facilement après l'impression
    const page = (contenu, cle, derniere) => <div key={cle} className="print-page" style={{ pageBreakAfter: derniere ? "auto" : "always" }}>{contenu}</div>;
    return (
      <div>
        <div className="no-print" style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Btn kind="ghost" onClick={() => setPrintAllView("")}><X size={13} /> Fermer l'aperçu</Btn>
            {total > 0 && <Btn onClick={imprimerCategorie} style={attente ? { background: C.rose } : undefined}><Printer size={13} /> {verifPaie ? "Vérification des derniers paiements…" : `Imprimer ${total === 1 ? "le bulletin" : `les ${total} bulletins`} — ${attente ? "PAS ENCORE en règle" : tout ? "toute la classe" : "élèves en règle"}`}</Btn>}
          </div>
          <div style={{ fontSize: 12, color: attente ? C.rose : C.textSoft, marginTop: 8 }}>{nomClasse} — {periode}. {tout ? `D'abord les élèves en règle (${bons.length}), puis ${separation ? "une feuille de séparation et " : ""}ceux qui n'ont pas encore payé ${seuilBulletin.texte} (${autres.length}).` : attente ? `Seulement les élèves qui n'ont pas encore payé ${seuilBulletin.texte}.` : `Seulement les élèves qui ont payé ${seuilBulletin.texte} (et les boursiers en règle).`} {etatPaiements()}</div>
        </div>
        {!total && <Card className="no-print"><div style={{ textAlign: "center", color: C.textSoft, padding: 20 }}>{attente ? "Tous les élèves de cette classe sont en règle : aucun bulletin dans cette catégorie." : tout ? "Aucun élève dans cette classe." : "Aucun élève en règle dans cette classe pour le moment."}</div></Card>}
        {bons.map((s, i) => page(renderBulletinEleve(s.id), s.id, i === bons.length - 1 && !autres.length))}
        {separation && page(<Card className="separation" style={{ padding: 40, background: "#fff" }}>
          <div style={{ fontWeight: 700, fontSize: 12.5 }}>{config.etablissement}</div>
          <div className="f-display" style={{ fontSize: 24, fontWeight: 700, textAlign: "center", margin: "36px 0 8px" }}>BULLETINS À PART</div>
          <div style={{ textAlign: "center", fontSize: 14, marginBottom: 24 }}>{nomClasse} — {periode} — {config.anneeScolaire}</div>
          <div style={{ fontSize: 13, marginBottom: 12 }}>Les <b>{autres.length}</b> bulletin(s) qui suivent sont à garder à part :</div>
          <div style={{ columns: autres.length > 25 ? 2 : 1, fontSize: 12, lineHeight: 1.75 }}>{autres.map((s, i) => <div key={s.id}>{i + 1}. {s.prenoms} {s.nom} <span className="f-mono" style={{ fontSize: 10.5, color: C.textSoft }}>({s.matricule})</span></div>)}</div>
        </Card>, "separation", false)}
        {autres.map((s, i) => page(renderBulletinEleve(s.id), s.id, i === autres.length - 1))}
      </div>
    );
  };

  const renderListeAnnuelleNotes = () => {
    if (!classes.length) return <Card><div style={{ textAlign: "center", color: C.textSoft, padding: 20 }}>Aucune classe n'existe encore.</div></Card>;
    const classeListe = classes.find(c => c.id === bulClasse) || classes[0];
    const niveauListe = niveauDe(classeListe.id);
    const matieresListe = matieresConfig[niveauListe] || [];
    const elevesListe = students.filter(s => s.classeId === classeListe.id && eligiblePourListes(s)).sort(parPrenoms);
    return (
      <div>
        <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={classeListe.id} onChange={e => setBulClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <Btn kind="ghost" onClick={() => setListeAnnuelleView(false)}><X size={13} /> Retour au bulletin</Btn>
          <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
          <Btn kind="ghost" onClick={() => exportCSV(
            `notes-annuelles-${classeListe.nom}.csv`,
            ["N°", "Prénoms et Nom", "Sexe", "Matricule", ...matieresListe.map(m => m.nom)],
            elevesListe.map((s, i) => [i + 1, `${s.prenoms} ${s.nom}`, s.sexe, s.matricule, ...matieresListe.map(m => { const n = noteDe(s.id, m.id, "ANNUEL"); return n != null ? n.toFixed(2) : ""; })])
          )}><Download size={13} /> Exporter vers Excel</Btn>
        </div>

        <style>{`@media print { @page { size: A4 landscape; } }`}</style>
        <Card className="print-area">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
            <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700 }}>
              <div>{config.etablissement}</div>
              {config.etablissementAdresse && <div>{config.etablissementAdresse}</div>}
              {config.etablissementTels && <div>TÉLS : {config.etablissementTels}</div>}
              {config.ire && <div>IRE : {config.ire}</div>}
              {config.dpe && <div>DPE : {config.dpe}</div>}
            </div>
            <div style={{ width: 58, height: 58, borderRadius: "50%", border: `2px solid ${C.brass}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={24} color={C.brass} />}
            </div>
            <div style={{ fontSize: 11.5, lineHeight: 1.7, fontWeight: 700, textAlign: "right" }}>
              <div>RÉPUBLIQUE DE GUINÉE</div>
              <div style={{ fontWeight: 400, fontSize: 10.5 }}>Travail – Justice – Solidarité</div>
              <div style={{ fontWeight: 400, fontSize: 10.5 }}>Année scolaire : {config.anneeScolaire}</div>
            </div>
          </div>

          <div className="f-display" style={{ textAlign: "center", fontWeight: 700, fontSize: 20, color: C.text, margin: "18px 0 14px", textTransform: "uppercase" }}>
            Notes annuelles — {classeListe.nom}
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", border: `1.5px solid ${C.ink}` }}>
            <thead><tr>
              <th style={{ background: C.ink, color: "#fff", padding: "7px 8px", fontSize: 10.5, textTransform: "uppercase", border: `1px solid ${C.ink}`, width: 36 }}>N°</th>
              <th style={{ background: C.ink, color: "#fff", padding: "7px 8px", fontSize: 10.5, textTransform: "uppercase", border: `1px solid ${C.ink}`, textAlign: "left" }}>Prénoms et Nom</th>
              <th style={{ background: C.ink, color: "#fff", padding: "7px 8px", fontSize: 10.5, textTransform: "uppercase", border: `1px solid ${C.ink}`, width: 55 }}>Sexe</th>
              <th style={{ background: C.ink, color: "#fff", padding: "7px 8px", fontSize: 10.5, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>Matricule</th>
              {matieresListe.map(m => <th key={m.id} style={{ background: C.ink, color: "#fff", padding: "7px 3px", fontSize: matieresListe.length > 10 ? 8 : 10, overflowWrap: "anywhere", textTransform: matieresListe.length > 10 ? "none" : "uppercase", border: `1px solid ${C.ink}` }}>{m.nom}</th>)}
            </tr></thead>
            <tbody>
              {elevesListe.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, textAlign: "center" }}>{i + 1}</td>
                  <td style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, fontWeight: 600, whiteSpace: "nowrap" }}>{s.prenoms} {s.nom}</td>
                  <td style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, textAlign: "center" }}>{s.sexe}</td>
                  <td className="f-mono" style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, textAlign: "center" }}>{s.matricule}</td>
                  {matieresListe.map(m => {
                    const n = noteDe(s.id, m.id, "ANNUEL");
                    return <td key={m.id} className="f-mono" style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, textAlign: "center" }}>{n != null ? n.toFixed(2) : "—"}</td>;
                  })}
                </tr>
              ))}
              {!elevesListe.length && <tr><td colSpan={4 + matieresListe.length} style={{ padding: 20, textAlign: "center", color: C.textSoft, border: `1px solid ${C.line}` }}>Aucun élève dans cette classe.</td></tr>}
              {elevesListe.length > 0 && !matieresListe.length && <tr><td colSpan={4} style={{ padding: 10, textAlign: "center", color: C.textSoft, border: `1px solid ${C.line}` }}>Aucune matière configurée pour ce niveau (menu Classes).</td></tr>}
            </tbody>
          </table>
          <div style={{ marginTop: 14, fontSize: 11, fontWeight: 700 }}>Effectif : {elevesListe.length} élève(s)</div>
        </Card>
      </div>
    );
  };

  const renderBulletin = () => {
    if (printAllView) return renderImpressionTousBulletins();
    if (listeAnnuelleView) return renderListeAnnuelleNotes();

    const niveauBul = niveauDe(bulClasse);
    const matieres = matieresConfig[niveauBul] || [];
    const classeBul = classes.find(c => c.id === bulClasse);
    const periodesClasse = configNiveau(niveauBul).periodes;
    const classeEleves = students.filter(s => s.classeId === bulClasse && eligiblePourListes(s)).sort(parPrenoms);
    const enAttente = classeEleves.filter(s => !enRegle(s));
    const classement = classementClasse(bulClasse, bulTrimestre);

    return (
      <div>
        <div className="f-display no-print" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Bulletin — configuration du responsable</div>
        <div className="no-print" style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Bulletin par trimestre, calculé automatiquement à partir des matières et coefficients configurés pour chaque classe (menu Classes).</div>

        <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={bulClasse} onChange={e => { setBulClasse(e.target.value); setBulEleve(""); setBulTrimestre(configNiveau(niveauDe(e.target.value)).periodes[0] || "ANNUEL"); }}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <Select value={bulTrimestre} onChange={e => setBulTrimestre(e.target.value)}>
            {periodesClasse.map(t => <option key={t} value={t}>{t}</option>)}
            <option value="ANNUEL">Bulletin annuel (moyenne des périodes)</option>
          </Select>
          <Select value={bulEleve} onChange={e => setBulEleve(e.target.value)}><option value="">Voir un bulletin individuel…</option>{classeEleves.map(s => <option key={s.id} value={s.id}>{nomMat(s)}</option>)}</Select>
          <Btn kind="ghost" onClick={() => setListeAnnuelleView(true)}><ListOrdered size={13} /> Liste annuelle des notes</Btn>
        </div>

        <Pliable key="pl-Configuration de l'établissement" titre="Configuration de l'établissement" className="no-print">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 4 }}>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>Nom de l'établissement</div>
              <Input value={config.etablissement} onChange={e => setConfig({ ...config, etablissement: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>Adresse (ex : SIS À SENKEFARA)</div>
              <Input value={config.etablissementAdresse} onChange={e => setConfig({ ...config, etablissementAdresse: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>Téléphones</div>
              <Input value={config.etablissementTels} onChange={e => setConfig({ ...config, etablissementTels: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>E-mail</div>
              <Input value={config.etablissementEmail || ""} onChange={e => setConfig({ ...config, etablissementEmail: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>Année scolaire</div>
              <div style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${C.line}`, fontSize: 13, background: C.paper, color: C.text }}>{config.anneeScolaire}</div>
              <div style={{ fontSize: 10, color: C.textSoft, marginTop: 2 }}>Modifiable dans le menu Classes</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>IRE</div>
              <Input value={config.ire} onChange={e => setConfig({ ...config, ire: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>DPE</div>
              <Input value={config.dpe} onChange={e => setConfig({ ...config, dpe: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 4 }}>Titre et nom du/de la responsable (ex : La Directrice Fanta Kaba)</div>
              <Input value={config.responsable || ""} onChange={e => setConfig({ ...config, responsable: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
          </div>
          <div style={{ fontSize: 10.5, color: C.textSoft, marginTop: 10 }}>Le barème, les matières/coefficients et les trimestres/semestres de chaque classe se configurent dans le menu <b>Classes</b>, bloc « Configuration pédagogique et financière par niveau ».</div>
        </Pliable>

        <Card className="no-print" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Imprimer les bulletins — {classeBul?.nom || ""} ({bulTrimestre === "ANNUEL" ? "Annuel" : bulTrimestre})</div>
          <div style={{ fontSize: 12, color: C.textSoft, marginBottom: 10, lineHeight: 1.5 }}>En règle = a payé <b>{seuilBulletin.texte}</b>. Dès qu'un paiement est enregistré à la comptabilité, l'élève change de catégorie tout seul. {etatPaiements()}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn onClick={() => setPrintAllView("regle")}><Printer size={13} /> Bulletins des élèves en règle ({classeEleves.length - enAttente.length})</Btn>
            {enAttente.length > 0 && <Btn onClick={() => setPrintAllView("attente")} style={{ background: C.rose }}><Printer size={13} /> À part : pas encore en règle ({enAttente.length})</Btn>}
            {enAttente.length > 0 && enAttente.length < classeEleves.length && <Btn kind="ghost" onClick={() => setPrintAllView("tout")}><Printer size={13} /> Toute la classe en une fois, rangée par catégorie ({classeEleves.length})</Btn>}
          </div>
          {classeEleves.length > 0 && !enAttente.length && <div style={{ fontSize: 12, color: C.sage, fontWeight: 700, marginTop: 8 }}>Tous les élèves de cette classe sont en règle.</div>}
          {enAttente.length > 0 && <div style={{ fontSize: 12, marginTop: 10, lineHeight: 1.6 }}><b style={{ color: C.rose }}>Pas encore en règle :</b> {enAttente.map((s, i) => <span key={s.id}>{i > 0 && ", "}{s.prenoms} {s.nom} <span className="f-mono" style={{ fontSize: 10.5, color: C.textSoft }}>({s.matricule})</span></span>)}</div>}
          {!Number(configNiveau(niveauBul).fraisAnnuel) && <div style={{ fontSize: 12, color: C.rose, fontWeight: 700, marginTop: 8 }}>⚠ Les frais de scolarité du niveau {niveauBul} ne sont pas configurés (menu Classes) : la règle ne peut pas s'appliquer, ces élèves sont comptés en règle (sauf les boursiers, jugés sur leur propre montant).</div>}
        </Card>

        <Pliable key="pl-classement" className="no-print" titre={`Classement — ${classes.find(c => c.id === bulClasse)?.nom || ""} (${bulTrimestre === "ANNUEL" ? "Annuel" : bulTrimestre})`}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><Th>Rang</Th><Th>Élève</Th><Th>Moyenne</Th><Th>Mention</Th></tr></thead>
            <tbody>
              {classement.map((c, i) => {
                const rangReel = c.moyenne != null ? classement.filter(x => x.moyenne != null && x.moyenne > c.moyenne).length + 1 : null;
                const exaequo = c.moyenne != null && classement.filter(x => x.moyenne === c.moyenne).length > 1;
                return (
                  <tr key={c.student.id} onClick={() => setBulEleve(c.student.id)} style={{ cursor: "pointer" }}>
                    <Td style={{ fontWeight: 700 }}>{rangReel != null ? `${rangReel}${rangReel === 1 ? "er" : "e"}${exaequo ? " exo" : ""}` : "—"}</Td>
                    <Td style={{ fontWeight: 600 }}>{c.student.prenoms} {c.student.nom}<div className="f-mono" style={{ fontWeight: 400, fontSize: 10.5, color: C.textSoft }}>Matricule : {c.student.matricule}</div></Td>
                    <Td className="f-mono">{c.moyenne != null ? c.moyenne.toFixed(2) : "—"}</Td>
                    <Td><Pill_ text={mention(c.moyenne, configNiveau(niveauBul).bareme)} color={c.moyenne >= 12 ? C.sage : c.moyenne >= 10 ? C.brass : C.rose} bg={c.moyenne >= 12 ? C.sageSoft : c.moyenne >= 10 ? C.brassSoft : C.roseSoft} /></Td>
                  </tr>
                );
              })}
              {!classement.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={4}>Aucun élève dans cette classe.</Td></tr>}
            </tbody>
          </table>
        </Pliable>

        {bulEleve && <div className="print-area">{renderBulletinEleve(bulEleve)}</div>}
      </div>
    );
  };

  /* ----- Comptabilité (inclut désormais Statistiques + Finance) ----- */
  const renderComptabilite = () => {
    const aucunMdp = !config.comptaPassword && !config.comptaSecret;
    const deverrouiller = async () => {
      if (!comptaPwd) return;
      if (Date.now() < comptaBloque) { setComptaErr("Trop d'essais. Attendez une minute."); return; }
      const mdp = comptaPwd; setComptaPwd("");
      if (!(await mdpComptaJuste(mdp))) {
        comptaEssais.current++;
        if (comptaEssais.current >= 5) { comptaEssais.current = 0; setComptaBloque(Date.now() + 60000); setComptaErr("5 essais ratés : attendez une minute."); noter("Comptabilité : 5 mots de passe incorrects"); }
        else setComptaErr("Mot de passe incorrect.");
        return;
      }
      comptaEssais.current = 0; setComptaErr("");
      if (mdp === MDP_CONNU) { setComptaAChanger(true); return; }
      if (config.comptaPassword && chiffrementPossible()) await changerMdpCompta(mdp); // remplace le mot de passe lisible par son empreinte
      setComptaAuthed(true);
    };
    if (!comptaAuthed && (comptaAChanger || aucunMdp)) return (
      <Card style={{ width: 340, margin: "40px auto", textAlign: "center" }}>
        <Lock size={22} color={C.brass} style={{ marginBottom: 8 }} />
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Choisissez un nouveau mot de passe</div>
        <div style={{ fontSize: 12, color: C.textSoft, marginBottom: 12, lineHeight: 1.5 }}>{aucunMdp ? "La comptabilité n'a pas encore de mot de passe." : "L'ancien mot de passe était celui d'origine : d'autres personnes peuvent le connaître. Notez bien le nouveau, il n'est écrit nulle part."}</div>
        <FormMotDePasse bouton="Enregistrer et ouvrir" onValider={async (n) => { await changerMdpCompta(n); noter("Mot de passe de la comptabilité changé"); setComptaAChanger(false); setComptaAuthed(true); return true; }} />
      </Card>
    );
    if (!comptaAuthed) return (
      <Card style={{ width: 320, margin: "40px auto", textAlign: "center" }}>
        <Lock size={22} color={C.brass} style={{ marginBottom: 8 }} />
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Accès Comptabilité</div>
        <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Statistiques, paiements et finances sont réservés au comptable.</div>
        <Input type="password" placeholder="Mot de passe comptabilité" value={comptaPwd} onChange={e => { setComptaPwd(e.target.value); setComptaErr(""); }}
          onKeyDown={e => e.key === "Enter" && deverrouiller()}
          style={{ width: "100%", marginBottom: 8, boxSizing: "border-box" }} />
        {comptaErr && <div style={{ color: C.rose, fontSize: 12, marginBottom: 8 }}>{comptaErr}</div>}
        <Btn style={{ width: "100%", justifyContent: "center" }} onClick={deverrouiller}>Déverrouiller</Btn>
      </Card>
    );

    const recu = recuId ? paiements.find(p => p.id === recuId) : null;
    const totalG = students.filter(s => s.sexe === "M").length, totalF = students.filter(s => s.sexe === "F").length;
    const subtabs = COMPTA_ONGLETS;

    return (
      <div>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600 }}>Comptabilité</div>
          <Btn kind="ghost" onClick={() => { setComptaAuthed(false); setComptaPwd(""); }}><Lock size={13} /> Verrouiller</Btn>
        </div>
        <div className="no-print" style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {COMPTA_GROUPES.map(g => {
              const actif = g.onglets.includes(compTab);
              const unique = g.onglets.length === 1;
              const nomOnglet = (k) => (subtabs.find(([x]) => x === k) || [])[1];
              return (
                <Btn key={g.k} kind={actif ? "primary" : "ghost"} onClick={() => { if (unique) { setCompTab(g.onglets[0]); setComptaGroupe(""); } else setComptaGroupe(comptaGroupe === g.k ? "" : g.k); }}>
                  {g.label}{actif && !unique ? ` — ${nomOnglet(compTab)}` : ""}
                  {!unique && <ChevronDown size={13} style={{ transition: "transform .2s", transform: comptaGroupe === g.k ? "rotate(180deg)" : "none" }} />}
                </Btn>
              );
            })}
          </div>
          {COMPTA_GROUPES.filter(g => g.k === comptaGroupe).map(g => (
            <div key={g.k} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, padding: "8px 10px", background: C.paperCard, border: `1px solid ${C.line}`, borderRadius: 10 }}>
              {g.onglets.map(k => <Btn key={k} kind={compTab === k ? "primary" : "ghost"} onClick={() => { setCompTab(k); setComptaGroupe(""); }}>{(subtabs.find(([x]) => x === k) || [])[1]}</Btn>)}
            </div>
          ))}
        </div>

        {compTab === "effectifs" && (
          <Card style={{ padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><Th>Classe</Th><Th>Garçons</Th><Th>Filles</Th><Th>Total</Th><Th>Répartition</Th></tr></thead>
              <tbody>
                {classes.map(c => { const st = classStats(c.id); const pct = st.total ? Math.round(st.garcons / st.total * 100) : 0;
                  return (
                    <tr key={c.id}>
                      <Td style={{ fontWeight: 600 }}>{c.nom}</Td><Td>{st.garcons}</Td><Td>{st.filles}</Td><Td className="f-mono">{st.total}</Td>
                      <Td><div style={{ width: 100, height: 8, borderRadius: 4, background: C.roseSoft, overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: C.sage }} /></div></Td>
                    </tr>
                  );
                })}
                <tr><Td style={{ fontWeight: 700 }}>Total général</Td><Td style={{ fontWeight: 700 }}>{totalG}</Td><Td style={{ fontWeight: 700 }}>{totalF}</Td><Td className="f-mono" style={{ fontWeight: 700 }}>{students.length}</Td><Td /></tr>
              </tbody>
            </table>
          </Card>
        )}

        {compTab === "suivi" && (() => {
          let liste = students.filter(s => s.classeId === suiviClasse);
          liste = [...liste].sort((a, b) => {
            if (suiviSort.champ === "prenoms") return parPrenoms(a, b) * suiviSort.dir;
            const va = suiviSort.champ === "reste" ? studentReste(a) : suiviSort.champ === "paye" ? studentPaid(a.id) : a[suiviSort.champ];
            const vb = suiviSort.champ === "reste" ? studentReste(b) : suiviSort.champ === "paye" ? studentPaid(b.id) : b[suiviSort.champ];
            return (typeof va === "number" ? va - vb : String(va).localeCompare(String(vb))) * suiviSort.dir;
          });
          const toggleSuiviSort = (champ) => setSuiviSort(s => s.champ === champ ? { champ, dir: -s.dir } : { champ, dir: 1 });
          return (
            <div>
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <Select value={suiviClasse} onChange={e => setSuiviClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
                <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer la liste</Btn>
              </div>
              <style>{`@media print { @page { size: A4 landscape; } }`}</style>
              <Card className="print-area" style={{ padding: 0, overflowX: "auto" }}>
                <div style={{ padding: 12 }}><EnTeteDoc config={config} titre="Suivi des paiements" sousTitre={`Classe : ${classes.find(c => c.id === suiviClasse)?.nom || ""} — au ${new Date().toLocaleDateString("fr-FR")}`} /></div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr>
                    <Th>N°</Th>
                    <Th sortable onClick={() => toggleSuiviSort("nom")}>Prénoms et Nom</Th>
                    <Th>Matricule</Th>
                    <Th sortable onClick={() => toggleSuiviSort("sexe")}>Sexe</Th>
                    <Th>Parent</Th><Th>Contact</Th>
                    <Th sortable onClick={() => toggleSuiviSort("paye")}>Montant total payé</Th>
                    <Th sortable onClick={() => toggleSuiviSort("reste")}>Montant total restant</Th>
                    <Th>Observations</Th>
                  </tr></thead>
                  <tbody>
                    {liste.map((s, i) => { const paye = studentPaid(s.id); const reste = studentReste(s); const fini = reste <= 0;
                      return (
                        <tr key={s.id}>
                          <Td className="f-mono">{i + 1}</Td>
                          <Td style={{ fontWeight: 600 }}>{s.prenoms} {s.nom}{(s.montantPersonnalise !== undefined && s.montantPersonnalise !== null && s.montantPersonnalise !== "") && <div><Pill_ text="Boursier" color={C.rose} bg={C.roseSoft} /></div>}</Td>
                          <Td className="f-mono" style={{ whiteSpace: "nowrap" }}>{s.matricule}</Td>
                          <Td>{s.sexe}</Td><Td>{s.parent}</Td><Td>{s.telephone}</Td>
                          <Td className="f-mono" style={{ whiteSpace: "nowrap" }}>{fmt(paye)}</Td>
                          <Td className="f-mono" style={{ whiteSpace: "nowrap" }}>{fmt(reste > 0 ? reste : 0)}</Td>
                          <Td><Pill_ text={fini ? "Fini" : "En cours"} color={fini ? C.sage : C.rose} bg={fini ? C.sageSoft : C.roseSoft} /></Td>
                        </tr>
                      );
                    })}
                    {!liste.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={9}>Aucun élève dans cette classe.</Td></tr>}
                  </tbody>
                </table>
              </Card>
            </div>
          );
        })()}

        {compTab === "redevables" && (() => {
          const liste = students.filter(s => s.classeId === redevablesClasse && eligiblePourListes(s) && studentReste(s) > 0).sort(parPrenoms);
          return (
            <div>
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <Select value={redevablesClasse} onChange={e => setRedevablesClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
                <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer la liste</Btn>
              </div>
              <Card className="print-area" style={{ padding: 0, overflowX: "auto" }}>
                <div style={{ padding: 12 }}><EnTeteDoc config={config} titre="Liste des redevables" sousTitre={`Classe : ${classes.find(c => c.id === redevablesClasse)?.nom || ""} — au ${new Date().toLocaleDateString("fr-FR")}`} /></div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr>
                    <Th>N°</Th><Th>Prénoms et Nom</Th><Th>Matricule</Th><Th>Sexe</Th><Th>Parent</Th><Th>Contact</Th><Th>Montant restant</Th>
                  </tr></thead>
                  <tbody>
                    {liste.map((s, i) => (
                      <tr key={s.id}>
                        <Td className="f-mono">{i + 1}</Td>
                        <Td style={{ fontWeight: 600 }}>{s.prenoms} {s.nom}</Td>
                        <Td className="f-mono">{s.matricule}</Td>
                        <Td>{s.sexe}</Td><Td>{s.parent}</Td><Td>{s.telephone}</Td>
                        <Td className="f-mono" style={{ color: C.rose, fontWeight: 700, whiteSpace: "nowrap" }}>{fmt(studentReste(s))}</Td>
                      </tr>
                    ))}
                    {liste.length > 0 && <tr style={{ background: C.paper }}><Td colSpan={6} style={{ fontWeight: 700 }}>Total à recouvrer — {liste.length} élève(s)</Td><Td className="f-mono" style={{ fontWeight: 700, color: C.rose, whiteSpace: "nowrap" }}>{fmt(liste.reduce((t, x) => t + studentReste(x), 0))}</Td></tr>}
                    {!liste.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={7}>Aucun redevable dans cette classe — tous les paiements sont à jour.</Td></tr>}
                  </tbody>
                </table>
              </Card>
            </div>
          );
        })()}

        {compTab === "registre" && (() => {
          const liste = [...students].sort(parPrenoms);
          return (
            <Card>
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <div style={{ fontSize: 11.5, color: C.textSoft, maxWidth: 480 }}>Vue globale de tous les élèves, toutes classes confondues — à exporter régulièrement comme copie de sécurité. En cas de besoin, ré-importez ce fichier pour restaurer les montants payés.</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Btn kind="ghost" onClick={() => exportCSV(
                    "registre-paiements.csv",
                    ["Prénoms et Nom", "Matricule", "Classe", "Parent", "Montant total payé", "Montant total restant"],
                    liste.map(s => [`${s.prenoms} ${s.nom}`, s.matricule, classes.find(c => c.id === s.classeId)?.nom, s.parent, studentPaid(s.id), studentReste(s) > 0 ? studentReste(s) : 0])
                  )}><Download size={13} /> Exporter</Btn>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: `1px solid ${C.line}`, background: "#fff", fontSize: 13, fontWeight: 600, color: C.text, cursor: "pointer" }}>
                    <Download size={13} style={{ transform: "rotate(180deg)" }} /> Importer CSV
                    <input type="file" accept=".csv" style={{ display: "none" }} onChange={e => e.target.files[0] && importRegistreCSV(e.target.files[0])} />
                  </label>
                </div>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>Prénoms et Nom</Th><Th>Matricule</Th><Th>Classe</Th><Th>Parent</Th><Th>Montant payé</Th><Th>Montant restant</Th></tr></thead>
                <tbody>
                  {liste.map(s => {
                    const reste = studentReste(s);
                    return (
                      <tr key={s.id}>
                        <Td style={{ fontWeight: 600 }}>{s.prenoms} {s.nom}</Td>
                        <Td className="f-mono">{s.matricule}</Td>
                        <Td>{classes.find(c => c.id === s.classeId)?.nom}</Td>
                        <Td>{s.parent}</Td>
                        <Td className="f-mono">{fmt(studentPaid(s.id))}</Td>
                        <Td className="f-mono" style={{ color: reste > 0 ? C.rose : C.sage, fontWeight: 700 }}>{fmt(reste > 0 ? reste : 0)}</Td>
                      </tr>
                    );
                  })}
                  {!liste.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={6}>Aucun élève enregistré.</Td></tr>}
                </tbody>
              </table>
            </Card>
          );
        })()}

        {compTab === "rappel" && (() => {
          const liste = students.filter(s => s.classeId === rappelClasse && eligiblePourListes(s) && studentReste(s) > 0).sort(parPrenoms);
          // 6 lettres par page (2 colonnes x 3 lignes) avec une écriture lisible (≈ 10 pt à l'impression).
          const PAR_PAGE = 6;
          const pages = [];
          for (let i = 0; i < liste.length; i += PAR_PAGE) pages.push(liste.slice(i, i + PAR_PAGE));
          const aujourdhui = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

          const Lettre = (s) => (
            <div style={{ border: `1.5px solid ${C.ink}`, borderRadius: 6, padding: "5mm 6mm", fontSize: 13, lineHeight: 1.55, display: "flex", flexDirection: "column", justifyContent: "space-between", height: "80mm", boxSizing: "border-box", breakInside: "avoid", background: "#fff", color: "#000" }}>
              <div>
                <div style={{ textAlign: "center", fontWeight: 700, fontSize: 14, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8, borderBottom: `1.5px solid ${C.ink}`, paddingBottom: 5 }}>Lettre de rappel</div>
                <div style={{ fontSize: 11.5, color: "#333", marginBottom: 6 }}>{(classes.find(c => c.id === s.classeId) || {}).nom} · {aujourdhui}</div>
                <div>
                  La direction de <b>{config.etablissement}</b> rappelle que les frais de scolarité de <b>{s.prenoms} {s.nom}</b> (Matricule : <b>{s.matricule}</b>) ne sont pas encore intégralement réglés.
                </div>
                <div style={{ marginTop: 8, fontSize: 14 }}>Montant restant dû : <b style={{ fontSize: 15 }}>{fmt(studentReste(s))}</b></div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 8 }}>
                <div style={{ fontSize: 11.5, fontStyle: "italic", color: "#333" }}>Merci de bien vouloir régulariser cette situation dans les meilleurs délais.</div>
                <div style={{ fontSize: 11.5, fontWeight: 700, whiteSpace: "nowrap" }}>La Direction</div>
              </div>
            </div>
          );

          return (
            <div>
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <Select value={rappelClasse} onChange={e => setRappelClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
                <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer les lettres</Btn>
              </div>
              {!liste.length && <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucun paiement en cours dans cette classe — rien à rappeler.</div></Card>}
              {/* Pas de .print-area ici : chaque page suit le flux normal (comme les bulletins), sinon les pages se superposent à l'impression. */}
              {pages.map((groupe, pIdx) => (
                <div key={pIdx} style={{ padding: "12mm 12mm", boxSizing: "border-box", pageBreakAfter: pIdx < pages.length - 1 ? "always" : "auto", breakAfter: pIdx < pages.length - 1 ? "page" : "auto" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5mm" }}>
                    {groupe.map(s => <div key={s.id}>{Lettre(s)}</div>)}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}

        {compTab === "paiement" && (
          <Card>
            <div className="no-print" style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
              <button onClick={demarrerEcouteVocalePaiement} title="Dicter le paiement à la voix" style={{ background: ecouteVocalePaiement ? C.rose : C.brassSoft, color: ecouteVocalePaiement ? "#fff" : C.brass, border: "none", borderRadius: 20, padding: "6px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700 }}>
                <Mic size={13} /> {ecouteVocalePaiement ? "Écoute…" : "Dicter le paiement"}
              </button>
            </div>
            {transcriptVocalPaiement && (
              <div className="no-print" style={{ background: C.paperCard, borderRadius: 6, padding: "6px 8px", marginBottom: 8 }}>
                <div style={{ fontSize: 10.5, color: C.textSoft }}>🎤 « {transcriptVocalPaiement} »</div>
                <div style={{ fontSize: 10.5, color: C.brass, fontWeight: 700, marginTop: 2 }}>Vérifiez et ajustez chaque champ si besoin avant d'enregistrer.</div>
              </div>
            )}
            <div className="no-print" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
              <Select value={paieClasseFiltre} onChange={e => { setPaieClasseFiltre(e.target.value); setPaieForm({ ...paieForm, studentId: "" }); setPaieRecherche(""); }}>
                <option value="">Classe…</option>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </Select>
              <Input placeholder="Rechercher par nom ou matricule…" value={paieRecherche} onChange={e => setPaieRecherche(e.target.value)} disabled={!paieClasseFiltre} style={{ gridColumn: "span 2" }} />
              <Select value={paieForm.studentId} onChange={e => setPaieForm({ ...paieForm, studentId: e.target.value })} disabled={!paieClasseFiltre}>
                <option value="">{paieClasseFiltre ? "Élève…" : "Choisissez d'abord une classe"}</option>
                {students.filter(s => s.classeId === paieClasseFiltre && (!paieRecherche || `${s.prenoms} ${s.nom} ${s.matricule}`.toLowerCase().includes(paieRecherche.toLowerCase()))).sort(parPrenoms).map(s => <option key={s.id} value={s.id}>{nomMat(s)}</option>)}
              </Select>
              <Select value={paieForm.trancheId} onChange={e => setPaieForm({ ...paieForm, trancheId: e.target.value })} disabled={!paieClasseFiltre}><option value="">Tranche…</option>{tranchesEcole.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</Select>
              <Input type="number" placeholder="Montant versé" max={paieForm.studentId ? studentReste(students.find(s => s.id === paieForm.studentId)) : undefined} value={paieForm.montant} onChange={e => {
                const val = e.target.value;
                if (paieForm.studentId && val !== "") {
                  const maxAutorise = studentReste(students.find(s => s.id === paieForm.studentId));
                  if (Number(val) > maxAutorise) { setPaieForm({ ...paieForm, montant: String(maxAutorise) }); return; }
                }
                setPaieForm({ ...paieForm, montant: val });
              }} />
              <Select value={paieForm.mode} onChange={e => setPaieForm({ ...paieForm, mode: e.target.value })}><option>Espèces</option><option>Orange Money</option><option>Mobile Money (autre)</option><option>Virement</option><option>Chèque</option></Select>
            </div>
            <Btn className="no-print" onClick={enregistrerPaiement}><Check size={13} /> Enregistrer le paiement</Btn>

            {paieForm.studentId && (() => {
              const historiqueEleve = paiements.filter(p => p.studentId === paieForm.studentId).sort((a, b) => b.date.localeCompare(a.date));
              return (
                <div className="no-print" style={{ marginTop: 16 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6 }}>Paiements déjà enregistrés pour cet élève</div>
                  {historiqueEleve.length ? historiqueEleve.map(p => { const trancheNom = tranchesEcole.find(t => t.id === p.trancheId)?.nom;
                    return (
                    <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderTop: `1px solid ${C.line}`, fontSize: 12.5, gap: 8, flexWrap: "wrap" }}>
                      {paiementEnEdition === p.id ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span>{p.date} — {trancheNom} —</span>
                          <Input type="number" defaultValue={p.montant} id={`edit-montant-${p.id}`} style={{ width: 100 }} />
                          <Btn kind="ghost" onClick={() => modifierPaiement(p.id, document.getElementById(`edit-montant-${p.id}`).value)}><Check size={12} /></Btn>
                          <Btn kind="ghost" onClick={() => setPaiementEnEdition(null)}><X size={12} /></Btn>
                        </div>
                      ) : (
                        <div>{p.date} — {trancheNom} — <span className="f-mono">{fmt(p.montant)}</span> ({p.mode})</div>
                      )}
                      <div style={{ display: "flex", gap: 4 }}>
                        <Btn kind="ghost" onClick={() => setRecuId(p.id)}><Printer size={12} /> Reçu</Btn>
                        <button onClick={() => setPaiementEnEdition(p.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={13} color={C.textSoft} /></button>
                        <button onClick={() => supprimerPaiement(p.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={13} color={C.rose} /></button>
                      </div>
                    </div>
                    );
                  }) : <div style={{ fontSize: 12, color: C.textSoft }}>Aucun paiement enregistré pour le moment.</div>}
                </div>
              );
            })()}

            {recu && (() => {
              const el = students.find(s => s.id === recu.studentId);
              const classeEl = classes.find(c => c.id === el?.classeId);
              const paye = studentPaid(recu.studentId);
              const attendu = studentAttendu(el);
              const reste = studentReste(el);
              const numero = figerNumeros(paiements).find(p => p.id === recu.id).numero;
              const dateHeure = `${new Date().toLocaleDateString("fr-FR")} ${new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
              const Section = ({ title }) => (
                <div style={{ background: C.ink, color: "#fff", textAlign: "center", fontWeight: 700, fontSize: 11.5, padding: "6px 0", textTransform: "uppercase", marginTop: 16, border: `1px solid ${C.ink}` }}>{title}</div>
              );
              const Row = ({ label, value, bold }) => (
                <tr>
                  <Td style={{ color: C.textSoft, padding: "6px 10px", width: "50%", border: `1px solid ${C.line}` }}>{label}</Td>
                  <Td className="f-mono" style={{ padding: "6px 10px", textAlign: "center", fontWeight: bold ? 700 : 500, border: `1px solid ${C.line}` }}>{value}</Td>
                </tr>
              );
              return (
                <div className="print-area"><div style={{ marginTop: 16, border: `2px solid ${C.ink}`, borderRadius: 4, padding: 22, background: "#fff", boxSizing: "border-box" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", paddingBottom: 14, borderBottom: `2px solid ${C.ink}` }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <div style={{ width: 56, height: 56, borderRadius: "50%", border: `2px solid ${C.brass}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                        {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={24} color={C.brass} />}
                      </div>
                      <div style={{ fontSize: 11.5, lineHeight: 1.6 }}>
                        <div className="f-display" style={{ fontWeight: 700, fontSize: 18, marginBottom: 2 }}>{config.etablissement}</div>
                        {config.etablissementAdresse && <div>{config.etablissementAdresse}</div>}
                        {config.etablissementTels && <div>{config.etablissementTels}</div>}
                        {config.etablissementEmail && <div>{config.etablissementEmail}</div>}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="f-display" style={{ fontWeight: 700, fontSize: 15, textTransform: "uppercase" }}>Reçu de paiement</div>
                      <div className="f-mono" style={{ fontSize: 22, fontWeight: 700, color: C.brass }}>N° {numero}</div>
                      <div style={{ fontSize: 11, color: C.textSoft, marginTop: 4 }}>Imprimé le {dateHeure}</div>
                    </div>
                  </div>

                  <Section title="Informations élève" />
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}><tbody>
                    <Row label="Nom et Prénoms" value={`${el?.nom} ${el?.prenoms}`} bold />
                    <Row label="Matricule" value={el?.matricule} />
                    <Row label="Statut" value={el?.statut || "Nouveau"} />
                  </tbody></table>

                  <Section title="Informations scolaires" />
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}><tbody>
                    <Row label="Classe" value={classeEl?.nom} />
                    <Row label="Année scolaire" value={config.anneeScolaire} />
                  </tbody></table>

                  <Section title="Informations paiement" />
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}><tbody>
                    <Row label="Libellé paiement" value={tranchesEcole.find(t => t.id === recu.trancheId)?.nom} />
                    <Row label="Montant versé (ce reçu)" value={fmt(recu.montant)} bold />
                    <Row label="Mode de paiement" value={recu.mode || "—"} />
                    <Row label="Date de paiement" value={dateFr(recu.date)} />
                    <Row label="Total de l'année" value={fmt(attendu)} />
                    <Row label="Total déjà payé" value={fmt(paye)} />
                    <Row label="Reste à payer" value={reste > 0 ? fmt(reste) : "Soldé"} bold />
                  </tbody></table>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginTop: 26, minHeight: 80 }}>
                    <div style={{ fontSize: 10.5, fontStyle: "italic", color: C.textSoft }}>Merci de conserver ce reçu.</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textAlign: "center", width: 200 }}>Signature et cachet<div style={{ borderBottom: `1px solid ${C.text}`, marginTop: 52 }} /></div>
                  </div>

                  <div className="no-print" style={{ display: "flex", gap: 8, marginTop: 16 }}>
                    <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer le reçu</Btn>
                    <Btn kind="brass" onClick={() => envoyerWhatsApp(el?.telephone, `Reçu de paiement — ${config.etablissement}\nÉlève : ${el?.prenoms} ${el?.nom}\nClasse : ${classeEl?.nom}\nLibellé : ${tranchesEcole.find(t => t.id === recu.trancheId)?.nom}\nMontant versé : ${fmt(recu.montant)}\nTotal déjà payé : ${fmt(paye)}\nDate : ${dateFr(recu.date)}${reste > 0 ? `\nReste à payer : ${fmt(reste)}` : ""}\nMerci de votre confiance.`)}>Envoyer par WhatsApp</Btn>
                  </div>
                </div></div>
              );
            })()}
          </Card>
        )}

        {compTab === "stats" && (
          <Card style={{ padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><Th>Classe</Th><Th>Montant attendu</Th><Th>Montant Perçu</Th><Th>Taux</Th></tr></thead>
              <tbody>{classes.map(c => { const eleves = students.filter(s => s.classeId === c.id && !s.excluStats); const attendu = eleves.reduce((s, st) => s + studentAttendu(st), 0);
                const percu = eleves.reduce((s, st) => s + studentPaid(st.id), 0);
                const taux = attendu ? Math.round(percu / attendu * 100) : 0;
                return <tr key={c.id}><Td style={{ fontWeight: 600 }}>{c.nom}</Td><Td className="f-mono">{fmt(attendu)}</Td><Td className="f-mono">{fmt(percu)}</Td><Td style={{ color: taux >= 80 ? C.sage : taux >= 40 ? C.brass : C.rose, fontWeight: 700 }}>{taux}%</Td></tr>;
              })}</tbody>
            </table>
          </Card>
        )}

        {compTab === "elevesCompta" && (() => {
          // Élèves "passés à la comptabilité" = au moins un versement OU boursier. Calcul en direct : se met à jour à chaque
          // paiement, suppression, restauration, modification, déplacement de classe et changement d'année.
          const comptes = students.filter(st => !st.excluStats && (indexPaiements(paiements).has(st.id) || estBoursier(st)));
          const parCycle = { prescolaire: 0, primaire: 0, college: 0, lycee: 0, autre: 0 };
          comptes.forEach(st => { parCycle[cycleDeNiveau(niveauDe(st.classeId))]++; });
          const nbAnciens = comptes.filter(st => st.statut === "Ancien").length;
          const boitesCycles = [
            { cle: "prescolaire", titre: "Préscolaire", sous: "Petite, Moyenne et Grande section", n: parCycle.prescolaire, fond: "linear-gradient(135deg,#A97B2C,#C99A47)" },
            { cle: "primaire", titre: "Primaire", sous: "1ère à 6ème", n: parCycle.primaire, fond: "linear-gradient(135deg,#25607F,#3F86A8)" },
            { cle: "college", titre: "Collège", sous: "7ème à 10ème", n: parCycle.college, fond: "linear-gradient(135deg,#4A6B52,#6B9376)" },
            { cle: "lycee", titre: "Lycée", sous: "11ème à Terminale", n: parCycle.lycee, fond: "linear-gradient(135deg,#5E4570,#85689A)" },
          ];
          if (parCycle.autre > 0) boitesCycles.push({ cle: "autre", titre: "Autres", sous: "Niveau hors cycles / sans classe", n: parCycle.autre, fond: "linear-gradient(135deg,#5B645C,#7F897F)" });
          const boitesStatut = [
            { cle: "nouveaux", titre: "Nouveaux", sous: "Élèves nouvellement inscrits", n: comptes.length - nbAnciens, fond: "linear-gradient(135deg,#1B6B6B,#3A9494)" },
            { cle: "anciens", titre: "Anciens", sous: "Élèves déjà inscrits les années précédentes", n: nbAnciens, fond: "linear-gradient(135deg,#34456B,#5A6D9A)" },
          ];
          const Boite = ({ b, grand }) => (
            <div style={{ background: b.fond, color: "#fff", borderRadius: 14, padding: "18px 16px", textAlign: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>
              <div className="f-mono" style={{ fontSize: grand ? 40 : 32, fontWeight: 600, lineHeight: 1.1 }}>{b.n}</div>
              <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6, letterSpacing: 0.3 }}>{b.titre}</div>
              <div style={{ fontSize: 11, opacity: 0.85, marginTop: 2 }}>{b.sous}</div>
            </div>
          );
          const titreSection = { fontSize: 11, fontWeight: 700, color: C.textSoft, textTransform: "uppercase", letterSpacing: 0.6, margin: "18px 0 8px" };
          return (
            <div>
              <div style={{ fontSize: 12, color: C.textSoft, marginBottom: 12 }}>Élèves de l'année {config.anneeScolaire} qui sont passés à la comptabilité : au moins un versement enregistré, ou boursier.</div>
              <Boite b={{ titre: "Total école", sous: "Tous cycles confondus", n: comptes.length, fond: "linear-gradient(135deg,#1F3A32,#2F5A4C)" }} grand />
              <div style={titreSection}>Par cycle</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
                {boitesCycles.map(b => <Boite key={b.cle} b={b} />)}
              </div>
              <div style={titreSection}>Par statut</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
                {boitesStatut.map(b => <Boite key={b.cle} b={b} />)}
              </div>
            </div>
          );
        })()}

        {compTab === "personnel" && (
          <Card style={{ padding: 0, overflowX: "auto" }}>
            <div style={{ padding: 16 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
                <Btn onClick={() => setStaffForm({ nom: "", poste: "", salaire: "" })}><Plus size={13} /> Ajouter un employé</Btn>
                <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12, color: C.textSoft }}>Année :</span>
                  <Input type="number" value={paieAnnee} onChange={e => setPaieAnnee(Number(e.target.value) || paieAnnee)} style={{ width: 90 }} />
                </div>
              </div>
              {staffForm && (
                <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                  <Input placeholder="Nom" value={staffForm.nom} onChange={e => setStaffForm({ ...staffForm, nom: e.target.value })} />
                  <Input placeholder="Poste" value={staffForm.poste} onChange={e => setStaffForm({ ...staffForm, poste: e.target.value })} />
                  <Input type="number" placeholder="Salaire mensuel" value={staffForm.salaire} onChange={e => setStaffForm({ ...staffForm, salaire: e.target.value })} />
                  <Btn onClick={saveStaff}><Check size={13} /></Btn><Btn kind="ghost" onClick={() => setStaffForm(null)}><X size={13} /></Btn>
                </div>
              )}
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Nom</Th><Th>Poste</Th><Th>Salaire</Th>
                {MOIS.map(m => <Th key={m}>{m.slice(0, 3)}</Th>)}
                <Th>Actions</Th>
              </tr></thead>
              <tbody>{staff.map(s => (
                <tr key={s.id}>
                  <Td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{s.nom}</Td><Td>{s.poste}</Td><Td className="f-mono">{fmt(s.salaire)}</Td>
                  {MOIS.map(m => {
                    const label = `${m} ${paieAnnee}`;
                    const paye = dejaPayeMois(s.id, label);
                    return (
                      <Td key={m} style={{ textAlign: "center" }}>
                        {paye
                          ? <button onClick={() => annulerPaieMois(s.id, label)} title="Cliquer pour annuler cette paie" style={{ background: "none", border: "none", cursor: "pointer" }}><Check size={15} color={C.sage} style={{ verticalAlign: "middle" }} /></button>
                          : <button onClick={() => payerMois(s, label)} title={`Marquer ${label} payé`} style={{ background: C.brassSoft, color: C.brass, border: "none", borderRadius: 6, padding: "2px 6px", fontSize: 10, fontWeight: 700, cursor: "pointer" }}>Payer</button>}
                      </Td>
                    );
                  })}
                  <Td><div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => setStaffForm(s)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={14} color={C.textSoft} /></button>
                    <button onClick={() => deleteStaff(s.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
                  </div></Td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
        )}

        {compTab === "depenses" && (
          <Card>
            <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
              <Input list="types-budget-depenses" placeholder="Catégorie" value={depForm.categorie} onChange={e => setDepForm({ ...depForm, categorie: e.target.value })} />
              <datalist id="types-budget-depenses">
                {[...new Set(budgets.map(b => b.type).filter(Boolean))].map(t => <option key={t} value={t} />)}
              </datalist>
              {depForm.categorie && budgets.some(b => b.type.trim().toLowerCase() === depForm.categorie.trim().toLowerCase()) && (() => {
                const b = budgets.find(x => x.type.trim().toLowerCase() === depForm.categorie.trim().toLowerCase());
                const restant = b.montantPrevu - depensesPourType(b.type);
                return <div style={{ fontSize: 10.5, color: restant < 0 ? C.rose : C.textSoft, alignSelf: "center" }}>Budget restant pour "{b.type}" : {fmt(restant)}</div>;
              })()}
              <Input type="number" placeholder="Montant" value={depForm.montant} onChange={e => setDepForm({ ...depForm, montant: e.target.value })} />
              <Input placeholder="Description" value={depForm.description} onChange={e => setDepForm({ ...depForm, description: e.target.value })} style={{ flex: 1 }} />
              <Btn onClick={addDepense}>{depForm.id ? <Check size={13} /> : <Plus size={13} />}</Btn>
              {depForm.id && <Btn kind="ghost" onClick={() => setDepForm({ categorie: "", montant: "", description: "" })}><X size={13} /></Btn>}
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><Th>Date</Th><Th>Catégorie</Th><Th>Description</Th><Th>Montant</Th><Th>Actions</Th></tr></thead>
              <tbody>{[...depenses].sort((a, b) => b.date.localeCompare(a.date)).map(d => (
                <tr key={d.id}>
                  <Td>{d.date}</Td><Td style={{ fontWeight: 600 }}>{d.categorie}</Td><Td>{d.description}</Td><Td className="f-mono">{fmt(d.montant)}</Td>
                  <Td><div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => setDepForm(d)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={14} color={C.textSoft} /></button>
                    <button onClick={() => deleteDepense(d.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
                  </div></Td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
        )}

        {compTab === "budget" && (
          <div>
            <Pliable key="pl-Prévoir une ligne de budget" titre="Prévoir une ligne de budget">
              <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Le montant restant et l'éventuel dépassement se calculent automatiquement à partir des dépenses déjà enregistrées portant le même type (catégorie).</div>
              <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                <Input type="date" value={budgetForm.date} onChange={e => setBudgetForm({ ...budgetForm, date: e.target.value })} />
                <Input list="types-budget" placeholder="Type (catégorie)" value={budgetForm.type} onChange={e => setBudgetForm({ ...budgetForm, type: e.target.value })} />
                <datalist id="types-budget">
                  {[...new Set(depenses.map(d => d.categorie).filter(Boolean))].map(c => <option key={c} value={c} />)}
                </datalist>
                <Input type="number" placeholder="Montant total prévu" value={budgetForm.montantPrevu} onChange={e => setBudgetForm({ ...budgetForm, montantPrevu: e.target.value })} />
                <Btn onClick={saveBudget}>{budgetForm.id ? <Check size={13} /> : <Plus size={13} />}</Btn>
                {budgetForm.id && <Btn kind="ghost" onClick={() => setBudgetForm({ date: today, type: "", montantPrevu: "" })}><X size={13} /></Btn>}
              </div>
            </Pliable>
            <Card style={{ padding: 0, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>Date</Th><Th>Type</Th><Th>Montant total prévu</Th><Th>Montant restant</Th><Th>Remarque</Th><Th>Actions</Th></tr></thead>
                <tbody>
                  {[...budgets].sort((a, b) => b.date.localeCompare(a.date)).map(b => {
                    const depense = depensesPourType(b.type);
                    const restant = b.montantPrevu - depense;
                    return (
                      <tr key={b.id}>
                        <Td>{b.date}</Td>
                        <Td style={{ fontWeight: 600 }}>{b.type}</Td>
                        <Td className="f-mono">{fmt(b.montantPrevu)}</Td>
                        <Td className="f-mono" style={{ color: restant < 0 ? C.rose : C.sage, fontWeight: 700 }}>{fmt(restant)}</Td>
                        <Td style={{ fontSize: 11.5, color: restant < 0 ? C.rose : C.textSoft, fontWeight: restant < 0 ? 700 : 400 }}>
                          {restant < 0 ? `Dépassement de ${fmt(Math.abs(restant))}` : "—"}
                        </Td>
                        <Td>
                          <div style={{ display: "flex", gap: 4 }}>
                            <button onClick={() => setBudgetForm(b)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={14} color={C.textSoft} /></button>
                            <button onClick={() => deleteBudget(b.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={C.rose} /></button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })}
                  {!budgets.length && <tr><Td colSpan={6} style={{ textAlign: "center", color: C.textSoft }}>Aucune ligne de budget enregistrée.</Td></tr>}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {compTab === "parametres" && (
          <Pliable key="pl-Devise" titre="Devise" style={{ maxWidth: 360 }}>
            <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 6 }}>Utilisée pour tous les montants (paiements, reçus, paie, dépenses, bilan).</div>
            <Select value={config.devise} onChange={e => setConfig({ ...config, devise: e.target.value })} style={{ width: "100%", marginBottom: 8 }}>
              <option value="GNF">GNF — Franc guinéen</option>
              <option value="XOF">XOF — Franc CFA (BCEAO)</option>
              <option value="XAF">XAF — Franc CFA (BEAC)</option>
              <option value="EUR">EUR — Euro</option>
              <option value="USD">USD — Dollar américain</option>
              <option value="AUTRE">Autre (saisie libre)</option>
            </Select>
            {config.devise === "AUTRE" && (
              <Input placeholder="Code ou symbole de la devise" onChange={e => setConfig({ ...config, devise: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
            )}
            <div style={{ marginTop: 12, fontSize: 12, color: C.textSoft }}>Aperçu : <b className="f-mono" style={{ color: C.text }}>{fmt(125000)}</b></div>
          </Pliable>
        )}

        {compTab === "parametres" && (() => {
          const passes = students.filter(eligiblePourListes), nbAttente = passes.filter(s => !enRegle(s)).length;
          return (
          <Pliable key="pl-Seuil" titre="Bulletins : règle de paiement" style={{ maxWidth: 360, marginTop: 14 }}>
            <div style={{ fontSize: 11.5, color: C.textSoft, marginBottom: 8, lineHeight: 1.5 }}>Dans le menu Bulletin, un élève est « en règle » s'il a payé :</div>
            <Select aria-label="Règle de paiement des bulletins" value={SEUILS_BULLETIN[config.regleBulletin] ? config.regleBulletin : "plus15"} onChange={e => { const v = e.target.value; noter(`Règle des bulletins : ${SEUILS_BULLETIN[v].texte}`); setConfig(prev => ({ ...prev, regleBulletin: v })); }} style={{ width: "100%" }}>
              {["plus15", "plus13", "13", "23", "100"].map(k => <option key={k} value={k}>{SEUILS_BULLETIN[k].texte}</option>)}
            </Select>
            <div style={{ fontSize: 11.5, marginTop: 10, lineHeight: 1.5 }}>Avec ce réglage, dans toute l'école : <b style={{ color: C.sage }}>{passes.length - nbAttente}</b> élève(s) en règle, <b style={{ color: C.rose }}>{nbAttente}</b> pas encore en règle.</div>
          </Pliable>); })()}

        {compTab === "parametres" && (
          <Pliable key="pl-Connexion" titre="Mot de passe de connexion à l'application" style={{ maxWidth: 360, marginTop: 14 }}>
            <div style={{ fontSize: 11.5, color: C.textSoft, marginBottom: 10, lineHeight: 1.5 }}>C'est le mot de passe demandé à l'ouverture, avec l'adresse <b>{session?.user?.email}</b>. Le changer déconnecte aussi tous les autres appareils : seules les personnes à qui vous donnez le nouveau pourront entrer.</div>
            <FormMotDePasse avecAncien onValider={changerMdpConnexion} />
            <Btn kind="ghost" style={{ width: "100%", justifyContent: "center", marginTop: 10 }} onClick={async () => { if (!window.confirm("Déconnecter tous les autres appareils ? Celui-ci reste connecté.")) return; const ok = await deconnecterAutres(); if (ok) noter("Tous les autres appareils déconnectés"); window.alert(ok ? "C'est fait. Les autres appareils devront retaper le mot de passe (au plus tard dans une heure)." : "Pas de connexion internet. Réessayez."); }}><LogOut size={13} /> Déconnecter tous les autres appareils</Btn>
          </Pliable>
        )}

        {compTab === "parametres" && (
          <Pliable key="pl-Mdp" titre="Mot de passe de la comptabilité" style={{ maxWidth: 360, marginTop: 14 }}>
            <div style={{ fontSize: 11.5, color: C.textSoft, marginBottom: 10, lineHeight: 1.5 }}>Il faut connaître le mot de passe actuel. Le nouveau n'est écrit nulle part : notez-le dans un endroit sûr.</div>
            <FormMotDePasse avecAncien onValider={async (n, a) => { if (!(await mdpComptaJuste(a))) return "Le mot de passe actuel est incorrect."; await changerMdpCompta(n); noter("Mot de passe de la comptabilité changé"); return true; }} />
          </Pliable>
        )}

        {compTab === "parametres" && (
          <Pliable key="pl-Journal" titre="Journal des actions importantes" style={{ marginTop: 14 }}>
            <div style={{ fontSize: 11.5, color: C.textSoft, marginBottom: 10 }}>Paiements, suppressions, restaurations, imports, changements d'année : ce qui a été fait, et quand.</div>
            <div style={{ maxHeight: 340, overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>Date</Th><Th>Compte</Th><Th>Action</Th></tr></thead>
                <tbody>
                  {[...journal].sort((a, b) => String(b.le).localeCompare(String(a.le))).slice(0, 300).map(j => <tr key={j.id}><Td style={{ whiteSpace: "nowrap" }}>{new Date(j.le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</Td><Td>{j.qui || "—"}</Td><Td style={{ fontWeight: 600 }}>{j.quoi}</Td></tr>)}
                  {!journal.length && <tr><Td colSpan={3} style={{ textAlign: "center", color: C.textSoft }}>Aucune action enregistrée pour le moment.</Td></tr>}
                </tbody>
              </table>
            </div>
          </Pliable>
        )}

        {compTab === "parametres" && (
          <Pliable key="pl-Sauvegarde" titre="Sauvegarde et restauration complètes" style={{ maxWidth: 640, marginTop: 14 }}>
            <BlocSauvegarde etat={etatRef.current} onTelecharger={() => telechargerSauvegarde()} onRestaurer={restaurerSauvegarde} onAlleger={allegerPhotos} />
          </Pliable>
        )}

        {compTab === "parametres" && (
          <Pliable key="pl-Logo de l'école" titre="Logo de l'école" style={{ maxWidth: 360, marginTop: 14 }}>
            <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Affiché sur l'en-tête du reçu de paiement et du bulletin.</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", border: `2px solid ${C.brass}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                {config.logo ? <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={24} color={C.brass} />}
              </div>
              <div>
                <label style={{ fontSize: 11, color: C.brass, fontWeight: 700, cursor: "pointer" }}>
                  Choisir un logo
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files[0] && handleLogo(e.target.files[0])} />
                </label>
                {config.logo && <div><button onClick={() => setConfig({ ...config, logo: null })} style={{ background: "none", border: "none", color: C.rose, fontSize: 11, cursor: "pointer", padding: 0, marginTop: 4 }}>Retirer le logo</button></div>}
              </div>
            </div>
          </Pliable>
        )}

        {compTab === "rapport" && (
          <div className="print-area">
            <div className="no-print" style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
              <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
            </div>
            <EnTeteDoc config={config} titre="Rapport global" sousTitre={`Situation au ${new Date().toLocaleDateString("fr-FR")}`} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginBottom: 14 }}>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ color: C.sage, fontWeight: 700 }}>{fmt(totalEntrees)}</div><div style={{ fontSize: 11, color: C.textSoft }}>Total entrées</div></Card>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ color: C.rose, fontWeight: 700 }}>{fmt(totalDepenses)}</div><div style={{ fontSize: 11, color: C.textSoft }}>Dépenses</div></Card>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ color: C.brass, fontWeight: 700 }}>{fmt(totalPaieVersee)}</div><div style={{ fontSize: 11, color: C.textSoft }}>Paie versée</div></Card>
              <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ color: bilan >= 0 ? C.ink : C.rose, fontWeight: 700 }}>{fmt(bilan)}</div><div style={{ fontSize: 11, color: C.textSoft }}>Bilan net</div></Card>
            </div>
            <Card>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Effectifs</div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>Classe</Th><Th>Garçons</Th><Th>Filles</Th><Th>Total</Th></tr></thead>
                <tbody>{classes.map(c => { const st = classStats(c.id); const e = { padding: "5px 10px" }; return <tr key={c.id}><Td style={e}>{c.nom}</Td><Td style={e}>{st.garcons}</Td><Td style={e}>{st.filles}</Td><Td className="f-mono" style={e}>{st.total}</Td></tr>; })}</tbody>
              </table>
            </Card>
            <Card className="insecable">
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Taux de recouvrement global</div>
              <div className="f-mono" style={{ fontSize: 16 }}>{(() => { const attenduTotal = students.filter(st => !st.excluStats).reduce((s, st) => s + studentAttendu(st), 0); return attenduTotal ? Math.round(totalEntrees / attenduTotal * 100) : 0; })()}%</div>
              <div style={{ fontSize: 12, color: C.textSoft, marginTop: 4 }}>Élèves redevables (paiement en cours) : <b style={{ color: C.rose }}>{students.filter(s => eligiblePourListes(s) && studentReste(s) > 0).length}</b></div>
            </Card>
          </div>
        )}

        {compTab === "rapportMensuel" && (() => {
          const moisLabel = `${MOIS[rapportMoisIndex]} ${rapportMoisAnnee}`;
          const depensesMois = depenses.filter(d => { const dt = new Date(d.date); return dt.getMonth() === rapportMoisIndex && dt.getFullYear() === rapportMoisAnnee; });
          const paieMois = paieHist.filter(p => p.mois === moisLabel && staff.some(st => st.id === p.staffId));
          const totalDepMois = depensesMois.reduce((s, d) => s + Number(d.montant), 0);
          const totalPaieMois = paieMois.reduce((s, p) => s + Number(p.montant), 0);
          return (
            <div>
              <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
                <Select value={rapportMoisIndex} onChange={e => setRapportMoisIndex(Number(e.target.value))}>
                  {MOIS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </Select>
                <Input type="number" value={rapportMoisAnnee} onChange={e => setRapportMoisAnnee(Number(e.target.value) || rapportMoisAnnee)} style={{ width: 90 }} />
                <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
              </div>

              <Card className="print-area">
                <EnTeteDoc config={config} titre={`Rapport de ${moisLabel}`} />

                <div style={{ fontWeight: 700, marginBottom: 6 }}>Dépenses du mois</div>
                <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
                  <thead><tr><Th>Date</Th><Th>Catégorie</Th><Th>Description</Th><Th>Montant</Th></tr></thead>
                  <tbody>
                    {depensesMois.map(d => <tr key={d.id}><Td>{dateFr(d.date)}</Td><Td style={{ fontWeight: 600 }}>{d.categorie}</Td><Td>{d.description}</Td><Td className="f-mono">{fmt(d.montant)}</Td></tr>)}
                    {!depensesMois.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={4}>Aucune dépense ce mois-ci.</Td></tr>}
                    <tr style={{ background: C.paper, fontWeight: 700 }}><Td colSpan={3}>Total dépenses</Td><Td className="f-mono">{fmt(totalDepMois)}</Td></tr>
                  </tbody>
                </table>

                <div style={{ fontWeight: 700, marginBottom: 6, marginTop: 14 }}>Salaires versés du mois</div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr><Th>Employé</Th><Th>Poste</Th><Th>Montant</Th></tr></thead>
                  <tbody>
                    {paieMois.map(p => { const s = staff.find(x => x.id === p.staffId); return <tr key={p.id}><Td style={{ fontWeight: 600 }}>{s?.nom || "—"}</Td><Td>{s?.poste || "—"}</Td><Td className="f-mono">{fmt(p.montant)}</Td></tr>; })}
                    {!paieMois.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={3}>Aucun salaire versé ce mois-ci.</Td></tr>}
                    <tr style={{ background: C.paper, fontWeight: 700 }}><Td colSpan={2}>Total salaires versés</Td><Td className="f-mono">{fmt(totalPaieMois)}</Td></tr>
                  </tbody>
                </table>

                <div style={{ marginTop: 16, paddingTop: 10, borderTop: `1px solid ${C.line}`, display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                  <span>Total sorties du mois (dépenses + salaires)</span>
                  <span className="f-mono">{fmt(totalDepMois + totalPaieMois)}</span>
                </div>
              </Card>
            </div>
          );
        })()}
      </div>
    );
  };

  const pages = { accueil: renderAccueil, eleves: renderEleves, classes: renderClasses, listeClasse: renderListeClasse, materiels: renderMateriels, saisie: renderSaisie, statSaisies: renderStatSaisies, bulletin: renderBulletin, resultats: renderResultats, comptabilite: renderComptabilite, corbeille: renderCorbeille };

  return (
    <div className="f-body app-shell" style={{ minHeight: "100vh", background: C.paper, display: "flex" }}>
      {FONTS}
      {saveStatus !== "saved" && (
        <div className="no-print" style={{ position: "fixed", bottom: 14, right: 14, zIndex: 999, display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 20, fontSize: 11.5, fontWeight: 700, boxShadow: "0 2px 10px rgba(0,0,0,0.15)", background: saveStatus === "error" ? C.rose : C.brass, color: "#fff" }}>
          {saveStatus === "error" ? "⚠️ Non enregistré — nouvelle tentative en cours…" : "Enregistrement en cours…"}
        </div>
      )}
      <div className="no-print" style={{ width: sidebarOpen ? 210 : 60, background: C.ink, transition: "width .2s", flexShrink: 0, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 8, color: "#fff", cursor: "pointer" }} onClick={() => setSidebarOpen(o => !o)}>
          <MenuIcon size={18} />{sidebarOpen && <span className="f-display" style={{ fontSize: 15, fontWeight: 600 }}>Le Cahier</span>}
        </div>
        {items.map(it => (
          <button key={it.k} onClick={() => setMenu(it.k)} style={{
            background: menu === it.k ? "rgba(255,255,255,0.1)" : "none", border: "none", color: "#fff", padding: "12px 16px",
            display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderLeft: menu === it.k ? `3px solid ${C.brass}` : "3px solid transparent",
          }}>
            <it.icon size={17} />{sidebarOpen && <span style={{ fontSize: 13 }}>{it.label}</span>}
          </button>
        ))}
        <div style={{ marginTop: "auto", padding: 16 }}>
          <button onClick={seDeconnecter} style={{ background: "none", border: "none", color: "#B9C4B9", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <LogOut size={16} />{sidebarOpen && <span style={{ fontSize: 12 }}>Déconnexion</span>}
          </button>
        </div>
      </div>
      <div className="app-contenu" style={{ flex: 1, minWidth: 0, padding: 24, overflowY: "auto" }}>{pages[menu]()}</div>
    </div>
  );
}

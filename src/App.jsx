import React, { useState, useEffect, useRef } from "react";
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
      body{margin:0}
      .print-area{position:absolute;top:0;left:0;width:100%;box-sizing:border-box;padding:14mm !important}
      .print-area *{box-sizing:border-box}
      .print-area table, .print-area th, .print-area td{border-collapse:collapse !important}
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



const uid = (p) => p + Math.random().toString(36).slice(2, 8);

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
  if (fenetre) fenetre.location.href = url;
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

function ChampNiveau({ valeur, onValider }) {
  const [txt, setTxt] = React.useState(valeur || "");
  React.useEffect(() => { setTxt(valeur || ""); }, [valeur]);
  const valider = () => { const v = txt.trim(); if (v !== (valeur || "")) onValider(v); };
  return <Input placeholder="Niveau (ex : 1ère)" value={txt} onChange={e => setTxt(e.target.value)} onBlur={valider} onKeyDown={e => { if (e.key === "Enter") { e.target.blur(); } }} style={{ width: 130 }} />;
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
function Th({ children, onClick, sortable }) {
  return (
    <th onClick={onClick} style={{ textAlign: "left", padding: "8px 10px", fontSize: 11, color: C.textSoft, fontWeight: 700, borderBottom: `1px solid ${C.line}`, cursor: sortable ? "pointer" : "default", userSelect: "none" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>{children}{sortable && <ArrowUpDown size={11} />}</span>
    </th>
  );
}
function Td({ children, style }) { return <td style={{ padding: "8px 10px", fontSize: 12.5, color: C.text, borderBottom: `1px solid ${C.line}`, ...style }}>{children}</td>; }
function Pill_({ text, color, bg }) { return <span style={{ background: bg, color, borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>{text}</span>; }

function exportCSV(filename, headers, rows) {
  const csv = [headers.join(";"), ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";"))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

function parseCSV(text) {
  const clean = text.replace(/^\uFEFF/, "");
  const lignes = clean.split(/\r?\n/).filter(l => l.trim().length);
  return lignes.map(ligne => {
    const cellules = []; let cellule = ""; let dansGuillemets = false;
    for (let i = 0; i < ligne.length; i++) {
      const c = ligne[i];
      if (dansGuillemets) {
        if (c === '"' && ligne[i + 1] === '"') { cellule += '"'; i++; }
        else if (c === '"') dansGuillemets = false;
        else cellule += c;
      } else {
        if (c === '"') dansGuillemets = true;
        else if (c === ";") { cellules.push(cellule); cellule = ""; }
        else cellule += c;
      }
    }
    cellules.push(cellule);
    return cellules;
  });
}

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
   Chaque "rubrique" (notes, paiements, élèves…) est comparée à la dernière version synchronisée :
   - modifiée seulement ici  -> on garde la nôtre ;
   - modifiée seulement ailleurs -> on adopte celle du serveur ;
   - modifiée des deux côtés de façon différente -> vrai conflit : on bloque (aucune donnée écrasée). */
const CLES_DONNEES = ["classes", "students", "paiements", "staff", "paieHist", "depenses", "matieresConfig", "configNiveaux", "tranchesEcole", "notes", "materiels", "archives", "corbeille", "budgets", "conduites", "config"];
const canon = (v) => {
  const tri = (x) => Array.isArray(x) ? x.map(tri) : (x && typeof x === "object") ? Object.keys(x).sort().reduce((o, k) => { if (x[k] !== undefined) o[k] = tri(x[k]); return o; }, {}) : x;
  return JSON.stringify(tri(v === undefined ? null : v));
};
const fusionnerEtats = (local, serveur, base) => {
  const fusion = { ...serveur };
  const adoptes = [];
  for (const k of CLES_DONNEES) {
    const l = canon(local[k]);
    const changeIci = base[k] !== undefined && l !== base[k];
    const sv = serveur[k];
    const changeAilleurs = sv !== undefined && canon(sv) !== base[k];
    if (changeIci && changeAilleurs && canon(sv) !== l) return { conflit: true, cle: k };
    if (changeIci || !changeAilleurs) { fusion[k] = local[k]; }
    else { fusion[k] = sv; adoptes.push(k); }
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
  const [conflit, setConflit] = useState(false);
  const versionServeur = useRef(null); // dernière date de mise à jour connue côté serveur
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

  useEffect(() => {
    if (!session) return;
    setLoadError(null);
    let annule = false;
    const minuteur = setTimeout(() => { if (!annule) { annule = true; setLoadError("Délai dépassé : la connexion est trop lente ou coupée."); } }, 25000);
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
        const d = data.data;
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
        versionServeur.current = (ins.data && ins.data[0] && ins.data[0].updated_at) || null;
      }
      setDataLoaded(true);
    })();
    return () => { annule = true; clearTimeout(minuteur); };
  }, [session, retryCount]);

  const saveEnCours = useRef(false);
  const saveEnAttente = useRef(false);
  const saveStatusRef = useRef("saved");
  const baseSync = useRef(null);   // version (par rubrique) de la dernière synchronisation avec le serveur
  const etatRef = useRef(null);    // dernier état complet affiché (toujours à jour)
  const setters = { classes: setClasses, students: setStudents, paiements: setPaiements, staff: setStaff, paieHist: setPaieHist, depenses: setDepenses, matieresConfig: setMatieresConfig, configNiveaux: setConfigNiveaux, tranchesEcole: setTranchesEcole, notes: setNotes, materiels: setMateriels, archives: setArchives, corbeille: setCorbeille, budgets: setBudgets, conduites: setConduites, config: setConfig };
  etatRef.current = { classes, students, paiements, staff, paieHist, depenses, matieresConfig, configNiveaux, tranchesEcole, notes, materiels, archives, corbeille, budgets, conduites, config };
  useEffect(() => { saveStatusRef.current = saveStatus; }, [saveStatus]);
  useEffect(() => {
    if (!session || !dataLoaded) return;
    const t = setTimeout(() => {
      const majBase = (p, cles) => { (cles || CLES_DONNEES).forEach(k => { baseSync.current[k] = canon(p[k]); }); };
      const envoyer = async () => {
        // Un seul envoi à la fois : sur réseau lent, une ancienne sauvegarde ne peut plus écraser une plus récente.
        if (saveEnCours.current) { saveEnAttente.current = true; return; }
        saveEnCours.current = true;
        setSaveStatus("saving");
        let echec = false;
        try {
          let aEnvoyer = etatRef.current;
          if (!baseSync.current) { baseSync.current = {}; majBase(aEnvoyer); }
          let reussi = false;
          for (let tentative = 0; tentative < 4 && !reussi; tentative++) {
            // Mise à jour CONDITIONNELLE : n'écrit que si personne d'autre n'a enregistré depuis notre dernière synchronisation.
            let req = supabase.from("app_state").update({ data: aEnvoyer, updated_at: new Date().toISOString() }).eq("id", "main");
            req = versionServeur.current ? req.eq("updated_at", versionServeur.current) : req.is("updated_at", null);
            const { data: lignes, error } = await req.select("updated_at");
            if (error) { echec = true; break; }
            if (lignes && lignes.length > 0) { versionServeur.current = lignes[0].updated_at; majBase(aEnvoyer); reussi = true; break; }
            // Refusé : quelqu'un d'autre a enregistré entre-temps -> on tente de FUSIONNER au lieu de bloquer.
            const { data: ligne, error: e2 } = await supabase.from("app_state").select("data, updated_at").eq("id", "main").maybeSingle();
            if (e2 || !ligne || !ligne.data) { echec = true; break; }
            const r = fusionnerEtats(aEnvoyer, ligne.data, baseSync.current);
            if (r.conflit) { saveEnCours.current = false; saveEnAttente.current = false; setConflit(true); setSaveStatus("error"); return; }
            versionServeur.current = ligne.updated_at;
            r.adoptes.forEach(k => { setters[k](r.fusion[k]); });
            majBase(r.fusion, r.adoptes);
            aEnvoyer = r.fusion;
          }
          if (!reussi && !echec) echec = true;
        } catch (e) { echec = true; }
        saveEnCours.current = false;
        if (saveEnAttente.current && !echec) { saveEnAttente.current = false; setTimeout(envoyer, 60); return; }
        saveEnAttente.current = false;
        if (echec) {
          setSaveStatus("error");
          // Nouvelle tentative automatique après 5 secondes (réseau faible ou coupé).
          setTimeout(() => setRetrySaveTick(x => x + 1), 5000);
        } else {
          setSaveStatus("saved");
        }
      };
      envoyer();
    }, 800);
    return () => clearTimeout(t);
  }, [classes, students, paiements, staff, paieHist, depenses, matieresConfig, configNiveaux, tranchesEcole, notes, materiels, archives, corbeille, budgets, conduites, config, session, dataLoaded, retrySaveTick]);

  // Avertit avant de fermer l'onglet si des modifications ne sont pas encore enregistrées (réseau lent ou coupé).
  useEffect(() => {
    const avant = (e) => { if (saveStatusRef.current !== "saved" && saveStatusRef.current !== "reload") { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", avant);
    return () => window.removeEventListener("beforeunload", avant);
  }, []);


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
  const [printAllView, setPrintAllView] = useState(false);
  const [listeAnnuelleView, setListeAnnuelleView] = useState(false);

  /* ---- Saisie de notes ---- */
  const [saisieClasse, setSaisieClasse] = useState("cl1");
  const [listeClasseId, setListeClasseId] = useState("cl1");
  const [ficheNotesView, setFicheNotesView] = useState(false);
  const [statSaisieClasse, setStatSaisieClasse] = useState("cl1");
  const [statSaisiePeriode, setStatSaisiePeriode] = useState("");
  const [resultatClasse, setResultatClasse] = useState("cl1");
  const [resultatAnnee, setResultatAnnee] = useState("");
  const [comptaAuthed, setComptaAuthed] = useState(false);
  const [comptaPwd, setComptaPwd] = useState(""); const [comptaErr, setComptaErr] = useState(false);
  const [resultatPeriode, setResultatPeriode] = useState("");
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
  const niveauDe = (classeId) => { const c = classes.find(x => x.id === classeId); return c ? (c.niveau || c.nom) : null; };
  const DEFAUT_NIVEAU = { fraisAnnuel: 0, bareme: 20, periodes: ["Trimestre 1", "Trimestre 2", "Trimestre 3"] };
  const configNiveau = (niveau) => configNiveaux[niveau] || DEFAUT_NIVEAU;
  const studentPaid = (id) => paiements.filter(p => p.studentId === id).reduce((s, p) => s + Number(p.montant), 0);
  const studentAttendu = (s) => {
    if (s?.montantPersonnalise !== undefined && s?.montantPersonnalise !== null && s?.montantPersonnalise !== "") return Number(s.montantPersonnalise);
    return Number(configNiveau(niveauDe(s?.classeId)).fraisAnnuel || 0);
  };
  const studentReste = (s) => studentAttendu(s) - studentPaid(s.id);
  const estBoursier = (s) => s?.montantPersonnalise !== undefined && s?.montantPersonnalise !== null && s?.montantPersonnalise !== "";
  // Éligible aux listes (saisie de notes, bulletin, liste de classe) : au moins un versement, ou boursier, ou case secrète (excluStats)
  const eligiblePourListes = (s) => paiements.some(p => p.studentId === s.id) || estBoursier(s) || !!s?.excluStats;
  const totalEntrees = paiements.reduce((s, p) => { const el = students.find(x => x.id === p.studentId); return (!el || el.excluStats) ? s : s + Number(p.montant); }, 0);
  const totalDepenses = depenses.reduce((s, d) => s + Number(d.montant), 0);
  const totalPaieVersee = paieHist.reduce((s, p) => staff.some(st => st.id === p.staffId) ? s + Number(p.montant) : s, 0);
  const bilan = totalEntrees - totalDepenses - totalPaieVersee;

  /* ---------- Actions Élèves / Classes ---------- */
  const saveEleve = () => {
    if (!eleveForm.prenoms || !eleveForm.nom) return;
    if (eleveForm.matricule && students.some(s => s.id !== eleveForm.id && s.matricule.trim().toLowerCase() === eleveForm.matricule.trim().toLowerCase())) {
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
      setStudents(prev => prev.map(s => s.id === eleveForm.id ? eleveForm : s));
    } else {
      setStudents(prev => [...prev, { ...eleveForm, id: uid("e") }]);
    }
    setEleveForm(null);
  };
  const envoyerCorbeille = (type, data, label) => setCorbeille(prev => [...prev, { id: uid("cb"), type, data, label, dateSuppression: today, anneeScolaire: config.anneeScolaire }]);
  const restaurerDepuisCorbeille = (cbId) => {
    const item = corbeille.find(c => c.id === cbId);
    if (!item) return;
    if ((item.type === "eleve" || item.type === "paiement") && item.anneeScolaire && item.anneeScolaire !== config.anneeScolaire) {
      if (!window.confirm(`Attention : cet élément a été supprimé pendant l'année scolaire ${item.anneeScolaire}, et vous êtes actuellement sur ${config.anneeScolaire}. Ses notes/paiements pourraient ne pas correspondre à l'année en cours. Continuer la restauration quand même ?`)) return;
    }
    if (item.type === "eleve") {
      const mat = (item.data.student.matricule || "").trim().toLowerCase();
      if (mat && students.some(x => (x.matricule || "").trim().toLowerCase() === mat)) window.alert(`Attention : le matricule "${item.data.student.matricule}" est déjà utilisé par un autre élève. Corrigez-le dans le menu Élèves après la restauration.`);
      const classeExiste = classes.some(c => c.id === item.data.student.classeId);
      if (!classeExiste) window.alert("Attention : la classe de cet élève n'existe plus (elle a été supprimée entre-temps). L'élève sera restauré sans classe — pensez à lui en réattribuer une dans le menu Élèves.");
      setStudents(prev => [...prev, { ...item.data.student, classeId: classeExiste ? item.data.student.classeId : null }]);
      const trancheIds = new Set(tranchesEcole.map(t => t.id));
      const paiementsValides = item.data.paiements.map(p => trancheIds.has(p.trancheId) ? p : { ...p, trancheId: null });
      if (paiementsValides.some(p => p.trancheId === null)) window.alert("Attention : au moins une tranche de paiement liée à cet élève n'existe plus — vérifiez ses paiements après restauration.");
      setPaiements(prev => [...prev, ...paiementsValides]);
      setNotes(prev => [...prev, ...item.data.notes]);
      setConduites(prev => [...prev, ...item.data.conduites]);
    } else if (item.type === "orphelins") {
      window.alert("Ces données n'ont plus d'élève ni de membre du personnel rattaché : elles sont gardées ici par sécurité et ne peuvent pas être remises en place automatiquement.");
      return;
    } else if (item.type === "classe") {
      setClasses(prev => [...prev, item.data]);
    } else if (item.type === "staff") {
      setStaff(prev => [...prev, item.data.staffMember]);
      setPaieHist(prev => [...prev, ...item.data.paieHist]);
    } else if (item.type === "paiement") {
      const eleveExiste = students.some(s => s.id === item.data.studentId);
      if (!eleveExiste) { window.alert("Impossible de restaurer : l'élève concerné par ce paiement n'existe plus."); return; }
      const trancheExiste = tranchesEcole.some(t => t.id === item.data.trancheId);
      if (!trancheExiste) window.alert("Attention : la tranche de paiement concernée n'existe plus — vérifiez ce paiement après restauration.");
      setPaiements(prev => [...prev, item.data]);
    } else if (item.type === "depense") {
      setDepenses(prev => [...prev, item.data]);
    } else if (item.type === "materiel") {
      setMateriels(prev => [...prev, item.data]);
    } else if (item.type === "budget") {
      setBudgets(prev => [...prev, item.data]);
    }
    setCorbeille(prev => prev.filter(c => c.id !== cbId));
  };
  const supprimerDefinitivementCorbeille = (cbId) => {
    if (!window.confirm("Supprimer définitivement ? Cette action est irréversible, même via la corbeille.")) return;
    setCorbeille(prev => prev.filter(c => c.id !== cbId));
  };

  const deleteEleve = (id) => {
    const student = students.find(s => s.id === id);
    if (!student) return;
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
  const importElevesCSV = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const lignes = parseCSV(e.target.result);
      if (lignes.length < 2) { window.alert("Fichier vide ou illisible."); return; }
      const entetes = lignes[0].map(h => h.trim().toLowerCase());
      const idx = (nom) => entetes.indexOf(nom);
      const iPrenoms = idx("prénoms"), iNom = idx("nom"), iSexe = idx("sexe"), iNaissance = idx("naissance"),
        iMatricule = idx("matricule"), iClasse = idx("classe"), iStatut = idx("statut"), iParent = idx("parent"), iTel = idx("téléphone");

      const nouveaux = []; const classesIntrouvables = new Set(); const dejaExistants = [];
      for (let i = 1; i < lignes.length; i++) {
        const l = lignes[i];
        if (!l.some(v => v && v.trim())) continue;
        const nomClasse = iClasse >= 0 ? (l[iClasse] || "").trim() : "";
        const classe = classes.find(c => c.nom.toLowerCase() === nomClasse.toLowerCase());
        if (nomClasse && !classe) classesIntrouvables.add(nomClasse);
        const matriculeLigne = iMatricule >= 0 ? (l[iMatricule] || "").trim() : "";
        if (matriculeLigne && students.some(s => s.matricule.trim().toLowerCase() === matriculeLigne.toLowerCase())) {
          dejaExistants.push(matriculeLigne);
          continue;
        }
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
    reader.readAsText(file, "UTF-8");
  };
  const importRegistreCSV = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const lignes = parseCSV(e.target.result);
      if (lignes.length < 2) { window.alert("Fichier vide ou illisible."); return; }
      const entetes = lignes[0].map(h => h.trim().toLowerCase());
      const iMatricule = entetes.indexOf("matricule");
      const iPaye = entetes.indexOf("montant total payé");
      if (iMatricule === -1 || iPaye === -1) { window.alert('Le fichier doit contenir au moins les colonnes "Matricule" et "Montant total payé".'); return; }

      const aCreer = []; const introuvables = []; const dejaExistants = [];
      for (let i = 1; i < lignes.length; i++) {
        const l = lignes[i];
        if (!l.some(v => v && v.trim())) continue;
        const matricule = (l[iMatricule] || "").trim();
        const montant = Number((l[iPaye] || "0").replace(/[^\d.-]/g, "")) || 0;
        const eleve = students.find(s => s.matricule.trim().toLowerCase() === matricule.toLowerCase());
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
    reader.readAsText(file, "UTF-8");
  };
  const handlePhoto = (file) => {
    const reader = new FileReader();
    reader.onload = () => setEleveForm(f => ({ ...f, photo: reader.result }));
    reader.readAsDataURL(file);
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
    setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), periodes: [...configNiveau(niveau).periodes, nom.trim()] } }));
  };
  const renamePeriodeNiveau = (niveau, index, val) => {
    const ancien = configNiveau(niveau).periodes[index];
    setConfigNiveaux(prev => ({ ...prev, [niveau]: { ...configNiveau(niveau), periodes: configNiveau(niveau).periodes.map((p, i) => i === index ? val : p) } }));
    if (ancien && ancien !== val) {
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
    const archiveExistante = archives[nouvelle];
    const donneesCibles = archiveExistante || { notes: [], paiements: [], paieHist: [], depenses: [], materiels: [], studentClasses: null, configNiveaux: null, matieresConfig: null, tranchesEcole: null };

    if (archiveExistante && !archiveExistante.studentClasses) {
      if (!window.confirm(`Attention : les données de ${nouvelle} ont été archivées avant une correction technique importante. La classe de chaque élève, ainsi que les frais/barème/matières de cette année, pourraient ne pas être restaurés fidèlement — vérifiez-les manuellement après le changement si besoin.\n\nContinuer quand même ?`)) return;
    }

    // Étape 1 : mémoriser la classe de chaque élève, ET les réglages (frais, barème, matières, tranches) tels qu'ils étaient durant l'année qu'on quitte
    const studentClassesQuittee = {};
    const studentStatutsQuittee = {};
    students.forEach(s => { studentClassesQuittee[s.id] = s.classeId; studentStatutsQuittee[s.id] = s.statut || "Nouveau"; });
    setArchives(prev => ({ ...prev, [anneeQuittee]: { notes, paiements, paieHist, depenses, materiels, studentClasses: studentClassesQuittee, studentStatuts: studentStatutsQuittee, configNiveaux, matieresConfig, tranchesEcole } }));

    if (donneesCibles.studentClasses) {
      // On a déjà visité cette année auparavant : on restaure exactement la classe de chacun telle qu'elle était, sans recalculer.
      setStudents(prev => prev.map(s => {
        const restaure = donneesCibles.studentClasses[s.id] ? { ...s, classeId: donneesCibles.studentClasses[s.id] } : s;
        // Statut (Nouveau/Ancien) tel qu'il était durant cette année, si on l'avait mémorisé ; sinon on ne touche à rien.
        return donneesCibles.studentStatuts && donneesCibles.studentStatuts[s.id] ? { ...restaure, statut: donneesCibles.studentStatuts[s.id] } : restaure;
      }));
    } else {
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
    // Étape 2 : réglages (frais, barème, matières, tranches) — restaurés si l'année a déjà été visitée, sinon on garde ceux en cours comme point de départ de la nouvelle année.
    if (donneesCibles.configNiveaux) setConfigNiveaux(donneesCibles.configNiveaux);
    if (donneesCibles.matieresConfig) setMatieresConfig(donneesCibles.matieresConfig);
    if (donneesCibles.tranchesEcole) setTranchesEcole(donneesCibles.tranchesEcole);
    setConfig(prev => ({ ...prev, anneeScolaire: nouvelle }));
    setAnneeEnAttente(null);
  };
  const deleteClasse = (id) => {
    const n = students.filter(s => s.classeId === id).length;
    if (n > 0) { window.alert(`Impossible de supprimer cette classe : ${n} élève(s) y sont encore inscrit(s). Déplacez-les d'abord vers une autre classe.`); return; }
    const classe = classes.find(c => c.id === id);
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
    if (!matiereForm.nom || !matiereForm.coef) return;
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
    if (aDesNotes && !window.confirm("Des notes existent déjà pour cette matière. Les supprimer ne les efface pas de la base, mais elles deviendront invisibles (bulletin, saisie de notes) tant que cette matière n'est pas recréée à l'identique. Continuer ?")) return;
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
      const classeIdEleve = students.find(s => s.id === studentId)?.classeId;
      const periodesClasse = configNiveau(niveauDe(classeIdEleve)).periodes;
      const vals = periodesClasse.map(per => notes.find(n => n.studentId === studentId && n.matiereId === matiereId && n.trimestre === per)?.note).filter(v => v != null);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    }
    return notes.find(n => n.studentId === studentId && n.matiereId === matiereId && n.trimestre === trimestre)?.note ?? null;
  };
  const rangMatiere = (matiereId, trimestre, studentId) => {
    const classeId = students.find(s => s.id === studentId)?.classeId;
    const eleves = students.filter(s => s.classeId === classeId);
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
    return sc ? sp / sc : null;
  };
  const classementClasse = (classeId, trimestre) => {
    const eleves = students.filter(s => s.classeId === classeId);
    return eleves.map(s => ({ student: s, moyenne: moyenneEleve(s.id, classeId, trimestre) }))
      .sort((a, b) => { if (a.moyenne == null) return 1; if (b.moyenne == null) return -1; return b.moyenne - a.moyenne; });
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
  const enregistrerPaiement = () => {
    if (!paieForm.studentId || !paieForm.trancheId || !paieForm.montant) return;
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
    setPaiements(prev => [...prev, { id, ...paieForm, montant: Number(paieForm.montant), date: today }]);
    setPaieForm({ studentId: "", trancheId: "", montant: "", mode: "Espèces" });
    setTranscriptVocalPaiement("");
    setRecuId(id);
  };
  const [paiementEnEdition, setPaiementEnEdition] = useState(null);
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
    if (paiement) { const el = students.find(s => s.id === paiement.studentId); envoyerCorbeille("paiement", paiement, `Paiement de ${el ? `${el.prenoms} ${el.nom}` : "élève inconnu"} — ${fmt(paiement.montant, config.devise)}`); }
    setPaiements(prev => prev.filter(p => p.id !== id));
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
    else setMateriels(prev => [...prev, { ...materielForm, id: uid("mat") }]);
    setMaterielForm(null);
  };
  const deleteMateriel = (id) => {
    const m = materiels.find(x => x.id === id);
    if (m) envoyerCorbeille("materiel", m, `Matériel : ${m.nom}`);
    setMateriels(prev => prev.filter(x => x.id !== id));
  };

  /* ---------- Logo de l'établissement ---------- */
  const handleLogo = (file) => {
    const reader = new FileReader();
    reader.onload = () => setConfig(prev => ({ ...prev, logo: reader.result }));
    reader.readAsDataURL(file);
  };

  /* ---------- Écran de connexion principal ---------- */
  if (authChecking) {
    return <div className="f-body" style={{ minHeight: "100vh", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>{FONTS}Chargement…</div>;
  }

  if (!session) {
    const seConnecter = async () => {
      setPwdErr(false);
      const { error } = await supabase.auth.signInWithPassword({ email, password: pwd });
      if (error) setPwdErr(true);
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
          {pwdErr && <div style={{ color: C.rose, fontSize: 12, marginBottom: 8 }}>E-mail ou mot de passe incorrect.</div>}
          <Btn style={{ width: "100%", justifyContent: "center" }} onClick={seConnecter}><Lock size={14} /> Se connecter</Btn>
          <div style={{ fontSize: 10, color: C.textSoft, marginTop: 12 }}>Le compte se crée depuis le tableau de bord Supabase (Authentication → Users).</div>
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
            Les données ont été modifiées depuis un autre appareil ou un autre onglet. Pour ne rien écraser, cette page n'enregistre plus. Rechargez pour récupérer la version la plus récente, puis refaites vos dernières modifications s'il y en a.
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
    return <div className="f-body" style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center" }}>{FONTS}Chargement des données…</div>;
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
    const elevesListe = students.filter(s => s.classeId === classeListe.id && eligiblePourListes(s)).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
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
        <div className="no-print" style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Figurent ici les élèves ayant déjà effectué un versement, ainsi que les boursiers et les élèves signalés en case discrète.</div>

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
                <Td>{item.dateSuppression}</Td>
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
        <Card style={{ textAlign: "center" }}><div className="f-mono" style={{ fontSize: 24, color: C.sage, fontWeight: 600 }}>{notes.filter(n => students.some(s => s.id === n.studentId)).length}</div><div style={{ fontSize: 11, color: C.textSoft }}>notes saisies</div></Card>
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
    const selStudents = classeSelectionnee ? students.filter(s => s.classeId === classeSelectionnee) : [];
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
              <ChampNiveau valeur={c.niveau || ""} onValider={(v) => changerNiveauClasse(c.id, v)} />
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
                      <Input value={p} onChange={e => renamePeriodeNiveau(niveauConfigOuvert, i, e.target.value)} style={{ flex: 1 }} />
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
              <tbody>{[...selStudents].sort((a, b) => a.prenoms.localeCompare(b.prenoms)).map(s => (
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
    const eleves = students.filter(s => s.classeId === saisieClasse && eligiblePourListes(s)).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
    const noteA = (studentId, matiereId, periode) => notes.find(n => n.studentId === studentId && n.matiereId === matiereId && n.trimestre === periode)?.note ?? null;

    // 1ère à 6ème : une seule fiche en paysage, toutes les matières de la classe, note de composition uniquement.
    const fichePrimaire = cycleDeNiveau(niveauSaisie) === "primaire";
    if (ficheNotesView) {
      return (
        <div>
          {fichePrimaire && <style>{`@media print { @page { size: landscape; } }`}</style>}
          <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <Btn kind="ghost" onClick={() => setFicheNotesView(false)}><X size={13} /> Fermer l'aperçu</Btn>
            <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
            <Btn kind="ghost" onClick={() => exportCSV(
              `fiche-de-notes-${classeSaisie?.nom}.csv`,
              fichePrimaire ? ["N°", "Prénoms et Nom", "Matricule", ...matieres.map(m => m.nom)] : ["N°", "Prénoms et Nom", "Matricule", "Sexe", "MCours", "MCompo", "MG"],
              eleves.map((s, i) => fichePrimaire ? [i + 1, `${s.prenoms} ${s.nom}`, s.matricule, ...matieres.map(() => "")] : [i + 1, `${s.prenoms} ${s.nom}`, s.matricule, s.sexe, "", "", ""])
            )}><Download size={13} /> Exporter vers Excel</Btn>
          </div>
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

            <div className="f-display" style={{ textAlign: "center", fontWeight: 700, fontSize: 22, color: C.text, margin: "18px 0 14px", textTransform: "uppercase" }}>Fiche de notes</div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 16, fontWeight: 700 }}>
              <div>Classe : {classeSaisie?.nom}</div>
              {fichePrimaire
                ? <div>Période : ………………………………… — Note de composition (sur {configNiveau(niveauSaisie).bareme})</div>
                : <div>Matière : ……………………………………………………</div>}
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, border: `1px solid ${C.text}` }}>
              <thead><tr>
                {fichePrimaire ? (<>
                  {["N°", "Prénoms et Nom", "Matricule"].map(h => (
                    <th key={h} style={{ background: C.ink, color: "#fff", padding: "8px 6px", textAlign: h === "Prénoms et Nom" ? "left" : "center", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>{h}</th>
                  ))}
                  {matieres.map(m => (
                    <th key={m.id} style={{ background: C.ink, color: "#fff", padding: "6px 4px", textAlign: "center", fontSize: 10.5, border: `1px solid ${C.ink}`, lineHeight: 1.2 }}>
                      {m.nom}<div style={{ fontWeight: 400, fontSize: 9, opacity: .85 }}>coef {m.coef}</div>
                    </th>
                  ))}
                </>) : ["N°", "Prénoms et Nom", "Matricule", "Sexe", "MCours", "MCompo", "MG"].map(h => (
                  <th key={h} style={{ background: C.ink, color: "#fff", padding: "8px 6px", textAlign: h === "Prénoms et Nom" ? "left" : "center", fontSize: 11, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {eleves.map((s, i) => (
                  <tr key={s.id} style={{ pageBreakInside: "avoid" }}>
                    <td style={{ padding: "10px 6px", textAlign: "center", border: `1px solid ${C.line}` }}>{i + 1}</td>
                    <td style={{ padding: "10px 6px", fontWeight: 600, whiteSpace: fichePrimaire ? "nowrap" : "normal", border: `1px solid ${C.line}` }}>{s.prenoms} {s.nom}</td>
                    <td className="f-mono" style={{ padding: "10px 6px", textAlign: "center", border: `1px solid ${C.line}` }}>{s.matricule}</td>
                    {fichePrimaire ? matieres.map(m => <td key={m.id} style={{ padding: "10px 6px", border: `1px solid ${C.line}` }}></td>) : (<>
                      <td style={{ padding: "10px 6px", textAlign: "center", border: `1px solid ${C.line}` }}>{s.sexe}</td>
                      <td style={{ padding: "10px 6px", border: `1px solid ${C.line}` }}></td>
                      <td style={{ padding: "10px 6px", border: `1px solid ${C.line}` }}></td>
                      <td style={{ padding: "10px 6px", border: `1px solid ${C.line}` }}></td>
                    </>)}
                  </tr>
                ))}
                {!eleves.length && <tr><td style={{ textAlign: "center", color: C.textSoft, padding: 10, border: `1px solid ${C.line}` }} colSpan={fichePrimaire ? 3 + Math.max(matieres.length, 1) : 7}>Aucun élève dans cette classe.</td></tr>}
              </tbody>
            </table>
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
            )}><Download size={13} /> Exporter vers Excel</Btn>
            <Btn kind="ghost" onClick={() => setFicheNotesView(true)}><Printer size={13} /> Imprimer fiche de notes vierge</Btn>
          </div>
        </div>

        {matieres.length > 0 && periodesClasse.length > 0 && eleves.length > 0 && (
          <Pliable key="pl-Dictée vocale des notes" titre="Dictée vocale des notes (élève par élève ou matière par matière)" className="no-print" style={{ background: C.paperCard }}>
            <DicteeVocale key={saisieClasse} eleves={eleves} matieres={matieres} periodes={periodesClasse} bareme={configNiveau(niveauSaisie).bareme} noteA={noteA} setNote={setNote} />
          </Pliable>
        )}

        {!matieres.length ? (
          <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucune matière configurée pour cette classe. Rendez-vous dans le menu <b>Classes</b> (bouton "Configurer notes") pour ajouter les matières et coefficients de cette classe.</div></Card>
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
                    <td style={{ padding: "7px 10px", fontWeight: 600, whiteSpace: "nowrap", border: `1px solid ${C.line}` }}>{s.prenoms} {s.nom}<div className="f-mono" style={{ fontWeight: 400, fontSize: 10.5, color: C.textSoft }}>Matricule : {s.matricule}</div></td>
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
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
          <div className="f-display" style={{ padding: 12, fontWeight: 700 }}>{config.etablissement} — Rapport des matériels didactiques</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><Th>Matériel</Th><Th>Quantité</Th><Th>Classe / Emplacement</Th><Th>État</Th><Th>Entrée</Th><Th className="no-print">Actions</Th></tr></thead>
            <tbody>
              {liste.map(m => (
                <tr key={m.id}>
                  <Td style={{ fontWeight: 600 }}>{m.nom}</Td>
                  <Td className="f-mono">{m.quantite}</Td>
                  <Td>{classes.find(c => c.id === m.classeId)?.nom || "Magasin"}</Td>
                  <Td>{m.etat}</Td>
                  <Td>{m.dateEntree}</Td>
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
        const vals = periodesClasse.map(per => notesSource.find(n => n.studentId === studentId && n.matiereId === matiereId && n.trimestre === per)?.note).filter(v => v != null);
        return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
      }
      return notesSource.find(n => n.studentId === studentId && n.matiereId === matiereId && n.trimestre === trimestre)?.note ?? null;
    };
    const moyenneDe = (studentId) => {
      let sc = 0, sp = 0;
      matieres.forEach(m => { const n = noteDeSrc(studentId, m.id, periodeChoisie); if (n != null) { sc += Number(m.coef); sp += n * Number(m.coef); } });
      return sc ? sp / sc : null;
    };

    const eleves = students.filter(s => s.classeId === resultatClasse);
    const resultats = eleves.map(s => ({ student: s, moyenne: moyenneDe(s.id) }))
      .sort((a, b) => { if (a.moyenne == null) return 1; if (b.moyenne == null) return -1; return b.moyenne - a.moyenne; });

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
            <div key={r.student.id} className="print-area" style={{ pageBreakAfter: i < admisAttestation.length - 1 ? "always" : "auto", marginBottom: 16 }}>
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
          <style>{`@media print { @page { size: landscape; } }`}</style>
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
              <div className="print-area" style={{ pageBreakAfter: i < top3.length - 1 ? "always" : "auto", marginBottom: 16 }}>
                {renderSatisfecitEleve(r)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div>
        <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Résultats</div>
        <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Classement imprimable de la classe, par trimestre, semestre ou en annuel.</div>

        <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Select value={resultatClasse} onChange={e => { setResultatClasse(e.target.value); setResultatPeriode(""); }}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
          <Select value={anneeChoisie} onChange={e => setResultatAnnee(e.target.value)}>{anneesDisponibles.map(a => <option key={a} value={a}>{a}</option>)}</Select>
          <Select value={periodeChoisie} onChange={e => setResultatPeriode(e.target.value)}>
            {periodesClasse.map(p => <option key={p} value={p}>{p}</option>)}
            <option value="ANNUEL">Annuel (moyenne des périodes)</option>
          </Select>
          <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
          {periodeChoisie === "ANNUEL" && !estGrandeSection && (
            <Btn kind="brass" onClick={() => setSatisfecitView(true)}><Award size={13} /> Générer les satisfécits (Top 3)</Btn>
          )}
          {periodeChoisie === "ANNUEL" && estGrandeSection && (
            <Btn kind="brass" onClick={() => setAttestationView(true)}><Award size={13} /> Générer les attestations (admis)</Btn>
          )}
        </div>

        {anneeChoisie !== config.anneeScolaire && (
          <div className="no-print" style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Année archivée : les notes affichées sont celles de {anneeChoisie}, mais la liste des élèves reflète leur classe actuelle.</div>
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
              {resultats.map(r => {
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
              {!resultats.length && <tr><td style={{ textAlign: "center", color: C.textSoft, padding: 10, border: `1px solid ${C.line}` }} colSpan={5}>Aucun élève dans cette classe.</td></tr>}
            </tbody>
          </table>

          <div className="f-display" style={{ fontWeight: 700, fontSize: 13, margin: "20px 0 8px" }}>Statistiques de la classe</div>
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
          </table>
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
    const eleves = students.filter(s => s.classeId === statSaisieClasse && eligiblePourListes(s)).sort((a, b) => a.prenoms.localeCompare(b.prenoms));

    const analyse = eleves.map(s => {
      const problemes = matieres.map(m => {
        const n = notes.find(x => x.studentId === s.id && x.matiereId === m.id && x.trimestre === periodeChoisie)?.note;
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
          <Card><div style={{ fontSize: 12, color: C.textSoft }}>Aucune matière configurée pour ce niveau (menu Classes → Configurer notes).</div></Card>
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
    const moyenne = sommeCoef ? (sommePondere / sommeCoef) : null;

    return (
      <Card>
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
          <div style={{ marginTop: 4 }}><b>DATE ET LIEU DE NAISSANCE :</b> {eleve.naissance}{eleve.lieuNaissance ? ` à ${eleve.lieuNaissance}` : ""}</div>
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
                    const val = notes.find(x => x.studentId === studentId && x.matiereId === m.id && x.trimestre === per)?.note;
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
                  <td style={{ padding: "6px 8px", textAlign: "center", border: `1px solid ${C.line}` }}>{rangMatiere(m.id, bulTrimestre, studentId)}</td>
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
          <Btn kind="ghost" onClick={() => { setBulEleve(studentId); setTimeout(() => window.print(), 50); }}><Printer size={13} /> Imprimer ce bulletin</Btn>
          <Btn kind="brass" onClick={() => envoyerWhatsApp(eleve.telephone, `Bulletin de notes — ${config.etablissement}\nÉlève : ${eleve.prenoms} ${eleve.nom}\nClasse : ${classeEleve?.nom}\nPériode : ${estAnnuel ? "Annuel" : bulTrimestre}\nMoyenne : ${moyenne != null ? moyenne.toFixed(2) : "—"} / ${bareme}\nRang : ${rangGeneral(studentId, classeId, bulTrimestre)}\nAppréciation : ${appreciationGenerale(moyenne, bareme)}`)}>Envoyer par WhatsApp</Btn>
        </div>
      </Card>
    );
  };

  const renderImpressionTousBulletins = () => {
    const eleves = students.filter(s => s.classeId === bulClasse && eligiblePourListes(s)).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
    return (
      <div>
        <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <Btn kind="ghost" onClick={() => setPrintAllView(false)}><X size={13} /> Fermer l'aperçu</Btn>
          <Btn onClick={() => window.print()}><Printer size={13} /> Imprimer les {eleves.length} bulletins</Btn>
        </div>
        {eleves.map(s => (
          <div key={s.id} style={{ pageBreakAfter: "always" }}>{renderBulletinEleve(s.id)}</div>
        ))}
      </div>
    );
  };

  const renderListeAnnuelleNotes = () => {
    if (!classes.length) return <Card><div style={{ textAlign: "center", color: C.textSoft, padding: 20 }}>Aucune classe n'existe encore.</div></Card>;
    const classeListe = classes.find(c => c.id === bulClasse) || classes[0];
    const niveauListe = niveauDe(classeListe.id);
    const matieresListe = matieresConfig[niveauListe] || [];
    const elevesListe = students.filter(s => s.classeId === classeListe.id && eligiblePourListes(s)).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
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
              {matieresListe.map(m => <th key={m.id} style={{ background: C.ink, color: "#fff", padding: "7px 6px", fontSize: 10, textTransform: "uppercase", border: `1px solid ${C.ink}` }}>{m.nom}</th>)}
            </tr></thead>
            <tbody>
              {elevesListe.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, textAlign: "center" }}>{i + 1}</td>
                  <td style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${C.line}`, fontWeight: 600 }}>{s.prenoms} {s.nom}</td>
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
    const classeEleves = students.filter(s => s.classeId === bulClasse && eligiblePourListes(s)).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
    const classement = classementClasse(bulClasse, bulTrimestre);

    return (
      <div>
        <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600, marginBottom: 4 }}>Bulletin — configuration du responsable</div>
        <div style={{ color: C.textSoft, fontSize: 13, marginBottom: 16 }}>Bulletin par trimestre, calculé automatiquement à partir des matières et coefficients configurés pour chaque classe (menu Classes).</div>

        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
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
          <div style={{ fontSize: 10.5, color: C.textSoft, marginTop: 10 }}>Le barème, les matières/coefficients et les trimestres/semestres de chaque classe se configurent désormais dans le menu <b>Classes</b> (bouton "Configurer notes").</div>
        </Pliable>

        <Pliable key="pl-classement" className="no-print" titre={`Classement — ${classes.find(c => c.id === bulClasse)?.nom || ""} (${bulTrimestre === "ANNUEL" ? "Annuel" : bulTrimestre})`}>
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
            <Btn onClick={() => setPrintAllView(true)}><Printer size={13} /> Imprimer tous les bulletins de la classe</Btn>
          </div>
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
    if (!comptaAuthed) return (
      <Card style={{ width: 320, margin: "40px auto", textAlign: "center" }}>
        <Lock size={22} color={C.brass} style={{ marginBottom: 8 }} />
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Accès Comptabilité</div>
        <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>Statistiques, paiements et finances sont réservés au comptable.</div>
        <Input type="password" placeholder="Mot de passe comptabilité" value={comptaPwd} onChange={e => { setComptaPwd(e.target.value); setComptaErr(false); }}
          onKeyDown={e => e.key === "Enter" && (comptaPwd === config.comptaPassword ? setComptaAuthed(true) : setComptaErr(true))}
          style={{ width: "100%", marginBottom: 8, boxSizing: "border-box" }} />
        {comptaErr && <div style={{ color: C.rose, fontSize: 12, marginBottom: 8 }}>Mot de passe incorrect.</div>}
        <Btn style={{ width: "100%", justifyContent: "center" }} onClick={() => comptaPwd === config.comptaPassword ? setComptaAuthed(true) : setComptaErr(true)}>Déverrouiller</Btn>
      </Card>
    );

    const recu = recuId ? paiements.find(p => p.id === recuId) : null;
    const totalG = students.filter(s => s.sexe === "M").length, totalF = students.filter(s => s.sexe === "F").length;
    const subtabs = COMPTA_ONGLETS;

    return (
      <div>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div className="f-display" style={{ fontSize: 22, color: C.text, fontWeight: 600 }}>Comptabilité</div>
          <Btn kind="ghost" onClick={() => setComptaAuthed(false)}><Lock size={13} /> Verrouiller</Btn>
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
              <Card className="print-area" style={{ padding: 0, overflowX: "auto" }}>
                <div className="f-display" style={{ padding: 12, fontWeight: 700 }}>{config.etablissement} — {classes.find(c => c.id === suiviClasse)?.nom}</div>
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
                          <Td className="f-mono">{s.matricule}</Td>
                          <Td>{s.sexe}</Td><Td>{s.parent}</Td><Td>{s.telephone}</Td>
                          <Td className="f-mono">{fmt(paye)}</Td>
                          <Td className="f-mono">{fmt(reste > 0 ? reste : 0)}</Td>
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
          const liste = students.filter(s => s.classeId === redevablesClasse && eligiblePourListes(s) && studentReste(s) > 0).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
          return (
            <div>
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <Select value={redevablesClasse} onChange={e => setRedevablesClasse(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</Select>
                <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer la liste</Btn>
              </div>
              <Card className="print-area" style={{ padding: 0, overflowX: "auto" }}>
                <div className="f-display" style={{ padding: 12, fontWeight: 700 }}>{config.etablissement} — Liste des redevables — {classes.find(c => c.id === redevablesClasse)?.nom}</div>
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
                        <Td className="f-mono" style={{ color: C.rose, fontWeight: 700 }}>{fmt(studentReste(s))}</Td>
                      </tr>
                    ))}
                    {!liste.length && <tr><Td style={{ textAlign: "center", color: C.textSoft }} colSpan={7}>Aucun redevable dans cette classe — tous les paiements sont à jour.</Td></tr>}
                  </tbody>
                </table>
              </Card>
            </div>
          );
        })()}

        {compTab === "registre" && (() => {
          const liste = [...students].sort((a, b) => a.prenoms.localeCompare(b.prenoms));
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
          const liste = students.filter(s => s.classeId === rappelClasse && eligiblePourListes(s) && studentReste(s) > 0).sort((a, b) => a.prenoms.localeCompare(b.prenoms));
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
                {students.filter(s => s.classeId === paieClasseFiltre && (!paieRecherche || `${s.prenoms} ${s.nom} ${s.matricule}`.toLowerCase().includes(paieRecherche.toLowerCase()))).sort((a, b) => a.prenoms.localeCompare(b.prenoms)).map(s => <option key={s.id} value={s.id}>{nomMat(s)}</option>)}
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
              const numero = paiements.findIndex(p => p.id === recu.id) + 1;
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
                <div className="print-area" style={{ marginTop: 16, border: `2px solid ${C.ink}`, borderRadius: 4, padding: 22, background: "#fff", boxSizing: "border-box" }}>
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
                      <div style={{ fontSize: 11, color: C.textSoft, marginTop: 4 }}>DATE : {dateHeure}</div>
                    </div>
                  </div>

                  <Section title="Informations élève" />
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}><tbody>
                    <Row label="Nom et Prénoms" value={`${el?.nom} ${el?.prenoms}`} bold />
                    <Row label="Matricule" value={el?.matricule} />
                    <Row label="Statut" value={el?.statut || "Nouveau"} />
                  </tbody></table>

                  <Section title="Informations scolaire" />
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}><tbody>
                    <Row label="Classe" value={classeEl?.nom} />
                    <Row label="Libellé classe" value={classeEl?.nom} />
                    <Row label="Année scolaire" value={config.anneeScolaire} />
                  </tbody></table>

                  <Section title="Informations paiement" />
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}><tbody>
                    <Row label="Libellé paiement" value={tranchesEcole.find(t => t.id === recu.trancheId)?.nom} />
                    <Row label="Montant à payer" value={fmt(attendu)} />
                    <Row label="Montant payé" value={fmt(paye)} bold />
                    <Row label="Date de paiement" value={recu.date} />
                    <Row label="Reste à payer" value={reste > 0 ? fmt(reste) : "—"} bold />
                  </tbody></table>

                  <div style={{ marginTop: 40, fontSize: 10.5, fontStyle: "italic", color: C.textSoft }}>Merci de conserver ce reçu.</div>

                  <div className="no-print" style={{ display: "flex", gap: 8, marginTop: 16 }}>
                    <Btn kind="ghost" onClick={() => window.print()}><Printer size={13} /> Imprimer le reçu</Btn>
                    <Btn kind="brass" onClick={() => envoyerWhatsApp(el?.telephone, `Reçu de paiement — ${config.etablissement}\nÉlève : ${el?.prenoms} ${el?.nom}\nClasse : ${classeEl?.nom}\nLibellé : ${tranchesEcole.find(t => t.id === recu.trancheId)?.nom}\nMontant payé : ${fmt(paye)}\nDate : ${recu.date}${reste > 0 ? `\nReste à payer : ${fmt(reste)}` : ""}\nMerci de votre confiance.`)}>Envoyer par WhatsApp</Btn>
                  </div>
                </div>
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
          const comptes = students.filter(st => !st.excluStats && (paiements.some(p => p.studentId === st.id) || estBoursier(st)));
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
            <div style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${C.line}`, fontSize: 11.5, color: C.textSoft }}>
              Le mot de passe comptabilité n'est plus modifiable depuis cet écran. Pour le changer, ouvrez votre projet Supabase → Table Editor → table <b>app_state</b> → ligne <b>main</b> → modifiez le champ <b>comptaPassword</b> dans la colonne "data".
            </div>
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
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
              <Btn kind="ghost" className="no-print" onClick={() => window.print()}><Printer size={13} /> Imprimer</Btn>
            </div>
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
                <tbody>{classes.map(c => { const st = classStats(c.id); return <tr key={c.id}><Td>{c.nom}</Td><Td>{st.garcons}</Td><Td>{st.filles}</Td><Td className="f-mono">{st.total}</Td></tr>; })}</tbody>
              </table>
            </Card>
            <Card>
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
                <div className="f-display" style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>{config.etablissement} — Rapport de {moisLabel}</div>

                <div style={{ fontWeight: 700, marginBottom: 6 }}>Dépenses du mois</div>
                <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
                  <thead><tr><Th>Date</Th><Th>Catégorie</Th><Th>Description</Th><Th>Montant</Th></tr></thead>
                  <tbody>
                    {depensesMois.map(d => <tr key={d.id}><Td>{d.date}</Td><Td style={{ fontWeight: 600 }}>{d.categorie}</Td><Td>{d.description}</Td><Td className="f-mono">{fmt(d.montant)}</Td></tr>)}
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
    <div className="f-body" style={{ minHeight: "100vh", background: C.paper, display: "flex" }}>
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
          <button onClick={() => supabase.auth.signOut()} style={{ background: "none", border: "none", color: "#B9C4B9", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <LogOut size={16} />{sidebarOpen && <span style={{ fontSize: 12 }}>Déconnexion</span>}
          </button>
        </div>
      </div>
      <div style={{ flex: 1, padding: 24, overflowY: "auto" }}>{pages[menu]()}</div>
    </div>
  );
}

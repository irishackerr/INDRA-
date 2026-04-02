import { useState, useEffect, useRef } from "react";

// ── DATA ──────────────────────────────────────────────────────────────────
const COMMITTEES = {
  lok_sabha: {
    name: "Lok Sabha", full: "Lok Sabha — House of the People",
    parties: ["BJP","INC","SP","AITC","DMK","BSP","NCP","CPI(M)","TDP","YSRCP","Shiv Sena","JDU"],
    roles: ["Speaker","Deputy Speaker","Leader of Opposition","Floor Leader","Chief Whip","Parliamentary Secretary"],
    procedures: ["Zero Hour","Question Hour","Bill Introduction","No-Confidence Motion","Adjournment Motion","Calling Attention"],
    topics: ["The Uniform Civil Code Bill 2024","National Education Policy Implementation","Farm Laws and Agricultural Reforms","Digital India and Data Protection Bill","Internal Security and Anti-Terror Legislation"],
  },
  rajya_sabha: {
    name: "Rajya Sabha", full: "Rajya Sabha — Council of States",
    parties: ["BJP","INC","AITC","DMK","CPI(M)","AAP","NCP","BRS","BJD","Nominated Member","IUML","SDF"],
    roles: ["Chairman","Deputy Chairman","Leader of the House","Leader of Opposition","Secretary General","Deputy Leader"],
    procedures: ["Special Mention","Calling Attention","Short Duration Discussion","Private Member Bill","Privilege Motion","Starred Question"],
    topics: ["Federal Structure and State Autonomy","Climate Change and Net Zero Commitments","Healthcare Infrastructure Post-Pandemic","Inter-State Water Disputes Resolution","Media Freedom and Press Regulation"],
  },
  psc: {
    name: "Standing Committee", full: "Parliamentary Standing Committee",
    parties: ["Finance Committee","Home Affairs","External Affairs","Defence","Agriculture","Health & Family Welfare","IT & Communications"],
    roles: ["Chairperson","Convenor","Member-Secretary","Subject Expert","Ministry Representative","Invited Witness"],
    procedures: ["Evidence Session","Clause-by-Clause Scrutiny","Field Visit Report","Ministry Deposition","Draft Report Adoption","Action Taken Report"],
    topics: ["Defence Budget Allocation and Modernisation","Universal Health Coverage Implementation","Foreign Direct Investment Policy Review","Cybersecurity Framework for Critical Infrastructure","Urban Housing and PMAY Progress Review"],
  },
};

const CHAIR_ACTIONS = [
  ["Call to Order","Bring the house to order and maintain decorum."],
  ["Grant the Floor","Recognize the next speaker from the list."],
  ["Point of Information","Allow a delegate to seek factual clarification."],
  ["Suspend Session","Call a short recess of 15 minutes for lobbying."],
  ["Motion to Vote","Move the house to proceed to vote on the resolution."],
  ["Adjourn Sine Die","Formally close the committee session."],
];

const SPEAKING_TIMES = [30, 60, 90, 120, 180];

// ── STYLES ────────────────────────────────────────────────────────────────
const G = {
  prussianDeep: "#000c1a",
  prussian: "#003153",
  gold: "#F0C040",
  goldLight: "#FFE080",
  goldDim: "#C9A84C",
  white: "#FFFFFF",
  muted: "#C8E0F4",
  border: "rgba(240,192,64,0.35)",
  borderSoft: "rgba(255,255,255,0.14)",
  saffron: "#FF9933",
  green: "#138808",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Rajdhani:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body, #root { height: 100vh; overflow: hidden; background: #000c1a; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(240,192,64,0.35); border-radius: 2px; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
  @keyframes spinSlow { to { transform: rotate(360deg); } }
  @keyframes blink { 0%,100%{opacity:0.2;transform:scale(0.7)} 50%{opacity:1;transform:scale(1)} }
  @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 rgba(240,192,64,0.3)} 50%{box-shadow:0 0 0 8px rgba(240,192,64,0)} }
  .fade-up { animation: fadeUp 0.7s ease both; }
  .spin { animation: spinSlow 18s linear infinite; }
  .spin-rev { animation: spinSlow 18s linear infinite reverse; }
  textarea:focus, input:focus { outline: none; }
  textarea { font-family: 'Rajdhani', sans-serif; }
`;

// ── VANTA LOADER ──────────────────────────────────────────────────────────
function VantaGlobe() {
  const ref = useRef(null);
  const vantaRef = useRef(null);

  useEffect(() => {
    let threeScript, vantaScript;

    function initVanta() {
      if (window.VANTA && window.THREE && ref.current && !vantaRef.current) {
        vantaRef.current = window.VANTA.GLOBE({
          el: ref.current,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1.0,
          color: 0xF0C040,
          color2: 0x002244,
          size: 1.1,
          backgroundColor: 0x000c1a,
        });
      }
    }

    if (!window.THREE) {
      threeScript = document.createElement("script");
      threeScript.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
      threeScript.onload = () => {
        if (!window.VANTA) {
          vantaScript = document.createElement("script");
          vantaScript.src = "https://cdnjs.cloudflare.com/ajax/libs/vanta/0.5.24/vanta.globe.min.js";
          vantaScript.onload = initVanta;
          document.head.appendChild(vantaScript);
        } else { initVanta(); }
      };
      document.head.appendChild(threeScript);
    } else if (!window.VANTA) {
      vantaScript = document.createElement("script");
      vantaScript.src = "https://cdnjs.cloudflare.com/ajax/libs/vanta/0.5.24/vanta.globe.min.js";
      vantaScript.onload = initVanta;
      document.head.appendChild(vantaScript);
    } else { initVanta(); }

    return () => { if (vantaRef.current) { vantaRef.current.destroy(); vantaRef.current = null; } };
  }, []);

  return <div ref={ref} style={{ position:"fixed", inset:0, zIndex:0 }} />;
}

// ── API CALL ──────────────────────────────────────────────────────────────
async function callClaude(system, messages, maxTokens = 200) {
  const res = await fetch("/.netlify/functions/claude", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      system,
      messages,
      max_tokens: maxTokens,
    }),
  });

  const data = await res.json();

// ✅ HANDLE FALLBACK FIRST
if (data.fallback) {
  return data.text;
}

// ❌ REMOVE this if it's breaking things
if (data.error) {
  throw new Error(data.error.message || "Something went wrong");
}

// ✅ NORMAL GEMINI RESPONSE
return (
  data.candidates?.[0]?.content?.parts?.[0]?.text ||
  "No response generated."
);
// ── SHARED COMPONENTS ─────────────────────────────────────────────────────
const Tricolour = ({ bottom }) => (
  <div style={{
    position:"fixed", [bottom?"bottom":"top"]:0, left:0, right:0,
    height: bottom ? 2 : 3, zIndex:200,
    background:`linear-gradient(90deg,${G.saffron} 33.33%,#fff 33.33%,#fff 66.66%,${G.green} 66.66%)`,
    opacity: bottom ? 0.5 : 1,
  }} />
);

const Btn = ({ children, onClick, disabled, style={}, gold }) => (
  <button onClick={onClick} disabled={disabled} style={{
    fontFamily:"'Rajdhani',sans-serif", cursor: disabled?"not-allowed":"pointer",
    letterSpacing:"0.2em", fontWeight:700, fontSize:"0.82rem",
    textTransform:"uppercase", transition:"all 0.2s",
    border: `1px solid ${disabled?"rgba(240,192,64,0.25)":G.gold}`,
    background: disabled?"rgba(255,255,255,0.04)":"transparent",
    color: disabled?"rgba(240,192,64,0.35)":G.gold,
    padding:"0.7rem 2rem",
    ...style,
  }}
    onMouseEnter={e=>{ if(!disabled){ e.currentTarget.style.background=G.gold; e.currentTarget.style.color=G.prussianDeep; }}}
    onMouseLeave={e=>{ if(!disabled){ e.currentTarget.style.background="transparent"; e.currentTarget.style.color=G.gold; }}}
  >{children}</button>
);

const Tag = ({ label, active, onClick }) => (
  <div onClick={onClick} style={{
    padding:"0.3rem 0.85rem", cursor:"pointer", fontSize:"0.8rem",
    letterSpacing:"0.05em", transition:"all 0.15s",
    border:`1px solid ${active ? G.gold : G.borderSoft}`,
    background: active ? "rgba(240,192,64,0.14)" : "rgba(0,20,40,0.4)",
    color: active ? G.goldLight : G.muted,
    userSelect:"none",
  }}>{label}</div>
);

// ── HOME SCREEN ───────────────────────────────────────────────────────────
function HomeScreen({ onStart }) {
  return (
    <div style={{ position:"fixed", inset:0, zIndex:10, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div className="fade-up" style={{ textAlign:"center", maxWidth:660, padding:"0 2rem", position:"relative", zIndex:2 }}>
        {/* Emblem */}
        <div style={{ width:72, height:72, margin:"0 auto 1.6rem", position:"relative" }}>
          <div className="spin" style={{
            width:72, height:72, borderRadius:"50%",
            border:`2px solid ${G.gold}`, display:"flex",
            alignItems:"center", justifyContent:"center", position:"relative",
          }}>
            <div style={{ position:"absolute", inset:7, borderRadius:"50%", border:`1px solid rgba(240,192,64,0.3)` }} />
            <span className="spin-rev" style={{ fontSize:"1.8rem" }}>⚖</span>
          </div>
        </div>

        {/* Brand */}
        <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(3rem,8vw,5.5rem)", fontWeight:700, letterSpacing:"0.18em", color:G.white, lineHeight:1, marginBottom:"0.3rem", textShadow:`0 0 60px rgba(240,192,64,0.3)` }}>
          I<span style={{color:G.gold}}>N</span>D<span style={{color:G.gold}}>R</span>A
        </div>
        <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:"0.7rem", letterSpacing:"0.35em", color:G.gold, textTransform:"uppercase", marginBottom:"2rem" }}>
          Indian Diplomatic Response &amp; Alignment Engine
        </div>
        <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.08rem", color:G.muted, lineHeight:1.8, fontStyle:"italic", marginBottom:"2.5rem" }}>
          Simulate the chambers of Indian democracy. Practice MUN debate in Lok Sabha, Rajya Sabha &amp; Standing Committees — with AI delegates who speak with authentic political conviction.
        </p>

        {/* Pills */}
        <div style={{ display:"flex", gap:"0.6rem", justifyContent:"center", flexWrap:"wrap", marginBottom:"2.5rem" }}>
          {["⚡ AI Delegates","🗳 Motions & Voting","📜 Position Papers","⚖ Chair Tools"].map(f=>(
            <div key={f} style={{ padding:"0.4rem 1rem", border:`1px solid ${G.border}`, fontSize:"0.72rem", letterSpacing:"0.15em", color:G.muted, background:"rgba(0,30,55,0.45)", backdropFilter:"blur(8px)", textTransform:"uppercase" }}>{f}</div>
          ))}
        </div>

        <Btn onClick={onStart} style={{ padding:"0.9rem 3.5rem", fontSize:"0.88rem" }}>Convene Session</Btn>
      </div>
    </div>
  );
}

// ── SETUP SCREEN ──────────────────────────────────────────────────────────
function SetupScreen({ onBack, onEnter }) {
  const [committee, setCommittee] = useState(null);
  const [topic, setTopic] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [party, setParty] = useState("");
  const [role, setRole] = useState("");
  const [speakingTime, setSpeakingTime] = useState(60);
  const c = committee ? COMMITTEES[committee] : null;
  const finalTopic = customTopic.trim() || topic;
  const ready = committee && finalTopic && party && role;

  const SLabel = ({ children }) => (
    <div style={{ display:"flex", alignItems:"center", gap:"0.7rem", marginBottom:"0.8rem" }}>
      <span style={{ fontSize:"0.65rem", letterSpacing:"0.25em", color:G.gold, textTransform:"uppercase", fontWeight:700, whiteSpace:"nowrap" }}>{children}</span>
      <div style={{ flex:1, height:1, background:G.border }} />
    </div>
  );

  return (
    <div style={{ position:"fixed", inset:0, zIndex:10, overflowY:"auto", paddingTop:3 }}>
      <div className="fade-up" style={{ maxWidth:820, margin:"0 auto", padding:"2rem 2rem 5rem" }}>
        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", gap:"1.5rem", marginBottom:"2.2rem", paddingBottom:"1.2rem", borderBottom:`1px solid ${G.border}` }}>
          <button onClick={onBack} style={{ background:"none", border:`1px solid ${G.borderSoft}`, color:G.muted, padding:"0.4rem 1rem", cursor:"pointer", fontFamily:"'Rajdhani',sans-serif", fontSize:"0.75rem", letterSpacing:"0.12em", textTransform:"uppercase", transition:"all 0.2s" }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=G.gold;e.currentTarget.style.color=G.gold;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=G.borderSoft;e.currentTarget.style.color=G.muted;}}
          >← Back</button>
          <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.9rem", color:G.white, fontWeight:700 }}>
            Configure <span style={{color:G.gold}}>Session</span>
          </div>
        </div>

        {/* 1. Committee */}
        <div style={{ marginBottom:"2rem" }}>
          <SLabel>I. Select Committee</SLabel>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"0.8rem" }}>
            {Object.entries(COMMITTEES).map(([key,val]) => (
              <div key={key} onClick={()=>{ setCommittee(key); setTopic(""); setParty(""); setRole(""); }}
                style={{ border:`1px solid ${committee===key?G.gold:G.borderSoft}`, padding:"1.2rem", cursor:"pointer", background: committee===key?"rgba(240,192,64,0.1)":"rgba(0,20,40,0.4)", transition:"all 0.2s", position:"relative", overflow:"hidden" }}>
                {committee===key && <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:G.gold }} />}
                <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.25rem", fontWeight:700, color:G.goldLight, marginBottom:"0.35rem" }}>{val.name}</div>
                <div style={{ fontSize:"0.82rem", color:G.muted, lineHeight:1.5 }}>{val.full}</div>
              </div>
            ))}
          </div>
        </div>

        {c && <>
          {/* 2. Topic */}
          <div style={{ marginBottom:"2rem" }}>
            <SLabel>II. Agenda Topic</SLabel>
            <div style={{ display:"flex", flexDirection:"column", gap:"0.4rem", marginBottom:"0.7rem" }}>
              {c.topics.map(t=>(
                <div key={t} onClick={()=>{ setTopic(t); setCustomTopic(""); }}
                  style={{ padding:"0.7rem 1rem", border:`1px solid ${topic===t&&!customTopic?G.gold:G.borderSoft}`, cursor:"pointer", background: topic===t&&!customTopic?"rgba(240,192,64,0.08)":"rgba(0,20,40,0.3)", color: topic===t&&!customTopic?G.white:G.muted, fontFamily:"'Cormorant Garamond',serif", fontStyle:"italic", fontSize:"0.92rem", transition:"all 0.15s" }}
                >{t}</div>
              ))}
            </div>
            <input value={customTopic} onChange={e=>{ setCustomTopic(e.target.value); setTopic(""); }}
              placeholder="Or enter a custom agenda topic…"
              style={{ width:"100%", padding:"0.75rem 1rem", background:"rgba(0,20,40,0.5)", border:`1px solid ${customTopic?G.gold:G.borderSoft}`, color:G.white, fontFamily:"'Rajdhani',sans-serif", fontSize:"0.9rem", transition:"border-color 0.2s" }} />
          </div>

          {/* 3. Party */}
          <div style={{ marginBottom:"2rem" }}>
            <SLabel>III. Party / Affiliation</SLabel>
            <div style={{ display:"flex", flexWrap:"wrap", gap:"0.45rem" }}>
              {c.parties.map(p=><Tag key={p} label={p} active={party===p} onClick={()=>setParty(p)} />)}
            </div>
          </div>

          {/* 4. Role */}
          <div style={{ marginBottom:"2rem" }}>
            <SLabel>IV. Delegate Role</SLabel>
            <div style={{ display:"flex", flexWrap:"wrap", gap:"0.45rem" }}>
              {c.roles.map(r=><Tag key={r} label={r} active={role===r} onClick={()=>setRole(r)} />)}
            </div>
          </div>

          {/* 5. Timer */}
          <div style={{ marginBottom:"2.5rem" }}>
            <SLabel>V. Speaking Time</SLabel>
            <div style={{ display:"flex", gap:"0.5rem" }}>
              {SPEAKING_TIMES.map(t=>(
                <button key={t} onClick={()=>setSpeakingTime(t)} style={{ padding:"0.4rem 1.1rem", border:`1px solid ${speakingTime===t?G.gold:G.borderSoft}`, background: speakingTime===t?"rgba(240,192,64,0.12)":"transparent", color: speakingTime===t?G.gold:G.muted, fontFamily:"'JetBrains Mono',monospace", fontSize:"0.8rem", cursor:"pointer", transition:"all 0.15s" }}>{t}s</button>
              ))}
            </div>
          </div>

          <Btn disabled={!ready} onClick={()=>onEnter({committee,topic:finalTopic,party,role,speakingTime})} style={{ width:"100%", padding:"1rem" }}>
            Enter the Chamber →
          </Btn>
        </>}
      </div>
    </div>
  );
}

// ── SIMULATION ────────────────────────────────────────────────────────────
function SimScreen({ session, onExit }) {
  const { committee, topic, party, role, speakingTime } = session;
  const c = COMMITTEES[committee];

  const [tab, setTab] = useState("debate");
  const [messages, setMessages] = useState([{
    role:"assistant",
    content:`🏛 SESSION CALLED TO ORDER\n\n${c.full} is now in session.\n\nAgenda: ${topic}\nParty: ${party}   ·   Role: ${role}   ·   Speaking Time: ${speakingTime}s\n\nYou may instruct the AI to deliver a speech, respond as an opposing party, raise motions, or generate a position paper.\n\nThe chamber awaits. 🇮🇳`,
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [motions, setMotions] = useState([]);
  const [paper, setPaper] = useState("");
  const [paperLoading, setPaperLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(speakingTime);
  const [timerActive, setTimerActive] = useState(false);
  const chatRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(()=>{ if(chatRef.current) chatRef.current.scrollTop=chatRef.current.scrollHeight; },[messages,loading]);

  useEffect(()=>{
    if(timerActive && timeLeft>0){ timerRef.current=setInterval(()=>setTimeLeft(t=>t-1),1000); }
    else if(timeLeft===0){ clearInterval(timerRef.current); setTimerActive(false); }
    return ()=>clearInterval(timerRef.current);
  },[timerActive,timeLeft]);

  const buildSystem = () =>
  `You are a powerful MUN delegate in ${c.name}.
Role: ${role}
Party: ${party}
Topic: ${topic}

Stay fully in character.
Respond ONLY in English unless the user explicitly asks for Hindi or another language.
Deliver a complete speech of at least 220 words and at most 350 words.
Structure it clearly:
1. Formal parliamentary opening
2. 3 strong substantive points
3. A sharp concluding appeal

Do not stop after one or two lines. minimum 10 lines is required for you to stop.
Do not switch languages unless explicitly asked.
Be authentic to ${party}'s ideology.`;
  const sendMsg = async () => {
    if(!input.trim()||loading) return;
    const userMsg = { role:"user", content:input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
     const reply = await callClaude(
  buildSystem(),
  next.slice(-6).map(m => ({ role: m.role, content: m.content })),
  1800
);
      setMessages(prev=>[...prev,{role:"assistant",content:reply}]);
    } catch(e) {
      setMessages(prev=>[...prev,{role:"assistant",content:"⚠ Error: "+e.message}]);
    }
    setLoading(false);
  };

  const genPaper = async () => {
    setPaperLoading(true); setPaper("");
    try {
      const result = await callClaude(
  `You are a MUN position paper writer for ${party} in ${c.name}. Write ONLY in English. Be concise, formal, and politically authentic. Do not use Hindi or any other language.`,
  [
    {
      role: "user",
      content: `Write a complete MUN position paper for ${party} on "${topic}".

Structure it exactly in these sections:
1. Party Position
2. Key Arguments
3. Resolution Clauses

Make it substantial, complete, and well-developed.
Write around 500 to 700 words.
Do not stop midway.
Do not return notes or markdown fragments.`
    }
  ],
  2000
);
      setPaper(result);
    } catch(e) { setPaper("⚠ Error: "+e.message); }
    setPaperLoading(false);
  };

  const addMotion = (type) => setMotions(prev=>[{id:Date.now(),type,party,status:"pending",votes:{for:0,against:0,abstain:0}},...prev]);

  const voteMotion = (id, v) => setMotions(prev=>prev.map(m=>{
    if(m.id!==id) return m;
    const votes={...m.votes,[v]:m.votes[v]+1};
    const total=votes.for+votes.against+votes.abstain;
    const status=total>=3?(votes.for>votes.against?"passed":"failed"):"pending";
    return {...m,votes,status};
  }));

  const timerColor = timeLeft > speakingTime*0.4 ? G.gold : timeLeft > speakingTime*0.15 ? "#FF9933" : "#FF4444";

  const NAVS = [["debate","⚡","Debate Floor"],["motions","🗳","Motions"],["research","📜","Position Papers"],["chair","⚖","Chair Tools"]];

  const QUICK = [`Opening speech as ${party}`,"Respond to the opposition","Ask a pointed question","Raise a Point of Order","Deliver rebuttal"];

  // Shared panel header
  const PanelHeader = ({title,badge}) => (
    <div style={{ padding:"0.85rem 1.5rem", borderBottom:`1px solid ${G.borderSoft}`, background:"rgba(0,6,18,0.92)", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
      <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.15rem", color:G.goldLight, fontWeight:700 }}>{title}</div>
      <div style={{ padding:"0.2rem 0.75rem", border:`1px solid ${G.border}`, fontSize:"0.62rem", letterSpacing:"0.18em", color:G.gold, textTransform:"uppercase" }}>{badge}</div>
    </div>
  );

  const SLabel = ({children}) => (
    <div style={{ display:"flex", alignItems:"center", gap:"0.7rem", marginBottom:"0.9rem" }}>
      <span style={{ fontSize:"0.62rem", letterSpacing:"0.22em", color:G.gold, textTransform:"uppercase", fontWeight:700, whiteSpace:"nowrap" }}>{children}</span>
      <div style={{ flex:1, height:1, background:"rgba(240,192,64,0.25)" }} />
    </div>
  );

  return (
    <div style={{ position:"fixed", inset:0, zIndex:10, display:"flex", flexDirection:"row", overflow:"hidden" }}>

      {/* ── SIDEBAR ── */}
      <div style={{ width:230, flexShrink:0, height:"100%", background:"rgba(0,6,18,0.97)", borderRight:`1px solid ${G.border}`, display:"flex", flexDirection:"column" }}>
        {/* Brand */}
        <div style={{ padding:"1.1rem 1.2rem 0.9rem", borderBottom:`1px solid ${G.border}` }}>
          <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.6rem", fontWeight:700, color:G.gold, letterSpacing:"0.1em" }}>INDRA</div>
          <div style={{ fontSize:"0.58rem", letterSpacing:"0.2em", color:G.muted, textTransform:"uppercase", marginTop:"0.1rem" }}>Diplomatic Simulator</div>
        </div>

        {/* Meta */}
        <div style={{ padding:"0.9rem 1.2rem", borderBottom:`1px solid ${G.borderSoft}` }}>
          {[["Committee",c.name,G.white],["Topic",topic,G.muted,"0.82rem"],["Party",party,G.gold],["Role",role,G.white]].map(([lbl,val,col,sz])=>(
            <div key={lbl} style={{ marginBottom:"0.65rem" }}>
              <div style={{ fontSize:"0.62rem", letterSpacing:"0.15em", color:G.gold, textTransform:"uppercase", fontWeight:700, marginBottom:"0.15rem" }}>{lbl}</div>
              <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:sz||"0.98rem", color:col, fontWeight:600, lineHeight:1.3 }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:"0.6rem 0", overflowY:"auto" }}>
          {NAVS.map(([key,icon,label])=>(
            <div key={key} onClick={()=>setTab(key)} style={{ display:"flex", alignItems:"center", gap:"0.8rem", padding:"0.65rem 1.2rem", cursor:"pointer", borderLeft:`2px solid ${tab===key?G.gold:"transparent"}`, background: tab===key?"rgba(240,192,64,0.09)":"transparent", color: tab===key?G.goldLight:G.muted, fontSize:"0.82rem", letterSpacing:"0.06em", transition:"all 0.15s" }}
              onMouseEnter={e=>{ if(tab!==key){e.currentTarget.style.background="rgba(240,192,64,0.04)";e.currentTarget.style.color=G.white;} }}
              onMouseLeave={e=>{ if(tab!==key){e.currentTarget.style.background="transparent";e.currentTarget.style.color=G.muted;} }}
            >
              <span style={{fontSize:"0.9rem",width:18,textAlign:"center"}}>{icon}</span>{label}
            </div>
          ))}
        </nav>

        {/* Exit */}
        <div style={{ padding:"0.9rem 1.2rem", borderTop:`1px solid ${G.borderSoft}` }}>
          <button onClick={onExit} style={{ width:"100%", background:"none", border:`1px solid rgba(255,80,80,0.25)`, color:"#ff8888", padding:"0.45rem", cursor:"pointer", fontFamily:"'Rajdhani',sans-serif", fontSize:"0.72rem", letterSpacing:"0.15em", textTransform:"uppercase", transition:"all 0.2s" }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="#ff4444";e.currentTarget.style.color="#ff4444";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,80,80,0.25)";e.currentTarget.style.color="#ff8888";}}
          >✕ End Session</button>
        </div>
      </div>

      {/* ── MAIN PANEL ── */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

        {/* ── DEBATE TAB ── */}
        {tab==="debate" && (
          <div style={{ display:"flex", flexDirection:"column", height:"100%" }}>
            <PanelHeader title={`${c.name} — Debate Floor`} badge="In Session" />

            {/* Chat */}
            <div ref={chatRef} style={{ flex:1, overflowY:"auto", padding:"1.2rem 1.5rem", display:"flex", flexDirection:"column", gap:"1rem" }}>
              {messages.map((m,i)=>(
                <div key={i} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start", alignItems:"flex-start", gap:"0.7rem" }}>
                  {m.role==="assistant" && (
                    <div style={{ width:28, height:28, borderRadius:"50%", border:`1px solid ${G.border}`, background:"rgba(240,192,64,0.1)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.75rem", flexShrink:0, marginTop:2 }}>⚖</div>
                  )}
                  <div style={{
                    maxWidth:"76%", padding:"0.85rem 1.1rem", whiteSpace:"pre-wrap", lineHeight:1.75, fontSize:"0.97rem",
                    ...(m.role==="user"
                      ? { background:"rgba(240,192,64,0.13)", border:`1px solid rgba(240,192,64,0.3)`, color:G.white }
                      : { background:"rgba(0,18,40,0.9)", border:`1px solid rgba(255,255,255,0.18)`, color:"#F0F8FF" }
                    )
                  }}>
                    {m.role==="assistant" && <div style={{ fontSize:"0.6rem", letterSpacing:"0.2em", color:G.gold, textTransform:"uppercase", fontWeight:700, marginBottom:"0.5rem" }}>INDRA · AI Delegate</div>}
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display:"flex", alignItems:"flex-start", gap:"0.7rem" }}>
                  <div style={{ width:28, height:28, borderRadius:"50%", border:`1px solid ${G.border}`, background:"rgba(240,192,64,0.1)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.75rem" }}>⚖</div>
                  <div style={{ padding:"0.85rem 1.1rem", background:"rgba(0,18,40,0.9)", border:`1px solid rgba(255,255,255,0.18)` }}>
                    <div style={{ fontSize:"0.6rem", letterSpacing:"0.2em", color:G.gold, textTransform:"uppercase", marginBottom:"0.6rem" }}>INDRA · preparing speech</div>
                    <div style={{ display:"flex", gap:5 }}>
                      {[0,1,2].map(i=><div key={i} style={{ width:7, height:7, borderRadius:"50%", background:G.gold, animation:`blink 0.9s ${i*0.2}s infinite` }} />)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick prompts */}
            <div style={{ padding:"0 1.5rem 0.5rem", display:"flex", gap:"0.4rem", flexWrap:"wrap" }}>
              {QUICK.map(p=>(
                <div key={p} onClick={()=>setInput(p)} style={{ padding:"0.3rem 0.75rem", border:`1px solid ${G.borderSoft}`, background:"rgba(0,20,40,0.4)", color:G.muted, fontSize:"0.72rem", cursor:"pointer", transition:"all 0.15s", whiteSpace:"nowrap" }}
                  onMouseEnter={e=>{e.currentTarget.style.borderColor=G.gold;e.currentTarget.style.color=G.goldLight;}}
                  onMouseLeave={e=>{e.currentTarget.style.borderColor=G.borderSoft;e.currentTarget.style.color=G.muted;}}
                >{p}</div>
              ))}
            </div>

            {/* Input bar */}
            <div style={{ padding:"0.8rem 1.5rem", borderTop:`1px solid rgba(240,192,64,0.2)`, background:"rgba(0,5,15,0.97)", display:"flex", gap:"0.7rem", alignItems:"flex-end" }}>
              <textarea value={input} onChange={e=>setInput(e.target.value)}
                onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMsg();} }}
                rows={2} placeholder="Instruct the delegate or type your prompt… (Enter to send)"
                style={{ flex:1, padding:"0.75rem 1rem", background:"rgba(0,18,42,0.9)", border:`1px solid ${input?G.gold:G.borderSoft}`, color:G.white, fontSize:"0.92rem", resize:"none", lineHeight:1.5, transition:"border-color 0.2s" }} />
              <button onClick={sendMsg} disabled={loading||!input.trim()} style={{ padding:"0.75rem 1.6rem", border:`1px solid ${(loading||!input.trim())?"rgba(240,192,64,0.2)":G.gold}`, background: (!loading&&input.trim())?"transparent":"rgba(255,255,255,0.03)", color:(loading||!input.trim())?"rgba(240,192,64,0.3)":G.gold, fontFamily:"'Rajdhani',sans-serif", fontSize:"0.82rem", fontWeight:700, letterSpacing:"0.2em", textTransform:"uppercase", cursor:(loading||!input.trim())?"not-allowed":"pointer", transition:"all 0.2s" }}
                onMouseEnter={e=>{ if(!loading&&input.trim()){e.currentTarget.style.background=G.gold;e.currentTarget.style.color="#000c1a";} }}
                onMouseLeave={e=>{ if(!loading&&input.trim()){e.currentTarget.style.background="transparent";e.currentTarget.style.color=G.gold;} }}
              >Send</button>
            </div>
          </div>
        )}

        {/* ── MOTIONS TAB ── */}
        {tab==="motions" && (
          <div style={{ display:"flex", flexDirection:"column", height:"100%", overflow:"hidden" }}>
            <PanelHeader title="Motions & Voting" badge="Procedural" />
            <div style={{ flex:1, overflowY:"auto", padding:"1.5rem" }}>
              <SLabel>Raise a Motion</SLabel>
              <div style={{ display:"flex", flexWrap:"wrap", gap:"0.5rem", marginBottom:"2rem" }}>
                {c.procedures.map(p=>(
                  <button key={p} onClick={()=>addMotion(p)} style={{ padding:"0.45rem 1rem", border:`1px solid ${G.border}`, background:"rgba(240,192,64,0.06)", color:G.gold, fontFamily:"'Rajdhani',sans-serif", fontSize:"0.78rem", letterSpacing:"0.08em", cursor:"pointer", transition:"all 0.15s" }}
                    onMouseEnter={e=>{e.currentTarget.style.background="rgba(240,192,64,0.15)";}}
                    onMouseLeave={e=>{e.currentTarget.style.background="rgba(240,192,64,0.06)";}}
                  >+ {p}</button>
                ))}
              </div>
              <SLabel>Active Motions</SLabel>
              {motions.length===0 && <div style={{ textAlign:"center", padding:"3rem", color:G.muted, fontFamily:"'Cormorant Garamond',serif", fontStyle:"italic", fontSize:"0.95rem" }}>No motions raised yet.</div>}
              {motions.map(m=>(
                <div key={m.id} style={{ background:"rgba(0,18,40,0.7)", border:`1px solid ${G.borderSoft}`, padding:"1.1rem 1.3rem", marginBottom:"0.8rem" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.8rem" }}>
                    <div>
                      <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1rem", color:G.white, fontWeight:600 }}>{m.type}</div>
                      <div style={{ fontSize:"0.72rem", color:G.muted, marginTop:"0.1rem" }}>Proposed by {m.party}</div>
                    </div>
                    <div style={{ padding:"0.2rem 0.75rem", fontSize:"0.65rem", letterSpacing:"0.12em", fontWeight:700, textTransform:"uppercase", border:`1px solid ${m.status==="passed"?"rgba(76,175,80,0.5)":m.status==="failed"?"rgba(255,68,68,0.5)":"rgba(255,153,51,0.5)"}`, color: m.status==="passed"?"#4CAF50":m.status==="failed"?"#FF6666":"#FF9933", background: m.status==="passed"?"rgba(76,175,80,0.1)":m.status==="failed"?"rgba(255,68,68,0.1)":"rgba(255,153,51,0.1)" }}>{m.status}</div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:"0.6rem" }}>
                    {[["for","#4CAF50","rgba(76,175,80,0.15)"],["against","#FF6666","rgba(255,68,68,0.12)"],["abstain","#aaa","rgba(150,150,150,0.1)"]].map(([v,col,bg])=>(
                      <button key={v} onClick={()=>voteMotion(m.id,v)} disabled={m.status!=="pending"}
                        style={{ padding:"0.35rem 0.9rem", border:`1px solid ${col}44`, background:bg, color:col, fontFamily:"'Rajdhani',sans-serif", fontSize:"0.75rem", fontWeight:700, letterSpacing:"0.08em", cursor:m.status==="pending"?"pointer":"not-allowed", opacity:m.status!=="pending"?0.4:1 }}
                      >{v.charAt(0).toUpperCase()+v.slice(1)} ({m.votes[v]})</button>
                    ))}
                    <span style={{ fontSize:"0.72rem", color:G.muted }}>{m.votes.for+m.votes.against+m.votes.abstain}/3</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── RESEARCH TAB ── */}
        {tab==="research" && (
          <div style={{ display:"flex", flexDirection:"column", height:"100%", overflow:"hidden" }}>
            <PanelHeader title="Position Papers & Research" badge="Research Wing" />
            <div style={{ flex:1, overflowY:"auto", padding:"1.5rem" }}>
              {/* Meta */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"1rem", background:"rgba(0,18,40,0.6)", border:`1px solid ${G.border}`, padding:"1.2rem 1.5rem", marginBottom:"1.5rem" }}>
                {[["Committee",c.full,G.white],["Party",party,G.gold],["Topic",topic,G.white]].map(([lbl,val,col],i)=>(
                  <div key={lbl} style={{ gridColumn:i===2?"1/-1":"auto" }}>
                    <div style={{ fontSize:"0.62rem", letterSpacing:"0.18em", color:G.gold, textTransform:"uppercase", fontWeight:700, marginBottom:"0.2rem" }}>{lbl}</div>
                    <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"0.98rem", color:col, fontWeight:600 }}>{val}</div>
                  </div>
                ))}
              </div>
              <Btn onClick={genPaper} disabled={paperLoading} style={{ marginBottom:"1.5rem", display:"block" }}>
                {paperLoading ? "⏳ Generating…" : paper ? "⊕ Regenerate Paper" : "⊕ Generate Position Paper"}
              </Btn>
              {paper && (
                <div style={{ background:"rgba(0,18,40,0.7)", border:`1px solid ${G.borderSoft}`, borderLeft:`3px solid ${G.gold}`, padding:"1.5rem" }}>
                  <div style={{ fontSize:"0.62rem", letterSpacing:"0.2em", color:G.gold, textTransform:"uppercase", fontWeight:700, marginBottom:"1rem", paddingBottom:"0.7rem", borderBottom:`1px solid ${G.borderSoft}` }}>
                    {party} · Position Paper · {c.name}
                  </div>
                  <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"0.97rem", lineHeight:1.85, color:"#D8EEFF", whiteSpace:"pre-wrap" }}>{paper}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── CHAIR TAB ── */}
        {tab==="chair" && (
          <div style={{ display:"flex", flexDirection:"column", height:"100%", overflow:"hidden" }}>
            <PanelHeader title="Chairperson Tools" badge="Presiding Officer" />
            <div style={{ flex:1, overflowY:"auto", padding:"1.5rem" }}>
              {/* Timer */}
              <div style={{ background:"rgba(0,18,40,0.6)", border:`1px solid ${G.border}`, padding:"1.8rem", marginBottom:"1.8rem", textAlign:"center" }}>
                <div style={{ fontSize:"0.62rem", letterSpacing:"0.25em", color:G.gold, textTransform:"uppercase", fontWeight:700, marginBottom:"1rem" }}>Speaking Time Tracker</div>
                <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"4rem", fontWeight:500, letterSpacing:"0.05em", color:timerColor, marginBottom:"1.2rem", transition:"color 0.5s" }}>
                  {String(Math.floor(timeLeft/60)).padStart(2,"0")}:{String(timeLeft%60).padStart(2,"0")}
                </div>
                <div style={{ display:"flex", gap:"0.7rem", justifyContent:"center" }}>
                  {[
                    ["▶ Start","#4CAF50",()=>{ if(!timerActive){if(timeLeft===0)setTimeLeft(speakingTime);setTimerActive(true);} }],
                    ["⏸ Pause","#FF6666",()=>{ setTimerActive(false);clearInterval(timerRef.current); }],
                    ["↺ Reset","#aaa",()=>{ setTimerActive(false);clearInterval(timerRef.current);setTimeLeft(speakingTime); }],
                  ].map(([label,col,fn])=>(
                    <button key={label} onClick={fn} style={{ padding:"0.5rem 1.3rem", border:`1px solid ${col}55`, background:"transparent", color:col, fontFamily:"'Rajdhani',sans-serif", fontSize:"0.75rem", fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", cursor:"pointer", transition:"all 0.2s" }}
                      onMouseEnter={e=>{e.currentTarget.style.background=col+"22";}}
                      onMouseLeave={e=>{e.currentTarget.style.background="transparent";}}
                    >{label}</button>
                  ))}
                </div>
              </div>

              {/* Chair actions */}
              <SLabel>Chair Interventions</SLabel>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.8rem" }}>
                {CHAIR_ACTIONS.map(([action,desc])=>(
                  <div key={action} onClick={()=>{ setInput(`As the presiding officer of ${c.name}, ${action}: ${desc}`); setTab("debate"); }} style={{ background:"rgba(0,18,40,0.5)", border:`1px solid ${G.borderSoft}`, padding:"1.1rem", cursor:"pointer", transition:"all 0.2s" }}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor=G.gold;e.currentTarget.style.background="rgba(0,30,60,0.6)";}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=G.borderSoft;e.currentTarget.style.background="rgba(0,18,40,0.5)";}}
                  >
                    <div style={{ fontSize:"0.85rem", color:G.white, fontWeight:700, marginBottom:"0.3rem" }}>{action}</div>
                    <div style={{ fontSize:"0.74rem", color:G.muted, lineHeight:1.4 }}>{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ── ROOT ──────────────────────────────────────────────────────────────────
export default function INDRA() {
  const [screen, setScreen] = useState("home");
  const [session, setSession] = useState(null);

  return (
    <>
      <style>{css}</style>
      <VantaGlobe />
      <Tricolour />
      <Tricolour bottom />

      {/* Overlay so globe doesn't wash out panels */}
      <div style={{ position:"fixed", inset:0, zIndex:2, background:"rgba(0,8,20,0.45)", pointerEvents:"none" }} />

      {screen==="home" && <HomeScreen onStart={()=>setScreen("setup")} />}
      {screen==="setup" && <SetupScreen onBack={()=>setScreen("home")} onEnter={s=>{ setSession(s); setScreen("sim"); }} />}
      {screen==="sim" && session && <SimScreen session={session} onExit={()=>{ setSession(null); setScreen("home"); }} />}
    </>
  );
}


"use client";
import { useState } from "react";

function normalizeFlight(code){ return String(code||"").replace(/\s+/g,"").toUpperCase(); }

export default function Home() {
  const [form, setForm] = useState({ flights:"", origin:"", destination:"", departDate:"", returnDate:"", bookedPrice:"" });
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function checkPrice() {
    setLoading(true); setResult("");
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({
          ...form,
          flights: form.flights.split(/[\s,]+/).map(normalizeFlight).filter(Boolean),
          bookedPrice: Number(form.bookedPrice || 0)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (!data.matchFound) setResult("No exact flight-number match found.");
      else {
        const drop = Number(form.bookedPrice || 0) - data.price;
        setResult(`Exact match found. Current price: $${data.price}. Difference vs booked: $${drop.toFixed(2)}.`);
      }
    } catch (e) {
      setResult(e.message || "Something went wrong.");
    } finally { setLoading(false); }
  }

  const inputStyle = {display:"block", width:"100%", padding:8, marginTop:4};

  return (
    <main style={{maxWidth:760, margin:"40px auto", fontFamily:"Arial, sans-serif", padding:16}}>
      <h1>Exact Flight Price Monitor</h1>
      <p>Checks only the exact flight numbers you booked.</p>
      <div style={{display:"grid", gap:12}}>
        <label>Exact flight numbers<input style={inputStyle} value={form.flights} onChange={e=>setForm({...form, flights:e.target.value})} placeholder="UA123 UA456" /></label>
        <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12}}>
          <label>Origin<input style={inputStyle} value={form.origin} onChange={e=>setForm({...form, origin:e.target.value.toUpperCase()})} placeholder="ORD" /></label>
          <label>Destination<input style={inputStyle} value={form.destination} onChange={e=>setForm({...form, destination:e.target.value.toUpperCase()})} placeholder="LAX" /></label>
        </div>
        <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12}}>
          <label>Departure date<input style={inputStyle} value={form.departDate} onChange={e=>setForm({...form, departDate:e.target.value})} placeholder="2026-04-14" /></label>
          <label>Return date<input style={inputStyle} value={form.returnDate} onChange={e=>setForm({...form, returnDate:e.target.value})} placeholder="2026-04-18" /></label>
        </div>
        <label>What you paid<input style={inputStyle} value={form.bookedPrice} onChange={e=>setForm({...form, bookedPrice:e.target.value})} placeholder="412.20" /></label>
        <button onClick={checkPrice} disabled={loading} style={{padding:"10px 14px", cursor:"pointer"}}>{loading ? "Checking..." : "Check exact flight price"}</button>
        {result && <div style={{padding:12, border:"1px solid #ddd", borderRadius:8}}>{result}</div>}
      </div>
    </main>
  );
}

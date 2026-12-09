"use client";
import { useState } from "react";

export default function StudyAgent() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [chat, setChat] = useState<string[]>([]);

  async function send() {
    if (!msg) return;
    setChat([...chat, "You: " + msg]);
    const res = await fetch("/api/chat", {
      method: "POST",
      body: JSON.stringify({ question: msg }),
    });
    const data = await res.json();
    setChat((prev) => [...prev, "Agent: " + data.reply]);
    setMsg("");
  }

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 p-1 rounded-full bg-white border shadow-lg"
      >
        <img src="/study-lady.png" alt="Study Agent" className="w-16 h-16 rounded-full object-cover" />
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 w-80 bg-[#FFF7ED] border-4 border-pink-400 rounded-3xl shadow-lg overflow-hidden text-black">
          <div className="flex items-center gap-2 bg-pink-300 px-3 py-2">
            <img src="/study-lady.png" alt="Lady" className="w-10 h-10 rounded-full border-2 border-white object-cover bg-white" />
            <div>
              <p className="font-bold text-black leading-none">Study Didi</p>
              <p className="text-xs text-black">Online - Padhai me help karegi</p>
            </div>
            <button onClick={() => setOpen(false)} className="ml-auto bg-white w-7 h-7 rounded-full font-bold text-black">X</button>
          </div>

          <div className="h-64 overflow-y-auto text-sm flex flex-col gap-2 p-3 bg-white">
            {chat.map((c, i) => (
              <p key={i} className="bg-yellow-100 border border-yellow-300 text-black px-3 py-2 rounded-2xl w-fit max-w-[90%]">{c}</p>
            ))}
          </div>

          <div className="p-2 bg-pink-100">
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="Apna doubt likho..."
              className="border-2 border-pink-300 bg-white text-black placeholder-gray-500 w-full p-2 rounded-full"
            />
            <button onClick={send} className="bg-pink-500 text-white font-bold w-full mt-2 py-2 rounded-full">
              Bhejo
            </button>
          </div>
        </div>
      )}
    </>
  );
}
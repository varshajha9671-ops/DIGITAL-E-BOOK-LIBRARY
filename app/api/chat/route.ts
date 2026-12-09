import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const question = body.question || body.message || "";

    const model = genAI.getGenerativeModel({ 
      model:   "gemini-2.5-flash",
      generationConfig: { temperature: 0.7 }
    });

    const prompt = `
    Tum ek intelligent Digital E-Book Library ke Study Buddy ho.
    Friendly nature me baat karo, Hindi + English mix me.
    Tumhara gyaan: Maths, Science, English, SQL, Excel, Books, Manga, Japanese Books.
    Library subah 9 se shaam 7 baje tak khulti hai.
    RULES:
    1. Har sawal ko samajh ke naya, sahi jawab do
    2. Ek hi rata-rataya jawab kabhi mat do
    3. Step-by-step, chhota aur aasan jawab do
    4. Agar nahi pata to jhooth mat bolo, bolo "Ye mujhe pakka nahi pata"
    User ka sawal: ${question}
    `;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    return Response.json({ reply });
  } catch (e) {
    console.log(e);
    return Response.json({ reply: "Thoda ruk jao, mera dimaag garam ho gaya, phir se pucho!" });
  }
}
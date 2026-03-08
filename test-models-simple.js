const { GoogleGenerativeAI } = require("@google/generative-ai");
const genAI = new GoogleGenerativeAI("AIzaSyBEqEuh2x9iPrxQj6cjlpHmIgisRSRPywg");

async function check() {
    const models = ["gemini-1.5-flash", "gemini-pro", "gemini-1.5-flash-latest", "gemini-1.0-pro", "gemini-1.5-pro"];

    for (const m of models) {
        console.log(`Checking ${m}...`);
        try {
            const model = genAI.getGenerativeModel({ model: m });
            const res = await model.generateContent("Hi");
            console.log(`${m} OK`);
            return; // Found one!
        } catch (e) {
            console.log(`${m} FAILED: ` + e.message.substring(0, 100));
        }
    }
}
check();

const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env' });

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    try {
        const models = await genAI.getGenerativeModel({ model: "gemini-pro" }); // Dummy init to access key? No, need listModels on standard client?
        // Actually listModels is usually on the class or via a manager. 
        // The SDK for Node doesn't always expose listModels directly on the main client in older versions, 
        // but looking at docs: genAI.getModel is for getting one. 
        // Usually it's via REST or specific method.
        // Let's try basic generation with 'gemini-pro' to see if it works, 
        // but the user wants 'default'.

        // Attempt to just print if gemini-pro works.
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const result = await model.generateContent("Test");
        console.log("gemini-pro works:", result.response.text());

    } catch (error) {
        console.error("Error with gemini-pro:", error.message);
    }

    try {
        const model2 = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result2 = await model2.generateContent("Test");
        console.log("gemini-1.5-flash works:", result2.response.text());
    } catch (error) {
        console.error("Error with gemini-1.5-flash:", error.message);
    }
}

listModels();

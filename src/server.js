import app from "./app.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("-------------------------------------");
    console.log("Alcovia AI Tool Service");
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Tools: http://localhost:${PORT}/tools`);
    console.log("-------------------------------------");
});
